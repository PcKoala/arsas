/**
 * Animated top-down traffic scene used in place of camera video when a camera has no
 * stream. Everything here is simulated: vehicles, plates and speeds are generated.
 *
 * Coordinates are in a fixed 640 x 360 "scene" space (8 px = 1 m); the canvas component
 * scales them to the element size.
 */
import type { LocationType } from '../types/arsas';

export const SCENE_W = 640;
export const SCENE_H = 360;

const PX_PER_M = 8;
const LANE_W = 28; // 3.5 m
const MARGIN = 140; // vehicles enter and leave out of view
const ACCEL = 40; // px/s² (5 m/s²)
const DECEL = 160; // px/s²
const MIN_GAP = 14; // px between stopped vehicles
const HEADWAY_S = 0.9;
const LABEL_SECONDS = 1.8;

const kmhToPx = (kmh: number) => (kmh / 3.6) * PX_PER_M;
const pxToKmh = (px: number) => (px / PX_PER_M) * 3.6;

export type SceneKind = 'toll' | 'tollgate' | 'intersection' | 'school' | 'port';

export function sceneKindFor(locationType?: LocationType): SceneKind {
  switch (locationType) {
    case 'Toll road':
      return 'toll';
    case 'Toll gate':
      return 'tollgate';
    case 'Port':
      return 'port';
    case 'School zone':
      return 'school';
    default:
      return 'intersection';
  }
}

/* ------------------------------------------------------------------ */
/* Random numbers (seeded per camera so every camera looks different)  */
/* ------------------------------------------------------------------ */

export function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Rand = () => number;
export const between = (r: Rand, min: number, max: number) => min + r() * (max - min);
export const pick = <T,>(r: Rand, items: readonly T[]) => items[Math.floor(r() * items.length)];

export function pickWeighted<T>(r: Rand, items: ReadonlyArray<readonly [T, number]>): T {
  const total = items.reduce((sum, [, w]) => sum + w, 0);
  let x = r() * total;
  for (const [item, w] of items) {
    x -= w;
    if (x <= 0) return item;
  }
  return items[items.length - 1][0];
}

/* ------------------------------------------------------------------ */
/* Vehicles                                                            */
/* ------------------------------------------------------------------ */

export type VehicleKind = 'car' | 'suv' | 'motorbike' | 'truck' | 'container' | 'bus';

/** Length and width in metres, and desired-speed range as a share of the speed limit. */
export const VEHICLE_SPECS: Record<VehicleKind, { len: number; wid: number; speed: [number, number] }> = {
  car: { len: 4.4, wid: 1.8, speed: [0.65, 1.15] },
  suv: { len: 4.8, wid: 1.95, speed: [0.65, 1.12] },
  motorbike: { len: 2.0, wid: 0.8, speed: [0.6, 1.15] },
  truck: { len: 8.0, wid: 2.4, speed: [0.55, 0.9] },
  container: { len: 16, wid: 2.5, speed: [0.5, 0.85] },
  bus: { len: 12, wid: 2.5, speed: [0.6, 0.95] },
};

// Neutral body colours only, so red stays reserved for "over the limit".
export const CAR_COLORS = ['#f8fafc', '#e5e7eb', '#cbd5e1', '#94a3b8', '#64748b', '#334155', '#1f2937', '#111827', '#1e3a8a', '#78716c'];
export const CAB_COLORS = ['#f8fafc', '#e2e8f0', '#1e40af', '#64748b', '#334155'];
export const CONTAINER_COLORS = ['#1e40af', '#475569', '#78350f', '#e5e7eb', '#0e7490', '#334155'];
export const HELMET_COLORS = ['#f8fafc', '#111827', '#1e40af', '#94a3b8'];
const PLATE_PREFIXES = ['B', 'B', 'B', 'B', 'D', 'F', 'A', 'L', 'T', 'E'];
const LETTERS = 'ABCDEFGHJKLMNPRSTUVWXYZ';

export function demoPlate(r: Rand): string {
  const n = 1 + Math.floor(r() * 9999);
  const suffixLength = 1 + Math.floor(r() * 3);
  let suffix = '';
  for (let i = 0; i < suffixLength; i += 1) suffix += LETTERS[Math.floor(r() * LETTERS.length)];
  return `${pick(r, PLATE_PREFIXES)} ${n} ${suffix}`;
}

