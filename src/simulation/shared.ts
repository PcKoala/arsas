/**
 * Shared pieces for the traffic simulation: scene size, location-to-scene mapping,
 * seeded random numbers, vehicle sizes and colours, and demo number plates.
 * Everything generated here is simulated.
 */
import type { LocationType } from '../types/arsas';

export const SCENE_W = 640;
export const SCENE_H = 360;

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
