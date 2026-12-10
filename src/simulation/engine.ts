import type { LocationType } from '../types/arsas';
import { PerspectiveScene } from './perspectiveScene';
import { sceneKindFor } from './shared';

export type SignalState = 'green' | 'amber' | 'red';

/** What the canvas component needs from a traffic scene. */
export interface SimEngine {
  /** Seconds of simulated time since the scene started. */
  readonly t: number;
  /** Traffic light for the monitored approach, if the scene has one. */
  readonly signal?: SignalState;
  step(dt: number): void;
  advance(seconds: number): void;
  /** Static scenery, in 640 x 360 scene units. */
  drawBackground(ctx: CanvasRenderingContext2D): void;
  /** Moving parts. labelSize is the label font size in scene units. */
  drawDynamic(ctx: CanvasRenderingContext2D, labelSize: number): void;
}

/** Pole-camera (ETLE-style) scene for a camera; the layout follows the location type. */
export function createEngine(cameraId: string, speedLimitKmh: number, locationType?: LocationType): SimEngine {
  return new PerspectiveScene(cameraId, speedLimitKmh, sceneKindFor(locationType));
}