interface Lane {
  axis: 'h' | 'v';
  dir: 1 | -1;
  /** y for horizontal lanes, x for vertical lanes. */
  pos: number;
  group: 'main' | 'cross';
  length: number;
  /** Distance along the lane of the detection line (main lanes only). */
  detectS?: number;
  /** Distance along the lane of the stop line at traffic lights. */
  stopS?: number;
  /** Lower speed between two distances, e.g. through toll booths. */
  slowZone?: { from: number; to: number; kmh: number };
  /** Average vehicles per second. */
  rate: number;
  mix: ReadonlyArray<readonly [VehicleKind, number]>;
  nextSpawn: number;
}

interface Vehicle {
  lane: Lane;
  /** Distance along the lane of the vehicle's front. */
  s: number;
  v: number;
  desired: number;
  kind: VehicleKind;
  len: number;
  wid: number;
  color: string;
  accent: string;
  plate: string;
  detectedAt?: number;
  measuredKmh?: number;
}

export interface Scene {
  kind: SceneKind;
  limitKmh: number;
  lanes: Lane[];
  vehicles: Vehicle[];
  t: number;
  rand: Rand;
  /** Vertical road position for the intersection. */
  crossX: number;
  roadCenterY: number;
}

/* ------------------------------------------------------------------ */
/* Scene layouts                                                       */
/* ------------------------------------------------------------------ */

const hLength = SCENE_W + 2 * MARGIN;
const vLength = SCENE_H + 2 * MARGIN;

/** Distance along a horizontal lane at which the vehicle front reaches screen x. */
const sAtX = (dir: 1 | -1, x: number) => (dir === 1 ? x + MARGIN : SCENE_W + MARGIN - x);
const sAtY = (dir: 1 | -1, y: number) => (dir === 1 ? y + MARGIN : SCENE_H + MARGIN - y);

function hLane(
  dir: 1 | -1,
  y: number,
  rate: number,
  mix: Lane['mix'],
  detectX: number,
  extra: Partial<Lane> = {},
): Lane {
  return {
    axis: 'h',
    dir,
    pos: y,
    group: 'main',
    length: hLength,
    detectS: sAtX(dir, detectX),
    rate,
    mix,
    nextSpawn: 0,
    ...extra,
  };
}

