import type { LocationType } from '../types/arsas';
import {
  advanceScene,
  createScene,
  drawBackground,
  drawDynamic,
  sceneKindFor,
  stepScene,
} from './trafficScene';
import { PerspectiveScene } from './perspectiveScene';

export type SignalState = 'green' | 'amber' | 'red';

/** What the canvas component needs from a traffic scene, whatever its view. */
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

export type SimView = 'top' | 'perspective';

export function createEngine(
  view: SimView,
  cameraId: string,
  speedLimitKmh: number,
  locationType?: LocationType,
): SimEngine {
  if (view === 'perspective') return new PerspectiveScene(cameraId, speedLimitKmh);
  const scene = createScene(sceneKindFor(locationType), cameraId, speedLimitKmh);
  return {
    get t() {
      return scene.t;
    },
    step: (dt) => stepScene(scene, dt),
    advance: (seconds) => advanceScene(scene, seconds),
    drawBackground: (ctx) => drawBackground(ctx, scene),
    drawDynamic: (ctx, labelSize) => drawDynamic(ctx, scene, labelSize),
  };
}
