import React, { useEffect, useRef } from 'react';
import { LocationType } from '../../types/arsas';
import { SCENE_H, SCENE_W } from '../../simulation/trafficScene';
import { SignalState, SimView, createEngine } from '../../simulation/engine';

interface TrafficSimulationProps {
  /** Seeds the scene so each camera has its own traffic. */
  cameraId: string;
  speedLimitKmh: number;
  locationType?: LocationType;
  /** Cards animate at 30 fps to keep the grid light. */
  size: 'card' | 'focus' | 'fullscreen';
  /** Accessible description of the picture. */
  label: string;
  /** 'top' (overhead) or 'perspective' (pole-mounted camera). */
  view?: SimView;
  /** Called after each drawn frame with the simulated time and traffic light. */
  onFrame?: (t: number, signal?: SignalState) => void;
}

/** With reduced motion the picture is redrawn as a still every few seconds. */
const REDUCED_MOTION_STEP_MS = 4000;
/** Label text size in CSS pixels. */
const LABEL_CSS_PX = { card: 10, focus: 12, fullscreen: 13 } as const;

/**
 * Animated top-down traffic scene on a canvas. It only animates while it is on screen
 * and the browser tab is visible.
 */
export const TrafficSimulation: React.FC<TrafficSimulationProps> = ({
  cameraId,
  speedLimitKmh,
  locationType,
  size,
  label,
  view = 'top',
  onFrame,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onFrameRef = useRef(onFrame);
  onFrameRef.current = onFrame;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const scene = createEngine(view, cameraId, speedLimitKmh, locationType);
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const frameInterval = size === 'card' ? 1000 / 30 : 0;

    let background: HTMLCanvasElement | null = null;
    // Scene-to-canvas transform ("cover" fit, centred).
    let scale = 1;
    let offsetX = 0;
    let offsetY = 0;
    let cssScale = 1;

    const draw = () => {
      if (!background) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(background, 0, 0);
      ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
      const labelSize = Math.min(20, Math.max(7, LABEL_CSS_PX[size] / cssScale));
      scene.drawDynamic(ctx, labelSize);
      onFrameRef.current?.(scene.t, scene.signal);
    };

    const resize = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      cssScale = Math.max(w / SCENE_W, h / SCENE_H);
      scale = cssScale * dpr;
      offsetX = (canvas.width - SCENE_W * scale) / 2;
      offsetY = (canvas.height - SCENE_H * scale) / 2;

      // Scenery does not move, so it is drawn once per size.
      background = document.createElement('canvas');
      background.width = canvas.width;
      background.height = canvas.height;
      const bg = background.getContext('2d');
      if (bg) {
        bg.setTransform(scale, 0, 0, scale, offsetX, offsetY);
        scene.drawBackground(bg);
      }
      draw();
    };

    // Animation control
    let onScreen = false;
    let frame = 0;
    let last = 0;
    let stillTimer: number | undefined;

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (last === 0) {
        last = now;
        return;
      }
      const elapsed = now - last;
      if (elapsed < frameInterval) return;
      last = now;
      scene.step(Math.min(elapsed / 1000, 0.1));
      draw();
    };

    const update = () => {
      const active = onScreen && !document.hidden;
      const animate = active && !motionQuery.matches;
      const stills = active && motionQuery.matches;

      if (animate && !frame) {
        last = 0;
        frame = requestAnimationFrame(tick);
      } else if (!animate && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }

      if (stills && stillTimer === undefined) {
        stillTimer = window.setInterval(() => {
          scene.advance(REDUCED_MOTION_STEP_MS / 1000);
          draw();
        }, REDUCED_MOTION_STEP_MS);
      } else if (!stills && stillTimer !== undefined) {
        window.clearInterval(stillTimer);
        stillTimer = undefined;
      }
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    const visibilityObserver = new IntersectionObserver((entries) => {
      onScreen = entries.some((e) => e.isIntersecting);
      update();
    });
    visibilityObserver.observe(canvas);
    document.addEventListener('visibilitychange', update);
    motionQuery.addEventListener('change', update);
    resize();

    return () => {
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      document.removeEventListener('visibilitychange', update);
      motionQuery.removeEventListener('change', update);
      cancelAnimationFrame(frame);
      window.clearInterval(stillTimer);
    };
  }, [cameraId, speedLimitKmh, locationType, size, view]);

  return (
    <canvas ref={canvasRef} role="img" aria-label={label} className="block h-full w-full" data-testid="traffic-simulation" />
  );
};