/** Left-hand traffic: vehicles moving right use the upper carriageway. */
function buildLanes(kind: SceneKind, centerY: number, crossX: number): Lane[] {
  const fast: Lane['mix'] = [['car', 6], ['suv', 3], ['bus', 0.4]];
  const slow: Lane['mix'] = [['car', 3], ['suv', 1.5], ['truck', 2], ['bus', 0.8], ['container', 1]];
  const city: Lane['mix'] = [['car', 4.5], ['motorbike', 4], ['suv', 1], ['bus', 0.5], ['truck', 0.6]];

  switch (kind) {
    case 'toll': {
      // 3 lanes each way, central barrier. No motorbikes on toll roads.
      const lanes: Lane[] = [];
      [fast, fast, slow].forEach((mix, i) => {
        const offset = 8 + LANE_W * (i + 0.5);
        const rate = i === 2 ? 0.28 : 0.32;
        lanes.push(hLane(1, centerY - offset, rate, mix, 400));
        lanes.push(hLane(-1, centerY + offset, rate, mix, 240));
      });
      return lanes;
    }
    case 'tollgate': {
      // Booths across the road; vehicles slow down through them, detection after.
      const lanes: Lane[] = [];
      [fast, fast, slow].forEach((mix, i) => {
        const offset = 8 + LANE_W * (i + 0.5);
        lanes.push(
          hLane(1, centerY - offset, 0.25, mix, 500, {
            slowZone: { from: sAtX(1, 190), to: sAtX(1, 330), kmh: 25 },
          }),
        );
        lanes.push(
          hLane(-1, centerY + offset, 0.25, mix, 140, {
            slowZone: { from: sAtX(-1, 450), to: sAtX(-1, 310), kmh: 25 },
          }),
        );
      });
      return lanes;
    }
    case 'intersection': {
      // Two lanes each way on the main road, one each way on the side road, traffic lights.
      // Vehicles stop at the painted stop lines, before the pedestrian crossings.
      const half = 2 * LANE_W;
      const lanes: Lane[] = [];
      [0, 1].forEach((i) => {
        const offset = LANE_W * (i + 0.5);
        lanes.push(
          hLane(1, centerY - offset, 0.3, city, 190, { stopS: sAtX(1, crossX - LANE_W - 32) }),
        );
        lanes.push(
          hLane(-1, centerY + offset, 0.3, city, 470, { stopS: sAtX(-1, crossX + LANE_W + 32) }),
        );
      });
      const crossMix: Lane['mix'] = [['car', 4], ['motorbike', 4], ['suv', 1]];
      // Southbound keeps left, i.e. on the east side of the side road.
      lanes.push({
        axis: 'v',
        dir: 1,
        pos: crossX + LANE_W / 2,
        group: 'cross',
        length: vLength,
        stopS: sAtY(1, centerY - half - 30),
        rate: 0.22,
        mix: crossMix,
        nextSpawn: 0,
      });
      lanes.push({
        axis: 'v',
        dir: -1,
        pos: crossX - LANE_W / 2,
        group: 'cross',
        length: vLength,
        stopS: sAtY(-1, centerY + half + 30),
        rate: 0.22,
        mix: crossMix,
        nextSpawn: 0,
      });
      return lanes;
    }
    case 'school': {
      const mix: Lane['mix'] = [['motorbike', 5], ['car', 4], ['suv', 1], ['bus', 0.3]];
      return [
        hLane(1, centerY - LANE_W / 2, 0.42, mix, 300),
        hLane(-1, centerY + LANE_W / 2, 0.42, mix, 340),
      ];
    }
    case 'port': {
      const freight: Lane['mix'] = [['container', 5], ['truck', 3], ['car', 1]];
      const mixed: Lane['mix'] = [['container', 2], ['truck', 2], ['car', 2], ['motorbike', 1.5]];
      const lanes: Lane[] = [];
      [mixed, freight].forEach((mix, i) => {
        const offset = 4 + LANE_W * (i + 0.5);
        lanes.push(hLane(1, centerY - offset, 0.24, mix, 380));
        lanes.push(hLane(-1, centerY + offset, 0.24, mix, 260));
      });
      return lanes;
    }
  }
}

export function createScene(kind: SceneKind, seed: string, limitKmh: number): Scene {
  const centerY = kind === 'port' ? 236 : kind === 'school' ? 200 : 180;
  const crossX = 330;
  const rand = mulberry32(hashString(`${seed}:${kind}`));
  const scene: Scene = {
    kind,
    limitKmh: Math.max(10, limitKmh),
    lanes: buildLanes(kind, centerY, crossX),
    vehicles: [],
    t: 0,
    rand,
    crossX,
    roadCenterY: centerY,
  };
  scene.lanes.forEach((lane) => {
    lane.nextSpawn = rand() * 2;
  });
  // Warm up so the road is already busy when the view appears.
  advanceScene(scene, 25);
  return scene;
}

/* ------------------------------------------------------------------ */
/* Simulation step                                                     */
/* ------------------------------------------------------------------ */

const CYCLE = 17;
/** Traffic light colour for a road group at time t. */
export function signalFor(group: 'main' | 'cross', t: number): 'green' | 'amber' | 'red' {
  const p = t % CYCLE;
  if (group === 'main') return p < 9 ? 'green' : p < 11 ? 'amber' : 'red';
  return p >= 11.5 && p < 15 ? 'green' : p >= 15 && p < 16.5 ? 'amber' : 'red';
}

