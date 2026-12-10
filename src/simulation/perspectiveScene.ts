/**
 * ETLE-style traffic scene: the view from a camera on a pole, about 6 m up, looking down
 * the road. Vehicles drive towards the camera. The layout depends on the location type:
 * intersection (with traffic lights), toll road, toll gate, school zone or port.
 *
 * World units are metres: X to the camera's right, Y up, Z away from the camera along the
 * road. The picture is drawn in the 640 x 360 scene space used by the canvas component.
 * Everything is simulated: vehicles, plates, speeds and violations.
 */
import type { SignalState, SimEngine } from './engine';
import {
  CAB_COLORS,
  CAR_COLORS,
  CONTAINER_COLORS,
  HELMET_COLORS,
  Rand,
  SceneKind,
  VEHICLE_SPECS,
  VehicleKind,
  between,
  demoPlate,
  hashString,
  mulberry32,
  pick,
  pickWeighted,
} from './shared';

/* ------------------------------------------------------------------ */
/* Camera and projection                                               */
/* ------------------------------------------------------------------ */

const W = 640;
const H = 360;
const CAM = { x: 1, y: 6, z: 0 };
const PITCH = (13 * Math.PI) / 180;
const SIN = Math.sin(PITCH);
const COS = Math.cos(PITCH);
/** Focal length in scene pixels (about 36° vertical field of view). */
const FOCAL = 554;
const NEAR = 0.5;

interface Vec3 {
  x: number;
  y: number;
  z: number;
}
interface Pt {
  x: number;
  y: number;
}
/** Camera space: lateral, vertical, depth. */
interface CamPt {
  a: number;
  v: number;
  d: number;
}

function toCam(p: Vec3): CamPt {
  const px = p.x - CAM.x;
  const py = p.y - CAM.y;
  const pz = p.z - CAM.z;
  return { a: px, v: py * COS + pz * SIN, d: -py * SIN + pz * COS };
}

const projectCam = (c: CamPt): Pt => ({ x: W / 2 + (FOCAL * c.a) / c.d, y: H / 2 - (FOCAL * c.v) / c.d });

function project(p: Vec3): Pt | null {
  const c = toCam(p);
  return c.d < NEAR ? null : projectCam(c);
}

/** Projects a 3D polygon, cutting off the part behind the near plane. */
function projectPolygon(points: Vec3[]): Pt[] | null {
  const cam = points.map(toCam);
  const out: CamPt[] = [];
  for (let i = 0; i < cam.length; i += 1) {
    const cur = cam[i];
    const next = cam[(i + 1) % cam.length];
    const curIn = cur.d >= NEAR;
    const nextIn = next.d >= NEAR;
    if (curIn) out.push(cur);
    if (curIn !== nextIn) {
      const k = (NEAR - cur.d) / (next.d - cur.d);
      out.push({ a: cur.a + (next.a - cur.a) * k, v: cur.v + (next.v - cur.v) * k, d: NEAR });
    }
  }
  return out.length >= 3 ? out.map(projectCam) : null;
}

type Ctx = CanvasRenderingContext2D;

function fillPoly(ctx: Ctx, pts: Pt[], color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  ctx.fill();
}

function fillWorld(ctx: Ctx, points: Vec3[], color: string) {
  const pts = projectPolygon(points);
  if (pts) fillPoly(ctx, pts, color);
}

/** Rectangle on the ground (y = 0). */
const groundRect = (x0: number, x1: number, z0: number, z1: number, y = 0): Vec3[] => [
  { x: x0, y, z: z0 },
  { x: x1, y, z: z0 },
  { x: x1, y, z: z1 },
  { x: x0, y, z: z1 },
];

const shadeCache = new Map<string, string>();
/** Darkens (k < 1) or lightens (k > 1) a #rrggbb colour. */
function shade(hex: string, k: number): string {
  const key = `${hex}:${k}`;
  const hit = shadeCache.get(key);
  if (hit) return hit;
  const n = parseInt(hex.slice(1), 16);
  const ch = (c: number) =>
    Math.round(k <= 1 ? c * k : c + (255 - c) * (k - 1))
      .toString(16)
      .padStart(2, '0');
  const out = `#${ch((n >> 16) & 255)}${ch((n >> 8) & 255)}${ch(n & 255)}`;
  shadeCache.set(key, out);
  return out;
}

/** Axis-aligned box in the world (buildings, poles, median), visible faces only. */
function drawWorldBox(ctx: Ctx, x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, color: string) {
  const faces: Array<{ pts: Vec3[]; visible: boolean; k: number }> = [
    // Facing the camera (−Z)
    { pts: [{ x: x0, y: y0, z: z0 }, { x: x1, y: y0, z: z0 }, { x: x1, y: y1, z: z0 }, { x: x0, y: y1, z: z0 }], visible: CAM.z < z0, k: 1 },
    // Left side (−X), seen from the right
    { pts: [{ x: x0, y: y0, z: z0 }, { x: x0, y: y0, z: z1 }, { x: x0, y: y1, z: z1 }, { x: x0, y: y1, z: z0 }], visible: CAM.x < x0, k: 0.86 },
    // Right side (+X), seen from the left
    { pts: [{ x: x1, y: y0, z: z0 }, { x: x1, y: y0, z: z1 }, { x: x1, y: y1, z: z1 }, { x: x1, y: y1, z: z0 }], visible: CAM.x > x1, k: 0.86 },
    // Top
    { pts: [{ x: x0, y: y1, z: z0 }, { x: x1, y: y1, z: z0 }, { x: x1, y: y1, z: z1 }, { x: x0, y: y1, z: z1 }], visible: CAM.y > y1, k: 1.12 },
  ];
  faces.forEach((f) => f.visible && fillWorld(ctx, f.pts, shade(color, f.k)));
}

/**
 * Text drawn onto a projected quad [top-left, top-right, bottom-right, bottom-left].
 * An affine fit is close enough for plates, signs and panels at these sizes.
 */