function spawn(scene: Scene, lane: Lane, laneVehicles: Vehicle[]) {
  const r = scene.rand;
  const kind = pickWeighted(r, lane.mix);
  const spec = VEHICLE_SPECS[kind];
  let share = between(r, spec.speed[0], spec.speed[1]);
  // A few drivers are well over the limit.
  if ((kind === 'car' || kind === 'suv' || kind === 'motorbike') && r() < 0.14) {
    share = between(r, 1.15, 1.4);
  }
  const limit = lane.group === 'cross' ? Math.min(scene.limitKmh, 40) : scene.limitKmh;
  const desired = kmhToPx(limit * share);
  const last = laneVehicles[laneVehicles.length - 1];
  const color =
    kind === 'truck' || kind === 'container' ? pick(r, CAB_COLORS) : kind === 'bus' ? pick(r, ['#e2e8f0', '#1e40af', '#f8fafc']) : pick(r, CAR_COLORS);
  const accent =
    kind === 'container' ? pick(r, CONTAINER_COLORS) : kind === 'truck' ? pick(r, ['#a8a29e', '#d6d3d1', '#57534e']) : pick(r, HELMET_COLORS);
  const vehicle: Vehicle = {
    lane,
    s: 0,
    v: last ? Math.min(desired, last.v) : desired,
    desired,
    kind,
    len: spec.len * PX_PER_M,
    wid: spec.wid * PX_PER_M,
    color,
    accent,
    plate: demoPlate(r),
  };
  scene.vehicles.push(vehicle);
}

export function stepScene(scene: Scene, dt: number) {
  scene.t += dt;
  const { t } = scene;

  scene.lanes.forEach((lane) => {
    // Vehicles in this lane, front-most first.
    const inLane = scene.vehicles.filter((v) => v.lane === lane).sort((a, b) => b.s - a.s);
    const light = lane.stopS !== undefined ? signalFor(lane.group, t) : 'green';

    inLane.forEach((veh, i) => {
      let target = veh.desired;
      const zone = lane.slowZone;
      if (zone && veh.s > zone.from - 60 && veh.s < zone.to) target = Math.min(target, kmhToPx(zone.kmh));

      // Follow the vehicle ahead.
      const leader = inLane[i - 1];
      let gap = Infinity;
      let leaderV = target;
      if (leader) {
        gap = leader.s - leader.len - veh.s;
        leaderV = leader.v;
      }
      // Treat a red (or amber, if there is room to stop) light as a stopped vehicle.
      if (lane.stopS !== undefined && light !== 'green' && veh.s < lane.stopS) {
        const toLine = lane.stopS - veh.s;
        const canStop = toLine > (veh.v * veh.v) / (2 * DECEL) || light === 'red';
        if (canStop && toLine < gap) {
          gap = toLine;
          leaderV = 0;
        }
      }
      const safeGap = MIN_GAP + veh.v * HEADWAY_S;
      if (gap < safeGap) target = Math.min(target, leaderV * Math.max(0, gap - MIN_GAP / 2) / safeGap);

      const dv = target - veh.v;
      veh.v = Math.max(0, veh.v + Math.max(-DECEL * dt, Math.min(ACCEL * dt, dv)));
      const prevS = veh.s;
      veh.s += veh.v * dt;
      if (leader) veh.s = Math.min(veh.s, leader.s - leader.len - 4);

      // Detection line: record the speed as the front crosses it.
      if (lane.detectS !== undefined && veh.detectedAt === undefined && prevS < lane.detectS && veh.s >= lane.detectS) {
        veh.detectedAt = t;
        veh.measuredKmh = Math.round(pxToKmh(veh.v));
      }
    });

    // New vehicles enter when the entrance is clear.
    if (t >= lane.nextSpawn) {
      const last = inLane[inLane.length - 1];
      if (!last || last.s - last.len > MIN_GAP * 2) {
        spawn(scene, lane, inLane);
        lane.nextSpawn = t + -Math.log(1 - scene.rand() * 0.95) / lane.rate;
      } else {
        lane.nextSpawn = t + 0.3;
      }
    }
  });

  scene.vehicles = scene.vehicles.filter((v) => v.s - v.len < v.lane.length);
}

/** Moves the scene forward by a longer time in small steps. */
export function advanceScene(scene: Scene, seconds: number) {
  const step = 1 / 20;
  for (let elapsed = 0; elapsed < seconds; elapsed += step) stepScene(scene, step);
}

/* ------------------------------------------------------------------ */
/* Drawing                                                             */
/* ------------------------------------------------------------------ */

type Ctx = CanvasRenderingContext2D;

const COLORS = {
  ground: '#d4d1c8',
  groundDark: '#c2beb3',
  asphalt: '#4b5058',
  asphaltDark: '#40444b',
  marking: '#f1f5f9',
  barrier: '#a8adb4',
  building: '#b9c0c9',
  buildingRoof: '#a3abb6',
  sidewalk: '#e2e4e7',
  water: '#5d7790',
  detect: 'rgba(255,255,255,0.55)',
};

function dashedLine(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, dash: number[], width = 2, color = COLORS.marking) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

function zebra(ctx: Ctx, x: number, y: number, w: number, h: number, vertical: boolean) {
  ctx.fillStyle = COLORS.marking;
  if (vertical) {
    for (let yy = y + 2; yy < y + h - 2; yy += 9) ctx.fillRect(x, yy, w, 5);
  } else {
    for (let xx = x + 2; xx < x + w - 2; xx += 9) ctx.fillRect(xx, y, 5, h);
  }
}

/** Horizontal carriageway with lane markings. */
function drawHorizontalRoad(ctx: Ctx, centerY: number, lanesEachWay: number, median: number) {
  const half = median / 2 + lanesEachWay * LANE_W;
  ctx.fillStyle = COLORS.asphalt;
  ctx.fillRect(0, centerY - half - 6, SCENE_W, 2 * half + 12);
  // Edge lines
  ctx.fillStyle = COLORS.marking;
  ctx.fillRect(0, centerY - half, SCENE_W, 2);
  ctx.fillRect(0, centerY + half - 2, SCENE_W, 2);
  // Lane lines
  for (let i = 1; i < lanesEachWay; i += 1) {
    const off = median / 2 + i * LANE_W;
    dashedLine(ctx, 0, centerY - off, SCENE_W, centerY - off, [18, 14]);
    dashedLine(ctx, 0, centerY + off, SCENE_W, centerY + off, [18, 14]);
  }
  // Centre
  if (median > 0) {
    ctx.fillStyle = COLORS.barrier;
    ctx.fillRect(0, centerY - median / 2 + 2, SCENE_W, median - 4);
    ctx.fillStyle = '#7b8189';
    ctx.fillRect(0, centerY - 1, SCENE_W, 2);
  } else {
    ctx.fillStyle = COLORS.marking;
    ctx.fillRect(0, centerY - 3, SCENE_W, 2);
    ctx.fillRect(0, centerY + 1, SCENE_W, 2);
  }
}

function detectionLines(ctx: Ctx, scene: Scene) {
  const seen = new Set<string>();
  scene.lanes.forEach((lane) => {
    if (lane.detectS === undefined || lane.axis !== 'h') return;
    const x = lane.dir === 1 ? lane.detectS - MARGIN : SCENE_W + MARGIN - lane.detectS;
    const key = `${lane.dir}:${x}`;
    const ys = scene.lanes.filter((l) => l.axis === 'h' && l.dir === lane.dir).map((l) => l.pos);
    if (seen.has(key)) return;
    seen.add(key);
    const top = Math.min(...ys) - LANE_W / 2 + 2;
    const bottom = Math.max(...ys) + LANE_W / 2 - 2;
    dashedLine(ctx, x, top, x, bottom, [4, 4], 2, COLORS.detect);
  });
}