function drawQuadText(ctx: Ctx, q: Pt[], lines: string[], color: string) {
  const [tl, tr, , bl] = q;
  const width = Math.hypot(tr.x - tl.x, tr.y - tl.y);
  const height = Math.hypot(bl.x - tl.x, bl.y - tl.y);
  if (width < 16 || height < 3) return;
  const uw = 100;
  const uh = (100 * height) / width;
  ctx.save();
  ctx.transform((tr.x - tl.x) / uw, (tr.y - tl.y) / uw, (bl.x - tl.x) / uh, (bl.y - tl.y) / uh, tl.x, tl.y);
  const size = uh / (lines.length * 1.3);
  ctx.fillStyle = color;
  ctx.font = `700 ${size}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((text, i) => ctx.fillText(text, uw / 2, (uh * (i + 0.5)) / lines.length + size * 0.05, uw * 0.92));
  ctx.restore();
}

/** A scenery box with its floor bands and text panel. */
function drawProp(ctx: Ctx, p: Prop) {
  drawWorldBox(ctx, p.x0, p.x1, p.z0, p.z1, p.y0, p.y1, p.color);

  // The side facing the road, if it can be seen.
  const sideX = p.x0 > CAM.x ? p.x0 - 0.01 : p.x1 < CAM.x ? p.x1 + 0.01 : null;
  if (p.bands && sideX !== null) {
    for (let y = p.y0 + p.bands; y < p.y1 - 0.6; y += p.bands) {
      const top = Math.min(y + p.bands * 0.34, p.y1 - 0.3);
      fillWorld(
        ctx,
        [
          { x: sideX, y, z: p.z0 + 0.4 },
          { x: sideX, y, z: p.z1 - 0.4 },
          { x: sideX, y: top, z: p.z1 - 0.4 },
          { x: sideX, y: top, z: p.z0 + 0.4 },
        ],
        shade(p.color, 0.72),
      );
    }
  }

  if (!p.text) return;
  let corners: Vec3[] | null = null;
  if (p.text.face === 'front' && CAM.z < p.z0) {
    const z = p.z0 - 0.01;
    corners = [
      { x: p.x0, y: p.y1, z },
      { x: p.x1, y: p.y1, z },
      { x: p.x1, y: p.y0, z },
      { x: p.x0, y: p.y0, z },
    ];
  } else if (p.text.face === 'side' && sideX !== null) {
    // A panel near the top of the facade, read from left to right on screen.
    const mid = (p.z0 + p.z1) / 2;
    const [zl, zr] = sideX > CAM.x ? [mid + 7, mid - 7] : [mid - 7, mid + 7];
    const yTop = p.y1 - 0.6;
    const yBottom = p.y1 - 3;
    corners = [
      { x: sideX, y: yTop, z: zl },
      { x: sideX, y: yTop, z: zr },
      { x: sideX, y: yBottom, z: zr },
      { x: sideX, y: yBottom, z: zl },
    ];
  }
  if (!corners) return;
  const q = projectPolygon(corners);
  if (!q || q.length !== 4) return;
  if (p.text.bg) fillPoly(ctx, q, p.text.bg);
  drawQuadText(ctx, q, p.text.lines, p.text.fg);
}

/* ------------------------------------------------------------------ */
/* Road layouts                                                        */
/* ------------------------------------------------------------------ */

const FAR_Z = 420;
const SPAWN_Z = 330;
const CYCLE = 32;

export function signalAt(group: 'main' | 'cross', t: number): SignalState {
  const p = t % CYCLE;
  if (group === 'main') return p < 16 ? 'green' : p < 19 ? 'amber' : 'red';
  return p >= 20 && p < 28 ? 'green' : p >= 28 && p < 31 ? 'amber' : 'red';
}

type Mix = ReadonlyArray<readonly [VehicleKind, number]>;
interface LaneSpec {
  x: number;
  mix: Mix;
  rate: number;
}
interface Span {
  x0: number;
  x1: number;
}
/** Raised scenery: an axis-aligned box, optionally with floor bands or a text panel. */
interface Prop {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  y0: number;
  y1: number;
  color: string;
  /** Floor bands every this many metres on the side facing the road. */
  bands?: number;
  text?: { lines: string[]; fg: string; bg?: string; face: 'front' | 'side' };
}
interface Layout {
  approach: Span;
  opposite: Span;
  /** Ground strips beside the carriageways (footpaths, shoulders). */
  strips: Array<Span & { color: string; y: number; zStart: number }>;
  median?: Span & { h: number; color: string; zStart: number };
  approachLanes: LaneSpec[];
  recedeLanes: LaneSpec[];
  /** Dashed lane lines (x positions). */
  dashed: number[];
  /** Vehicles entering this distance get detected (boxed with plate and speed). */
  detectZ: number;
  /** Signalised junction in front of the camera. */
  junction?: { stopLineZ: number; zebra: { z0: number; z1: number }; crossRoad: { z0: number; z1: number } };
  /** Pedestrian crossing without traffic lights. */
  zebra?: { z0: number; z1: number };
  /** Lower speed between two distances, e.g. through toll booths. */
  slow?: { z0: number; z1: number; kmh: number };
  ground: string;
  props: (r: Rand, limitKmh: number) => Prop[];
}

const FAST: Mix = [['car', 6], ['suv', 3], ['bus', 0.5]];
const MIXED: Mix = [['car', 4], ['suv', 1.5], ['motorbike', 2], ['bus', 0.6], ['truck', 0.6]];
const KERB: Mix = [['motorbike', 7], ['car', 2], ['truck', 0.4]];
// No motorbikes on toll roads.
const TOLL_FAST: Mix = [['car', 6], ['suv', 3], ['bus', 0.4]];
const TOLL_SLOW: Mix = [['car', 3], ['suv', 1.5], ['truck', 2], ['bus', 0.8], ['container', 1]];
const FREIGHT: Mix = [['container', 5], ['truck', 3], ['car', 1]];
const PORT_MIXED: Mix = [['container', 2], ['truck', 2], ['car', 2], ['motorbike', 1.5]];
const SCHOOL_MIX: Mix = [['motorbike', 6], ['car', 3.5], ['suv', 1], ['bus', 0.3]];

const BUILDING_COLORS = ['#c9ccd1', '#b7bcc4', '#d6d3cc', '#a9b1bb', '#c4c0b6', '#9fa8b3'];
const POLE = '#6b7280';
const FOOTPATH = '#cfcdc7';

const box = (
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  y0: number,
  y1: number,
  color: string,
  extra: Partial<Prop> = {},
): Prop => ({ x0, x1, z0, z1, y0, y1, color, ...extra });

/** A row of buildings along one side of the road. */
function buildingRow(
  r: Rand,
  side: Span,
  zFrom: number,
  hMin: number,
  hMax: number,
  len: [number, number] = [18, 46],
  gap: [number, number] = [6, 14],
): Prop[] {
  const out: Prop[] = [];
  let z = zFrom + r() * 6;
  while (z < FAR_Z) {
    const l = between(r, len[0], len[1]);
    out.push(box(side.x0, side.x1, z, z + l, 0, between(r, hMin, hMax), pick(r, BUILDING_COLORS), { bands: 3.5 }));
    z += l + between(r, gap[0], gap[1]);
  }
  return out;
}

/** Street lights: a pole at x with an arm reaching over the road towards armTo. */
function streetLights(x: number, armTo: number, zFrom: number, step: number, base = 0): Prop[] {
  const out: Prop[] = [];
  for (let z = zFrom; z < 300; z += step) {
    out.push(box(x - 0.1, x + 0.1, z, z + 0.2, base, 9, POLE));
    out.push(box(Math.min(x, armTo), Math.max(x, armTo), z, z + 0.2, 8.8, 9, POLE));
  }
  return out;
}

/** Toll road scenery shared by the toll road and toll gate views. */
function tollScenery(r: Rand): Prop[] {
  const out: Prop[] = [
    box(9.6, 9.9, 7, FAR_Z, 0, 3, '#b8bcc2'),
    box(-19.4, -19.1, 7, FAR_Z, 0, 3, '#b8bcc2'),
    ...buildingRow(r, { x0: 30, x1: 60 }, 60, 8, 30, [20, 50], [10, 30]),
    ...buildingRow(r, { x0: -70, x1: -40 }, 60, 8, 30, [20, 50], [10, 30]),
  ];
  // Double-arm lights on the median
  for (let z = 24; z < 300; z += 40) {
    out.push(box(-4.85, -4.65, z, z + 0.2, 0.9, 11, POLE));
    out.push(box(-7.6, -1.9, z, z + 0.2, 10.8, 11, POLE));
  }
  return out;
}

const STANDARD_ROAD = {
  approach: { x0: -4, x1: 6.5 },
  opposite: { x0: -16, x1: -5.5 },
  dashed: [-0.5, 3, -9, -12.5],
};

const LAYOUTS: Record<SceneKind, Layout> = {
  intersection: {
    ...STANDARD_ROAD,
    strips: [
      { x0: 6.5, x1: 10, color: FOOTPATH, y: 0.15, zStart: 20.8 },
      { x0: -19.5, x1: -16, color: FOOTPATH, y: 0.15, zStart: 20.8 },
    ],
    median: { x0: -5.5, x1: -4, h: 0.3, color: '#a9acb0', zStart: 21.8 },
    approachLanes: [
      { x: -2.25, mix: FAST, rate: 0.12 },
      { x: 1.25, mix: MIXED, rate: 0.15 },
      { x: 4.75, mix: KERB, rate: 0.2 },
    ],
    recedeLanes: [
      { x: -7.25, mix: FAST, rate: 0.16 },
      { x: -10.75, mix: MIXED, rate: 0.18 },
      { x: -14.25, mix: KERB, rate: 0.24 },
    ],
    detectZ: 30,
    junction: { stopLineZ: 20.6, zebra: { z0: 16.4, z1: 19.8 }, crossRoad: { z0: 9.5, z1: 16 } },
    ground: '#b9b7b1',
    props: (r) => [
      ...buildingRow(r, { x0: 12, x1: 40 }, 24, 12, 70),
      ...buildingRow(r, { x0: -48, x1: -21 }, 24, 12, 70),
      ...streetLights(7.7, 5.6, 32, 34),
    ],
  },
  toll: {
    ...STANDARD_ROAD,
    strips: [
      { x0: 6.5, x1: 9, color: '#686c72', y: 0.005, zStart: 7 },
      { x0: -18.5, x1: -16, color: '#686c72', y: 0.005, zStart: 7 },
    ],
    median: { x0: -5.5, x1: -4, h: 0.9, color: '#c7c9cc', zStart: 7 },
    approachLanes: [
      { x: -2.25, mix: TOLL_FAST, rate: 0.26 },
      { x: 1.25, mix: TOLL_FAST, rate: 0.26 },
      { x: 4.75, mix: TOLL_SLOW, rate: 0.2 },
    ],
    recedeLanes: [
      { x: -7.25, mix: TOLL_FAST, rate: 0.26 },
      { x: -10.75, mix: TOLL_FAST, rate: 0.26 },
      { x: -14.25, mix: TOLL_SLOW, rate: 0.2 },
    ],
    detectZ: 60,
    ground: '#bdb9ab',
    props: (r) => [
      ...tollScenery(r),
      // Overhead sign gantry
      box(8.2, 8.6, 130, 130.4, 0, 7.6, '#8b929b'),
      box(-17.9, -17.5, 130, 130.4, 0, 7.6, '#8b929b'),
      box(-17.9, 8.6, 130, 130.4, 7.2, 7.6, '#8b929b'),
      box(-3.6, 6.2, 129.8, 130, 7.6, 10.2, '#1e40af', {
        text: { lines: ['Next exit', '2 km'], fg: '#ffffff', face: 'front' },
      }),
    ],
  },
  tollgate: {
    ...STANDARD_ROAD,
    strips: [
      { x0: 6.5, x1: 9, color: '#686c72', y: 0.005, zStart: 7 },
      { x0: -18.5, x1: -16, color: '#686c72', y: 0.005, zStart: 7 },
    ],
    median: { x0: -5.5, x1: -4, h: 0.9, color: '#c7c9cc', zStart: 7 },
    approachLanes: [
      { x: -2.25, mix: TOLL_FAST, rate: 0.11 },
      { x: 1.25, mix: TOLL_FAST, rate: 0.11 },
      { x: 4.75, mix: TOLL_SLOW, rate: 0.1 },
    ],
    recedeLanes: [
      { x: -7.25, mix: TOLL_FAST, rate: 0.11 },
      { x: -10.75, mix: TOLL_FAST, rate: 0.11 },
      { x: -14.25, mix: TOLL_SLOW, rate: 0.1 },
    ],
    detectZ: 32,
    slow: { z0: 44, z1: 58, kmh: 20 },
    ground: '#bdb9ab',
    props: (r) => {
      const out = tollScenery(r);
      // Booth islands with cabins and pillars, under a canopy
      [-16.4, -12.5, -9, -4.75, -0.5, 3, 6.9].forEach((x) => {
        out.push(box(x - 0.45, x + 0.45, 43, 59, 0, 0.25, '#d1d5db'));
        out.push(box(x - 0.35, x + 0.35, 48, 51, 0.25, 2.7, '#e2e8f0', { bands: 1.2 }));
        out.push(box(x - 0.15, x + 0.15, 45.4, 45.7, 0.25, 6.4, '#9ca3af'));
        out.push(box(x - 0.15, x + 0.15, 55.3, 55.6, 0.25, 6.4, '#9ca3af'));
      });
      out.push(
        box(-17.5, 8, 45, 56, 6.4, 7.4, '#1e3a5f', { text: { lines: ['GERBANG TOL'], fg: '#ffffff', face: 'front' } }),
      );
      return out;
    },
  },
  school: {
    approach: { x0: -0.5, x1: 3 },
    opposite: { x0: -4, x1: -0.5 },
    dashed: [],
    strips: [
      { x0: 3, x1: 5.6, color: FOOTPATH, y: 0.15, zStart: 7 },
      { x0: -6.6, x1: -4, color: FOOTPATH, y: 0.15, zStart: 7 },
    ],
    approachLanes: [{ x: 1.25, mix: SCHOOL_MIX, rate: 0.13 }],
    recedeLanes: [{ x: -2.25, mix: SCHOOL_MIX, rate: 0.16 }],
    detectZ: 30,
    zebra: { z0: 17, z1: 20.5 },
    ground: '#b9b7b1',
    props: (r, limit) => [
      box(5.7, 5.8, 22, 170, 0, 1.5, POLE),
      box(8, 34, 24, 66, 0, 9, '#d9d4c7', {
        bands: 3.5,
        text: { lines: ['SCHOOL'], fg: '#1e3a5f', bg: '#f8fafc', face: 'side' },
      }),
      box(8, 28, 72, 112, 0, 12, '#cfc9bb', { bands: 3.5 }),
      ...buildingRow(r, { x0: 10, x1: 30 }, 118, 6, 14),
      ...buildingRow(r, { x0: -18, x1: -8 }, 22, 5, 9, [8, 14], [3, 6]),
      // School zone sign on the footpath
      box(4.6, 4.7, 28, 28.1, 0.15, 2.2, POLE),
      box(3.9, 5.4, 27.95, 28, 2.2, 3.5, '#f8fafc', {
        text: { lines: ['SCHOOL ZONE', `${limit} km/h`], fg: '#0f172a', face: 'front' },
      }),
      ...streetLights(-6.2, -4.4, 30, 30, 0.15),
    ],
  },
  port: {
    approach: { x0: -0.5, x1: 6.5 },
    opposite: { x0: -8.5, x1: -1.5 },
    dashed: [3, -5],
    strips: [
      { x0: 6.5, x1: 9.3, color: '#c5c2ba', y: 0.05, zStart: 7 },
      { x0: -11, x1: -8.5, color: '#c5c2ba', y: 0.05, zStart: 7 },
    ],
    median: { x0: -1.5, x1: -0.5, h: 0.3, color: '#a9acb0', zStart: 7 },
    approachLanes: [
      { x: 1.25, mix: PORT_MIXED, rate: 0.1 },
      { x: 4.75, mix: FREIGHT, rate: 0.14 },
    ],
    recedeLanes: [
      { x: -3.25, mix: PORT_MIXED, rate: 0.14 },
      { x: -6.75, mix: FREIGHT, rate: 0.14 },
    ],
    detectZ: 40,
    ground: '#bdb9ad',
    props: (r) => {
      const out: Prop[] = [box(9.3, 9.4, 7, FAR_Z, 0, 2.4, POLE), ...streetLights(7.7, 5.6, 30, 36)];
      // Container stacks in the yard
      for (let x = 11; x < 38; x += 3) {
        for (let z = 24; z < 300; z += 13.2) {
          if (r() < 0.12) continue;
          const levels = 1 + Math.floor(r() * 4);
          for (let l = 0; l < levels; l += 1) {
            out.push(box(x, x + 2.44, z, z + 12.2, l * 2.6, (l + 1) * 2.6, pick(r, CONTAINER_COLORS)));
          }
        }
      }
      // Warehouses and quay cranes on the other side
      out.push(...buildingRow(r, { x0: -40, x1: -14 }, 20, 8, 12, [40, 80], [8, 14]));
      [90, 170, 250].forEach((z) => {
        [z, z + 14].forEach((zz) => {
          out.push(box(-52, -51, zz, zz + 1, 0, 42, '#334155'));
          out.push(box(-64, -63, zz, zz + 1, 0, 42, '#334155'));
          out.push(box(-72, -30, zz, zz + 1, 40, 42, '#334155'));
        });
      });
      return out;
    },
  },
};

/* ------------------------------------------------------------------ */
/* Vehicles as simple 3D models                                        */
/* ------------------------------------------------------------------ */

/**
 * Model parts in vehicle space: f forward from the front (0) to the back (negative),
 * r to the vehicle's right, u up. Box faces can have their own colours.
 */
interface Part {
  f0: number;
  f1: number;
  r: number;
  u0: number;
  u1: number;
  color: string;
  front?: string;
  rear?: string;
  side?: string;
  top?: string;
}
interface Detail {
  /** Corners in vehicle space [f, r, u]. */
  q: Array<[number, number, number]>;
  face: 'front' | 'rear';
  color: string;
  plate?: boolean;
}
interface Model {
  parts: Part[];
  details: Detail[];
  helmet?: { f: number; u: number; color: string };
  height: number;
}

const GLASS = '#1e293b';
const TYRE = '#111418';
const LIGHT = '#f8fafc';
const TAIL = '#7f1d1d';

/** Front or rear quad from r and u ranges on a plane at distance f. */
const quad = (f: number, r0: number, r1: number, u0: number, u1: number): Detail['q'] => [
  [f, r0, u1],
  [f, r1, u1],
  [f, r1, u0],
  [f, r0, u0],
];

function buildModel(kind: VehicleKind, color: string, accent: string): Model {
  const L = VEHICLE_SPECS[kind].len;
  const front = (f: number, hw: number, plateU: number, lightU: number, plateW = 0.26): Detail[] => [
    { q: quad(f, -hw + 0.08, -hw + 0.36, lightU, lightU + 0.14), face: 'front', color: LIGHT },
    { q: quad(f, hw - 0.36, hw - 0.08, lightU, lightU + 0.14), face: 'front', color: LIGHT },
    { q: quad(f, -plateW, plateW, plateU, plateU + 0.12), face: 'front', color: '#ffffff', plate: true },
  ];
  const rear = (f: number, hw: number, u: number): Detail[] => [
    { q: quad(f, -hw + 0.06, -hw + 0.3, u, u + 0.14), face: 'rear', color: TAIL },
    { q: quad(f, hw - 0.3, hw - 0.06, u, u + 0.14), face: 'rear', color: TAIL },
    { q: quad(f, -0.24, 0.24, u - 0.22, u - 0.1), face: 'rear', color: '#e5e7eb' },
  ];

  switch (kind) {
    case 'motorbike':
      return {
        height: 1.75,
        parts: [
          { f0: -1.62, f1: -2.0, r: 0.05, u0: 0, u1: 0.58, color: TYRE },
          { f0: -1.6, f1: -0.4, r: 0.17, u0: 0.32, u1: 0.78, color, top: shade(color, 1.1) },
          { f0: -0.1, f1: -0.46, r: 0.05, u0: 0, u1: 0.58, color: TYRE },
          { f0: -0.18, f1: -0.5, r: 0.2, u0: 0.55, u1: 1.0, color },
          { f0: -0.55, f1: -0.62, r: 0.36, u0: 0.98, u1: 1.03, color: '#334155' },
          // Rider: legs, torso
          { f0: -0.7, f1: -1.25, r: 0.2, u0: 0.55, u1: 0.95, color: '#334155' },
          { f0: -0.85, f1: -1.25, r: 0.22, u0: 0.95, u1: 1.5, color: accent === '#f8fafc' ? '#475569' : '#1f2937' },
        ],
        details: [
          { q: quad(-0.18, -0.09, 0.09, 0.82, 0.95), face: 'front', color: LIGHT },
          { q: quad(-0.18, -0.12, 0.12, 0.6, 0.7), face: 'front', color: '#ffffff', plate: true },
          { q: quad(-2.0, -0.07, 0.07, 0.62, 0.7), face: 'rear', color: TAIL },
        ],
        helmet: { f: -1.02, u: 1.64, color: accent },
      };
    case 'truck':
    case 'container': {
      const cargoTop = kind === 'container' ? 3.9 : 3.3;
      const cargoBottom = kind === 'container' ? 1.25 : 0.95;
      return {
        height: cargoTop,
        parts: [
          { f0: -0.4, f1: -L + 0.4, r: 1.05, u0: 0, u1: 0.95, color: TYRE },
          { f0: -2.55, f1: -L, r: 1.22, u0: cargoBottom, u1: cargoTop, color: accent, top: shade(accent, 1.12) },
          { f0: 0, f1: -2.3, r: 1.15, u0: 0.45, u1: 2.7, color, front: color, top: shade(color, 1.1) },
        ],
        details: [
          { q: quad(0, -1.0, 1.0, 1.55, 2.5), face: 'front', color: GLASS },
          { q: quad(0, -0.7, 0.7, 0.75, 1.15), face: 'front', color: '#475569' },
          ...front(0, 1.15, 0.5, 0.72, 0.3),
          ...rear(-L, 1.22, cargoBottom + 0.25),
        ],
      };
    }
    case 'bus':
      return {
        height: 3.15,
        parts: [
          { f0: -0.5, f1: -L + 0.5, r: 1.1, u0: 0, u1: 0.4, color: TYRE },
          { f0: 0, f1: -L, r: 1.25, u0: 0.35, u1: 3.15, color, top: shade(color, 1.1) },
        ],
        details: [
          { q: quad(0, -1.12, 1.12, 1.35, 2.85), face: 'front', color: GLASS },
          { q: quad(0, -0.9, 0.9, 2.88, 3.05), face: 'front', color: '#0f172a' },
          ...front(0, 1.25, 0.5, 0.75, 0.3),
          ...rear(-L, 1.25, 1.1),
        ],
      };
    default: {
      const suv = kind === 'suv';
      const hw = suv ? 0.97 : 0.9;
      const bodyTop = suv ? 1.0 : 0.85;
      const roof = suv ? 1.75 : 1.45;
      return {
        height: roof,
        parts: [
          { f0: -0.35, f1: -L + 0.35, r: hw - 0.05, u0: 0, u1: 0.3, color: TYRE },
          { f0: 0, f1: -L, r: hw, u0: 0.28, u1: bodyTop, color, top: shade(color, 1.1) },
          {
            f0: suv ? -1.25 : -1.35,
            f1: suv ? -4.4 : -3.45,
            r: hw - 0.12,
            u0: bodyTop,
            u1: roof,
            color,
            front: GLASS,
            rear: GLASS,
            side: shade(GLASS, 1.25),
            top: shade(color, 1.14),
          },
        ],
        details: [
          { q: quad(0, -0.42, 0.42, bodyTop - 0.38, bodyTop - 0.2), face: 'front', color: '#1f2937' },
          ...front(0, hw, 0.33, bodyTop - 0.27),
          ...rear(-L, hw, bodyTop - 0.18),
        ],
      };
    }
  }
}

/* ------------------------------------------------------------------ */
/* Lanes and vehicles                                                  */
/* ------------------------------------------------------------------ */

interface Lane {
  kind: 'approach' | 'recede' | 'cross';
  /** Start point and heading on the ground. */
  x0: number;
  z0: number;
  hx: number;
  hz: number;
  length: number;
  group: 'main' | 'cross';
  stopS?: number;
  detectS?: number;
  slow?: { from: number; to: number; kmh: number };
  rate: number;
  mix: Mix;
  nextSpawn: number;
}

interface Vehicle {
  lane: Lane;
  s: number;
  v: number;
  desired: number;
  kind: VehicleKind;
  len: number;
  /** Sideways offset within the lane (motorbikes do not keep to the middle). */
  offset: number;
  model: Model;
  plate: string;
  runsRed: boolean;
  detectedAt?: number;
  measuredKmh?: number;
  redLightAt?: number;
}

const ACCEL = 2.6; // m/s²
const DECEL = 6.5;
const MIN_GAP = 2.2;
const HEADWAY = 1.1;
const LABEL_SECONDS = 2.2;
const kmh = (ms: number) => ms * 3.6;

const along = (lane: Lane, z: number) => (lane.hz < 0 ? lane.z0 - z : z - lane.z0);

function buildLanes(layout: Layout): Lane[] {
  const lanes: Lane[] = [];
  layout.approachLanes.forEach(({ x, mix, rate }) => {
    const lane: Lane = {
      kind: 'approach',
      x0: x,
      z0: SPAWN_Z,
      hx: 0,
      hz: -1,
      length: SPAWN_Z + 30,
      group: 'main',
      rate,
      mix,
      nextSpawn: 0,
    };
    if (layout.junction) lane.stopS = along(lane, layout.junction.stopLineZ);
    lane.detectS = along(lane, layout.detectZ);
    lanes.push(lane);
  });
  layout.recedeLanes.forEach(({ x, mix, rate }) =>
    lanes.push({ kind: 'recede', x0: x, z0: -20, hx: 0, hz: 1, length: SPAWN_Z + 40, group: 'main', rate, mix, nextSpawn: 0 }),
  );

  if (layout.junction) {
    // Side road across the junction, just in front of the camera.
    const crossMix: Mix = [['car', 4], ['motorbike', 4], ['suv', 1], ['bus', 0.3]];
    lanes.push({ kind: 'cross', x0: -70, z0: 14.2, hx: 1, hz: 0, length: 150, group: 'cross', stopS: 49, rate: 0.35, mix: crossMix, nextSpawn: 0 });
    lanes.push({ kind: 'cross', x0: 70, z0: 11.6, hx: -1, hz: 0, length: 150, group: 'cross', stopS: 58.5, rate: 0.35, mix: crossMix, nextSpawn: 0 });
  }

  const slow = layout.slow;
  if (slow) {
    lanes.forEach((lane) => {
      const a = along(lane, slow.z0);
      const b = along(lane, slow.z1);
      // Start braking well before the slow section.
      lane.slow = { from: Math.min(a, b) - 30, to: Math.max(a, b), kmh: slow.kmh };
    });
  }
  return lanes;
}

/* ------------------------------------------------------------------ */
/* Scene                                                               */
/* ------------------------------------------------------------------ */

/** Distance from the camera to the nearest part of a prop, for painter's order. */
function propDistance(p: Prop): number {
  const dx = Math.max(0, p.x0 - CAM.x, CAM.x - p.x1);
  const dz = Math.max(0, p.z0 - CAM.z);
  return Math.hypot(dx, dz);
}

export class PerspectiveScene implements SimEngine {
  t = 0;
  private layout: Layout;
  private lanes: Lane[];
  private vehicles: Vehicle[] = [];
  private rand: Rand;
  private props: Prop[];
  private limitKmh: number;

  constructor(seed: string, limitKmh: number, kind: SceneKind) {
    this.layout = LAYOUTS[kind];
    this.limitKmh = Math.max(10, limitKmh);
    this.lanes = buildLanes(this.layout);
    this.rand = mulberry32(hashString(`${seed}:${kind}:perspective`));
    this.lanes.forEach((l) => (l.nextSpawn = this.rand() * 3));
    const median = this.layout.median;
    this.props = [
      ...(median ? [box(median.x0, median.x1, median.zStart, FAR_Z, 0, median.h, median.color)] : []),
      ...this.layout.props(mulberry32(hashString(`${seed}:props`)), this.limitKmh),
    ].sort((a, b) => propDistance(b) - propDistance(a) || a.y0 - b.y0);
    this.advance(40);
  }

  /** Traffic light for the camera's approach; only junctions have one. */
  get signal(): SignalState | undefined {
    return this.layout.junction ? signalAt('main', this.t) : undefined;
  }

  /* ---------------- Simulation ---------------- */

  private spawn(lane: Lane, inLane: Vehicle[]) {
    const r = this.rand;
    const kind = pickWeighted(r, lane.mix);
    const spec = VEHICLE_SPECS[kind];
    let share = between(r, spec.speed[0], spec.speed[1]);
    if ((kind === 'car' || kind === 'suv' || kind === 'motorbike') && r() < 0.14) share = between(r, 1.15, 1.4);
    const limit = lane.kind === 'cross' ? Math.min(this.limitKmh, 40) : this.limitKmh;
    const desired = (limit * share) / 3.6;
    const color =
      kind === 'truck' || kind === 'container'
        ? pick(r, CAB_COLORS)
        : kind === 'bus'
          ? pick(r, ['#e2e8f0', '#1e40af', '#f8fafc'])
          : pick(r, CAR_COLORS);
    const accent =
      kind === 'container'
        ? pick(r, CONTAINER_COLORS)
        : kind === 'truck'
          ? pick(r, ['#a8a29e', '#d6d3d1', '#57534e'])
          : pick(r, HELMET_COLORS);
    const last = inLane[inLane.length - 1];
    this.vehicles.push({
      lane,
      s: 0,
      v: last ? Math.min(desired, last.v) : desired,
      desired,
      kind,
      len: spec.len,
      offset: kind === 'motorbike' ? between(r, -1.0, 1.0) : between(r, -0.15, 0.15),
      model: buildModel(kind, color, accent),
      plate: demoPlate(r),
      runsRed: false,
    });
  }

  /** When the light turns red, a driver at the front who is still coming fast may run it. */
  private pickRedLightRunner() {
    if (this.rand() > 0.7) return;
    const candidates = this.lanes
      .filter((lane) => lane.kind === 'approach' && lane.stopS !== undefined)
      .map((lane) => {
        const before = this.vehicles
          .filter((v) => v.lane === lane && v.s < (lane.stopS as number))
          .sort((a, b) => b.s - a.s);
        return before[0];
      })
      .filter((v): v is Vehicle => {
        if (!v || v.v < 5) return false;
        const toLine = (v.lane.stopS as number) - v.s;
        return toLine > 4 && toLine < 45;
      });
    if (candidates.length === 0) return;
    const runner = pick(this.rand, candidates);
    runner.runsRed = true;
    runner.desired = Math.max(runner.desired, (this.limitKmh * between(this.rand, 0.95, 1.25)) / 3.6);
  }

  step(dt: number) {
    const hasSignal = Boolean(this.layout.junction);
    const before = hasSignal ? signalAt('main', this.t) : 'green';
    this.t += dt;
    const t = this.t;
    const mainLight: SignalState = hasSignal ? signalAt('main', t) : 'green';
    if (before !== 'red' && mainLight === 'red') this.pickRedLightRunner();

    this.lanes.forEach((lane) => {
      const inLane = this.vehicles.filter((v) => v.lane === lane).sort((a, b) => b.s - a.s);
      const light: SignalState = hasSignal ? signalAt(lane.group, t) : 'green';

      inLane.forEach((veh, i) => {
        let target = veh.desired;
        if (lane.slow && veh.s > lane.slow.from && veh.s < lane.slow.to) target = Math.min(target, lane.slow.kmh / 3.6);
        const leader = inLane[i - 1];
        let gap = Infinity;
        let leaderV = target;
        if (leader) {
          gap = leader.s - leader.len - veh.s;
          leaderV = leader.v;
        }
        if (lane.stopS !== undefined && light !== 'green' && veh.s < lane.stopS && !veh.runsRed) {
          const toLine = lane.stopS - veh.s;
          const canStop = toLine > (veh.v * veh.v) / (2 * DECEL) || light === 'red';
          if (canStop && toLine < gap) {
            gap = toLine;
            leaderV = 0;
          }
        }
        const safe = MIN_GAP + veh.v * HEADWAY;
        if (gap < safe) target = Math.min(target, (leaderV * Math.max(0, gap - MIN_GAP / 2)) / safe);

        veh.v = Math.max(0, veh.v + Math.max(-DECEL * dt, Math.min(ACCEL * dt, target - veh.v)));
        const prev = veh.s;
        veh.s += veh.v * dt;
        if (leader) veh.s = Math.min(veh.s, leader.s - leader.len - 0.8);

        if (lane.detectS !== undefined && veh.detectedAt === undefined && prev < lane.detectS && veh.s >= lane.detectS) {
          veh.detectedAt = t;
          veh.measuredKmh = Math.round(kmh(veh.v));
        }
        if (lane.stopS !== undefined && lane.kind === 'approach' && prev < lane.stopS && veh.s >= lane.stopS && mainLight === 'red') {
          veh.redLightAt = t;
          veh.measuredKmh = Math.round(kmh(veh.v));
        }
      });

      // Traffic leaving a junction only flows while the main road has green.
      const canSpawn = lane.kind !== 'recede' || mainLight === 'green';
      if (t >= lane.nextSpawn) {
        const last = inLane[inLane.length - 1];
        if (canSpawn && (!last || last.s - last.len > MIN_GAP * 2)) {
          this.spawn(lane, inLane);
          lane.nextSpawn = t + -Math.log(1 - this.rand() * 0.95) / lane.rate;
        } else {
          lane.nextSpawn = t + 0.4;
        }
      }
    });

    this.vehicles = this.vehicles.filter((v) => v.s - v.len < v.lane.length);
  }

  advance(seconds: number) {
    for (let e = 0; e < seconds; e += 0.05) this.step(0.05);
  }

  /* ---------------- Drawing: scenery ---------------- */

  drawBackground(ctx: Ctx) {
    const L = this.layout;
    const horizon = H / 2 - FOCAL * Math.tan(PITCH);

    // Sky and distant haze
    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#d5dde6');
    sky.addColorStop(1, '#eef1f4');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, horizon + 1);
    ctx.fillStyle = shade(L.ground, 0.95);
    ctx.fillRect(0, horizon, W, H - horizon);

    // Ground, footpaths or shoulders, carriageways
    fillWorld(ctx, groundRect(-120, 120, 7, FAR_Z), L.ground);
    L.strips.forEach((st) => fillWorld(ctx, groundRect(st.x0, st.x1, st.zStart, FAR_Z, st.y), st.color));
    if (L.junction) fillWorld(ctx, groundRect(-80, 80, L.junction.crossRoad.z0, L.junction.crossRoad.z1), '#575b61');
    fillWorld(ctx, groundRect(L.opposite.x0, L.approach.x1, L.junction ? L.junction.crossRoad.z1 : 7, FAR_Z), '#555960');

    // Lane markings (white). Near a junction the lane lines are solid.
    const line = (x: number, z0: number, z1: number, w = 0.15) =>
      fillWorld(ctx, groundRect(x - w / 2, x + w / 2, z0, z1, 0.01), '#eef0f2');
    const dashed = (x: number, from: number) => {
      for (let z = from; z < FAR_Z; z += 9) line(x, z, z + 3);
    };
    const start = L.junction ? L.junction.zebra.z1 + 0.4 : 7;
    // Edge lines; where the carriageways meet without a median this gives a double centre line.
    [L.approach.x0 + 0.1, L.approach.x1 - 0.1, L.opposite.x0 + 0.1, L.opposite.x1 - 0.1].forEach((x) =>
      line(x, start, FAR_Z),
    );
    L.dashed.forEach((x) => {
      const onApproach = x > L.approach.x0 && x < L.approach.x1;
      if (L.junction && onApproach) {
        line(x, L.junction.stopLineZ + 0.4, 48);
        dashed(x, 51);
      } else {
        dashed(x, start + 2);
      }
    });

    const zebra = (z0: number, z1: number) => {
      for (let x = L.opposite.x0 + 0.3; x < L.approach.x1 - 0.4; x += 1.1) {
        fillWorld(ctx, groundRect(x, x + 0.55, z0, z1, 0.01), '#eef0f2');
      }
    };
    if (L.junction) {
      const { stopLineZ } = L.junction;
      fillWorld(ctx, groundRect(L.approach.x0, L.approach.x1, stopLineZ, stopLineZ + 0.4, 0.01), '#f8fafc');
      zebra(L.junction.zebra.z0, L.junction.zebra.z1);
      // Straight-ahead arrows on the approach lanes
      L.approachLanes.forEach(({ x }) => {
        const z = 27;
        fillWorld(ctx, groundRect(x - 0.12, x + 0.12, z, z + 3.2, 0.01), '#e9ecef');
        fillWorld(ctx, [{ x: x - 0.5, y: 0.01, z }, { x: x + 0.5, y: 0.01, z }, { x, y: 0.01, z: z - 1.3 }], '#e9ecef');
      });
    }
    if (L.zebra) zebra(L.zebra.z0, L.zebra.z1);

    // Raised scenery, already sorted far to near.
    this.props.forEach((prop) => drawProp(ctx, prop));
  }

  /* ---------------- Drawing: vehicles and detections ---------------- */

  private frame(veh: Vehicle) {
    const { lane } = veh;
    // Heading, and the driver's right-hand side.
    const hx = lane.hx;
    const hz = lane.hz;
    const rx = hz;
    const rz = -hx;
    const fx = lane.x0 + hx * veh.s + rx * veh.offset;
    const fz = lane.z0 + hz * veh.s + rz * veh.offset;
    const world = (f: number, r: number, u: number): Vec3 => ({ x: fx + hx * f + rx * r, y: u, z: fz + hz * f + rz * r });
    // Which way faces point, relative to the camera position.
    const facing = (nx: number, nz: number, px: number, pz: number) => nx * (CAM.x - px) + nz * (CAM.z - pz) > 0;
    return { world, facing, hx, hz, rx, rz, fx, fz };
  }

  private drawVehicle(ctx: Ctx, veh: Vehicle, bounds: { x0: number; y0: number; x1: number; y1: number }) {
    const { world, facing, hx, hz, rx, rz } = this.frame(veh);
    const grow = (pts: Pt[] | null) => {
      pts?.forEach((p) => {
        bounds.x0 = Math.min(bounds.x0, p.x);
        bounds.y0 = Math.min(bounds.y0, p.y);
        bounds.x1 = Math.max(bounds.x1, p.x);
        bounds.y1 = Math.max(bounds.y1, p.y);
      });
    };
    // Shadow on the road
    const L = veh.len;
    const hw = veh.model.parts.reduce((m, p) => Math.max(m, p.r), 0);
    fillWorld(ctx, [world(0.2, -hw - 0.1, 0.005), world(0.2, hw + 0.1, 0.005), world(-L - 0.2, hw + 0.1, 0.005), world(-L - 0.2, -hw - 0.1, 0.005)], 'rgba(0,0,0,0.25)');

    let frontVisible = false;
    let rearVisible = false;

    // Parts, the ones further from the camera first.
    const distance = (p: Part) => {
      const c = world((p.f0 + p.f1) / 2, 0, 0);
      return Math.hypot(c.x - CAM.x, c.z - CAM.z);
    };
    const parts = [...veh.model.parts].sort((a, b) => distance(b) - distance(a));
    parts.forEach((p) => {
      const c = (f: number, r: number, u: number) => world(f, r, u);
      const front = world(p.f0, 0, (p.u0 + p.u1) / 2);
      const rear = world(p.f1, 0, (p.u0 + p.u1) / 2);
      const right = world((p.f0 + p.f1) / 2, p.r, (p.u0 + p.u1) / 2);
      const left = world((p.f0 + p.f1) / 2, -p.r, (p.u0 + p.u1) / 2);
      const faces: Array<[boolean, Vec3[], string]> = [
        [facing(hx, hz, front.x, front.z), [c(p.f0, -p.r, p.u0), c(p.f0, p.r, p.u0), c(p.f0, p.r, p.u1), c(p.f0, -p.r, p.u1)], p.front ?? p.color],
        [facing(-hx, -hz, rear.x, rear.z), [c(p.f1, -p.r, p.u0), c(p.f1, p.r, p.u0), c(p.f1, p.r, p.u1), c(p.f1, -p.r, p.u1)], p.rear ?? shade(p.color, 0.9)],
        [facing(rx, rz, right.x, right.z), [c(p.f0, p.r, p.u0), c(p.f1, p.r, p.u0), c(p.f1, p.r, p.u1), c(p.f0, p.r, p.u1)], p.side ?? shade(p.color, 0.8)],
        [facing(-rx, -rz, left.x, left.z), [c(p.f0, -p.r, p.u0), c(p.f1, -p.r, p.u0), c(p.f1, -p.r, p.u1), c(p.f0, -p.r, p.u1)], p.side ?? shade(p.color, 0.8)],
        [CAM.y > p.u1, [c(p.f0, -p.r, p.u1), c(p.f0, p.r, p.u1), c(p.f1, p.r, p.u1), c(p.f1, -p.r, p.u1)], p.top ?? shade(p.color, 1.1)],
      ];
      faces.forEach(([visible, pts, color], i) => {
        if (!visible) return;
        if (i === 0) frontVisible = true;
        if (i === 1) rearVisible = true;
        const proj = projectPolygon(pts);
        if (!proj) return;
        fillPoly(ctx, proj, color);
        grow(proj);
      });
    });

    // Lights, windscreens and plates on the visible end.
    veh.model.details.forEach((d) => {
      if ((d.face === 'front' && !frontVisible) || (d.face === 'rear' && !rearVisible)) return;
      const proj = projectPolygon(d.q.map(([f, r, u]) => world(f, r, u)));
      if (!proj || proj.length !== 4) return;
      fillPoly(ctx, proj, d.color);
      if (d.plate) drawQuadText(ctx, proj, [veh.plate], '#0f172a');
    });

    // Helmet
    const helmet = veh.model.helmet;
    if (helmet) {
      const c = project(world(helmet.f, 0, helmet.u));
      const cam = toCam(world(helmet.f, 0, helmet.u));
      if (c && cam.d > NEAR) {
        const radius = (FOCAL * 0.16) / cam.d;
        ctx.fillStyle = helmet.color;
        ctx.beginPath();
        ctx.arc(c.x, c.y, radius, 0, Math.PI * 2);
        ctx.fill();
        if (frontVisible) {
          ctx.fillStyle = GLASS;
          ctx.beginPath();
          ctx.ellipse(c.x, c.y + radius * 0.1, radius * 0.7, radius * 0.38, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        grow([{ x: c.x - radius, y: c.y - radius }, { x: c.x + radius, y: c.y + radius }]);
      }
    }
  }

  drawDynamic(ctx: Ctx, labelSize: number) {
    // Painter's order: furthest vehicles first.
    const dist = (v: Vehicle) => {
      const { fx, fz, hx, hz } = this.frame(v);
      const cx = fx - (hx * v.len) / 2;
      const cz = fz - (hz * v.len) / 2;
      return Math.hypot(cx - CAM.x, cz - CAM.z);
    };
    const ordered = this.vehicles.map((v) => ({ v, d: dist(v) })).sort((a, b) => b.d - a.d);
    const labels: Array<{ veh: Vehicle; b: { x0: number; y0: number; x1: number; y1: number } }> = [];

    ordered.forEach(({ v }) => {
      const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
      this.drawVehicle(ctx, v, b);
      const showDetect = v.detectedAt !== undefined && this.t - v.detectedAt < LABEL_SECONDS;
      const showRed = v.redLightAt !== undefined && this.t - v.redLightAt < LABEL_SECONDS + 0.6;
      if ((showDetect || showRed) && b.x1 > b.x0 && b.y0 < H) labels.push({ veh: v, b });
    });

    // Boxes and labels on top of everything.
    ctx.font = `600 ${labelSize}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    const placed: Array<{ x: number; y: number; w: number; h: number }> = [];
    const overlaps = (a: { x: number; y: number; w: number; h: number }) =>
      placed.some((p) => a.x < p.x + p.w && p.x < a.x + a.w && a.y < p.y + p.h && p.y < a.y + a.h);

    labels.forEach(({ veh, b }) => {
      const redLight = veh.redLightAt !== undefined && this.t - veh.redLightAt < LABEL_SECONDS + 0.6;
      const speeding = (veh.measuredKmh ?? 0) > this.limitKmh;
      const flagged = redLight || speeding;
      const pad = 3;
      const box = { x: b.x0 - pad, y: b.y0 - pad, w: b.x1 - b.x0 + pad * 2, h: b.y1 - b.y0 + pad * 2 };
      ctx.strokeStyle = flagged ? '#dc2626' : '#ffffff';
      ctx.lineWidth = Math.max(1.5, labelSize / 6);
      ctx.strokeRect(box.x, box.y, box.w, Math.min(box.h, H - box.y - 1));

      const text = `${redLight ? 'RED LIGHT  ' : ''}${veh.plate}  ${veh.measuredKmh ?? 0} km/h`;
      const padX = labelSize * 0.45;
      const h = labelSize * 1.5;
      const w = ctx.measureText(text).width + padX * 2;
      let lx = Math.max(2, Math.min(W - w - 2, box.x));
      let ly = Math.max(2, box.y - h - 2);
      for (let i = 0; i < 3 && overlaps({ x: lx, y: ly, w, h }); i += 1) ly = Math.max(2, ly - h - 2);
      if (overlaps({ x: lx, y: ly, w, h })) lx = Math.max(2, Math.min(W - w - 2, lx + w + 4));
      placed.push({ x: lx, y: ly, w, h });
      ctx.fillStyle = flagged ? '#dc2626' : '#ffffff';
      ctx.fillRect(lx, ly, w, h);
      ctx.fillStyle = flagged ? '#ffffff' : '#0f172a';
      ctx.fillText(text, lx + padX, ly + h / 2 + 0.5);
    });
  }
}