/** Static scenery, drawn once per size into an offscreen canvas. */
export function drawBackground(ctx: Ctx, scene: Scene) {
  const cy = scene.roadCenterY;
  ctx.fillStyle = COLORS.ground;
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);

  switch (scene.kind) {
    case 'toll':
    case 'tollgate': {
      // Verges with a subtle texture
      ctx.fillStyle = COLORS.groundDark;
      for (let x = 0; x < SCENE_W; x += 40) {
        ctx.fillRect(x, cy - 112, 20, 4);
        ctx.fillRect(x + 20, cy + 108, 20, 4);
      }
      drawHorizontalRoad(ctx, cy, 3, 16);
      if (scene.kind === 'tollgate') {
        // Canopy and booth islands
        ctx.fillStyle = 'rgba(226,232,240,0.35)';
        ctx.fillRect(262, cy - 104, 56, 208);
        ctx.strokeStyle = 'rgba(241,245,249,0.8)';
        ctx.lineWidth = 2;
        ctx.strokeRect(262, cy - 104, 56, 208);
        ctx.fillStyle = '#d1d5db';
        for (let i = 0; i <= 3; i += 1) {
          const off = 8 + i * LANE_W;
          [cy - off, cy + off].forEach((y) => {
            ctx.fillRect(272, y - 3, 36, 6);
            ctx.fillStyle = '#94a3b8';
            ctx.fillRect(284, y - 5, 12, 10);
            ctx.fillStyle = '#d1d5db';
          });
        }
      }
      break;
    }
    case 'intersection': {
      const half = 2 * LANE_W;
      const cx = scene.crossX;
      // City blocks in the corners
      ctx.fillStyle = COLORS.sidewalk;
      ctx.fillRect(0, 0, SCENE_W, SCENE_H);
      ctx.fillStyle = COLORS.building;
      const blocks: Array<[number, number, number, number]> = [
        [10, 10, cx - LANE_W - 40, cy - half - 34],
        [cx + LANE_W + 30, 10, SCENE_W - (cx + LANE_W + 40), cy - half - 34],
        [10, cy + half + 24, cx - LANE_W - 40, SCENE_H - (cy + half + 34)],
        [cx + LANE_W + 30, cy + half + 24, SCENE_W - (cx + LANE_W + 40), SCENE_H - (cy + half + 34)],
      ];
      blocks.forEach(([x, y, w, h]) => {
        ctx.fillStyle = COLORS.building;
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = COLORS.buildingRoof;
        ctx.fillRect(x + 8, y + 8, w - 16, h - 16);
      });
      drawHorizontalRoad(ctx, cy, 2, 0);
      // Side road
      ctx.fillStyle = COLORS.asphalt;
      ctx.fillRect(cx - LANE_W - 6, 0, 2 * LANE_W + 12, SCENE_H);
      ctx.fillStyle = COLORS.asphaltDark;
      ctx.fillRect(cx - LANE_W - 6, cy - half - 6, 2 * LANE_W + 12, 2 * half + 12);
      dashedLine(ctx, cx, 0, cx, cy - half - 26, [14, 10]);
      dashedLine(ctx, cx, cy + half + 26, cx, SCENE_H, [14, 10]);
      // Crossings and stop lines
      zebra(ctx, cx - LANE_W - 26, cy - half, 16, 2 * half, true);
      zebra(ctx, cx + LANE_W + 10, cy - half, 16, 2 * half, true);
      zebra(ctx, cx - LANE_W, cy - half - 24, 2 * LANE_W, 16, false);
      zebra(ctx, cx - LANE_W, cy + half + 8, 2 * LANE_W, 16, false);
      ctx.fillStyle = COLORS.marking;
      ctx.fillRect(cx - LANE_W - 30, cy - half, 3, half);
      ctx.fillRect(cx + LANE_W + 28, cy, 3, half);
      ctx.fillRect(cx, cy - half - 28, LANE_W, 3);
      ctx.fillRect(cx - LANE_W, cy + half + 26, LANE_W, 3);
      break;
    }
    case 'school': {
      // School building and yard above the road, footpaths on both sides
      ctx.fillStyle = COLORS.building;
      ctx.fillRect(40, 20, 330, 110);
      ctx.fillStyle = COLORS.buildingRoof;
      ctx.fillRect(50, 30, 310, 90);
      ctx.fillStyle = '#e7e5e4';
      ctx.fillRect(390, 30, 220, 100);
      ctx.fillStyle = '#475569';
      ctx.font = '600 16px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SCHOOL', 205, 82);
      ctx.fillStyle = COLORS.sidewalk;
      ctx.fillRect(0, cy - LANE_W - 22, SCENE_W, 16);
      ctx.fillRect(0, cy + LANE_W + 6, SCENE_W, 16);
      drawHorizontalRoad(ctx, cy, 1, 0);
      zebra(ctx, 440, cy - LANE_W, 26, 2 * LANE_W, false);
      // Painted road markings
      ctx.save();
      ctx.fillStyle = 'rgba(241,245,249,0.9)';
      ctx.font = '700 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.translate(150, cy - LANE_W / 2);
      ctx.rotate(Math.PI / 2);
      ctx.fillText('SCHOOL', 0, 0);
      ctx.restore();
      ctx.save();
      ctx.fillStyle = 'rgba(241,245,249,0.9)';
      ctx.font = '700 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.translate(560, cy + LANE_W / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText('SCHOOL', 0, 0);
      ctx.restore();
      break;
    }
    case 'port': {
      // Water, quay and container stacks above the road
      ctx.fillStyle = COLORS.water;
      ctx.fillRect(0, 0, SCENE_W, 44);
      ctx.fillStyle = '#b8b5ad';
      ctx.fillRect(0, 44, SCENE_W, 6);
      const r = mulberry32(7);
      for (let row = 0; row < 3; row += 1) {
        for (let x = 12; x < SCENE_W - 60; x += 70 + Math.floor(r() * 20)) {
          ctx.fillStyle = CONTAINER_COLORS[Math.floor(r() * CONTAINER_COLORS.length)];
          ctx.fillRect(x, 58 + row * 30, 58, 22);
          ctx.fillStyle = 'rgba(0,0,0,0.15)';
          for (let k = 6; k < 58; k += 8) ctx.fillRect(x + k, 58 + row * 30, 1, 22);
        }
      }
      drawHorizontalRoad(ctx, cy, 2, 8);
      ctx.fillStyle = COLORS.groundDark;
      ctx.fillRect(0, cy + 72, SCENE_W, 4);
      break;
    }
  }

  detectionLines(ctx, scene);
}

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

/** Draws one vehicle in local coordinates: front at x = 0, body towards negative x. */
function drawVehicleBody(ctx: Ctx, veh: Vehicle) {
  const { len: L, wid: W } = veh;
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  roundRect(ctx, -L + 2, -W / 2 + 2, L, W, 3);

  switch (veh.kind) {
    case 'motorbike': {
      ctx.fillStyle = '#1f2937';
      roundRect(ctx, -L, -W / 2, L, W, 3);
      ctx.fillStyle = veh.accent;
      ctx.beginPath();
      ctx.arc(-L * 0.52, 0, W * 0.62, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'truck':
    case 'container': {
      const cab = 2.3 * PX_PER_M;
      ctx.fillStyle = veh.accent;
      roundRect(ctx, -L, -W / 2, L - cab - 2, W, 2);
      if (veh.kind === 'container') {
        ctx.fillStyle = 'rgba(0,0,0,0.14)';
        for (let x = -L + 6; x < -cab - 4; x += 7) ctx.fillRect(x, -W / 2, 1, W);
      }
      ctx.fillStyle = veh.color;
      roundRect(ctx, -cab, -W / 2, cab, W, 3);
      ctx.fillStyle = 'rgba(15,23,42,0.7)';
      ctx.fillRect(-cab * 0.45, -W / 2 + 2, cab * 0.22, W - 4);
      break;
    }
    case 'bus': {
      ctx.fillStyle = veh.color;
      roundRect(ctx, -L, -W / 2, L, W, 4);
      ctx.fillStyle = 'rgba(15,23,42,0.55)';
      ctx.fillRect(-L + 4, -W / 2 + 1, L - 12, 3);
      ctx.fillRect(-L + 4, W / 2 - 4, L - 12, 3);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(-L * 0.8, -3, L * 0.6, 6);
      break;
    }
    default: {
      ctx.fillStyle = veh.color;
      roundRect(ctx, -L, -W / 2, L, W, 4);
      ctx.fillStyle = 'rgba(15,23,42,0.75)';
      ctx.fillRect(-L * 0.36, -W / 2 + 2, L * 0.12, W - 4); // windscreen
      ctx.fillRect(-L * 0.86, -W / 2 + 2.5, L * 0.08, W - 5); // rear window
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(-L * 0.74, -W / 2 + 2.5, L * 0.38, W - 5); // roof
    }
  }
}

function vehicleFront(veh: Vehicle): { x: number; y: number; angle: number } {
  const { lane } = veh;
  if (lane.axis === 'h') {
    return lane.dir === 1
      ? { x: veh.s - MARGIN, y: lane.pos, angle: 0 }
      : { x: SCENE_W + MARGIN - veh.s, y: lane.pos, angle: Math.PI };
  }
  return lane.dir === 1
    ? { x: lane.pos, y: veh.s - MARGIN, angle: Math.PI / 2 }
    : { x: lane.pos, y: SCENE_H + MARGIN - veh.s, angle: -Math.PI / 2 };
}

function drawSignals(ctx: Ctx, scene: Scene) {
  const cx = scene.crossX;
  const cy = scene.roadCenterY;
  const half = 2 * LANE_W;
  const color = (s: 'green' | 'amber' | 'red') => (s === 'green' ? '#22c55e' : s === 'amber' ? '#f59e0b' : '#ef4444');
  const main = color(signalFor('main', scene.t));
  const cross = color(signalFor('cross', scene.t));
  const heads: Array<[number, number, string]> = [
    [cx - LANE_W - 36, cy - half - 10, main],
    [cx + LANE_W + 36, cy + half + 10, main],
    [cx + LANE_W + 12, cy - half - 34, cross],
    [cx - LANE_W - 12, cy + half + 34, cross],
  ];
  heads.forEach(([x, y, c]) => {
    ctx.fillStyle = '#1f2937';
    roundRect(ctx, x - 6, y - 6, 12, 12, 3);
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
  });
}

/**
 * Moving parts: vehicles, traffic lights, and detection boxes.
 * labelSize is the label font size in scene units (kept readable at any view size).
 */
export function drawDynamic(ctx: Ctx, scene: Scene, labelSize: number) {
  if (scene.kind === 'intersection') drawSignals(ctx, scene);

  // Side-road vehicles first, so the main road is drawn on top.
  const ordered = [...scene.vehicles].sort((a, b) => (a.lane.axis === b.lane.axis ? 0 : a.lane.axis === 'v' ? -1 : 1));
  ordered.forEach((veh) => {
    const f = vehicleFront(veh);
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.angle);
    drawVehicleBody(ctx, veh);
    ctx.restore();
  });

  // Detection boxes and labels on top of everything.
  ctx.font = `600 ${labelSize}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const placed: Array<{ x: number; y: number; w: number; h: number }> = [];
  const overlaps = (a: { x: number; y: number; w: number; h: number }) =>
    placed.some((b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h);
  scene.vehicles.forEach((veh) => {
    if (veh.detectedAt === undefined || scene.t - veh.detectedAt > LABEL_SECONDS) return;
    const f = vehicleFront(veh);
    const x = veh.lane.dir === 1 ? f.x - veh.len : f.x;
    const box = { x: x - 4, y: f.y - veh.wid / 2 - 4, w: veh.len + 8, h: veh.wid + 8 };
    const over = (veh.measuredKmh ?? 0) > scene.limitKmh;
    const stroke = over ? '#dc2626' : '#ffffff';

    ctx.strokeStyle = stroke;
    ctx.lineWidth = Math.max(2, labelSize / 6);
    ctx.setLineDash([]);
    ctx.strokeRect(box.x, box.y, box.w, box.h);

    const text = `${veh.plate}  ${veh.measuredKmh} km/h`;
    const padX = labelSize * 0.45;
    const h = labelSize * 1.5;
    const w = ctx.measureText(text).width + padX * 2;
    let lx = veh.lane.dir === 1 ? box.x + box.w - w : box.x;
    lx = Math.max(2, Math.min(SCENE_W - w - 2, lx));
    // Above the box for the upper carriageway, below it for the lower one.
    let ly = veh.lane.dir === 1 ? box.y - h - 2 : box.y + box.h + 2;
    ly = Math.max(2, Math.min(SCENE_H - h - 2, ly));
    // Move a label that would cover another one further away from the road centre.
    const step = (veh.lane.dir === 1 ? -1 : 1) * (h + 2);
    for (let i = 0; i < 3 && overlaps({ x: lx, y: ly, w, h }); i += 1) {
      const next = ly + step;
      if (next < 2 || next > SCENE_H - h - 2) break;
      ly = next;
    }
    placed.push({ x: lx, y: ly, w, h });
    ctx.fillStyle = over ? '#dc2626' : '#ffffff';
    ctx.fillRect(lx, ly, w, h);
    ctx.fillStyle = over ? '#ffffff' : '#0f172a';
    ctx.fillText(text, lx + padX, ly + h / 2 + 0.5);
  });
}
