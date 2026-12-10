import React, { useEffect, useRef } from 'react';
import { Camera, CameraLocation, TrafficEvent, VehicleDetection } from '../../types/arsas';
import { formatTimeHms } from '../../utils/formatters';

interface SimulatedCameraFeedProps {
  camera: Camera;
  location?: CameraLocation;
  currentTimeMs: number;
  activeDetection?: VehicleDetection;
  activeEvent?: TrafficEvent;
  size: 'card' | 'focus' | 'fullscreen';
  /** Kept for API compatibility; the picture is driven by currentTimeMs. */
  isPlaying?: boolean;
}

function hashSeed(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) {
    h = (h * 31 + str.charCodeAt(i)) % 10000;
  }
  return h;
}

const W = 640;
const H = 360;

/**
 * A simple drawn road scene that stands in for a real camera picture. It is deliberately
 * plain (daylight greys) and always labelled "Simulated view".
 */
export const SimulatedCameraFeed: React.FC<SimulatedCameraFeedProps> = ({
  camera,
  location,
  currentTimeMs,
  activeDetection,
  activeEvent,
  size,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isOnline = camera.status === 'online';

  // Only highlight the detection when playback is within 4 minutes of it.
  const visibleDetection =
    activeDetection &&
    Math.abs(currentTimeMs - new Date(activeDetection.detectionTime).getTime()) <= 240_000
      ? activeDetection
      : undefined;

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;

    if (!isOnline) {
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, 0, W, H);
      return;
    }

    const seed = hashSeed(camera.id);
    const tSec = currentTimeMs / 1000;
    const horizonY = 110;

    // Sky and buildings
    const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
    sky.addColorStop(0, '#cbd5e1');
    sky.addColorStop(1, '#e2e8f0');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, horizonY);
    ctx.fillStyle = '#94a3b8';
    for (let i = 0; i < 12; i += 1) {
      const bx = (i * 57 + seed) % (W - 30);
      const bh = 18 + ((i * 23 + seed) % 50);
      ctx.fillRect(bx, horizonY - bh, 34, bh);
    }

    // Verge and road
    ctx.fillStyle = '#a8b5a2';
    ctx.fillRect(0, horizonY, W, H - horizonY);

    const tl = 230;
    const tr = 410;
    const bl = 20;
    const br = 620;
    ctx.fillStyle = '#4b5563';
    ctx.beginPath();
    ctx.moveTo(tl, horizonY);
    ctx.lineTo(tr, horizonY);
    ctx.lineTo(br, H);
    ctx.lineTo(bl, H);
    ctx.closePath();
    ctx.fill();

    const edgeAt = (y: number) => {
      const r = (y - horizonY) / (H - horizonY);
      return { left: tl + (bl - tl) * r, right: tr + (br - tr) * r };
    };

    // Road edge lines and centre line
    ctx.strokeStyle = '#f1f5f9';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(tl + 6, horizonY);
    ctx.lineTo(bl + 14, H);
    ctx.moveTo(tr - 6, horizonY);
    ctx.lineTo(br - 14, H);
    ctx.moveTo((tl + tr) / 2, horizonY);
    ctx.lineTo((bl + br) / 2, H);
    ctx.stroke();

    // Dashed lane lines, moving with playback time
    const dashCount = 8;
    const dashOffset = (tSec * 0.4) % 1;
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    [0.25, 0.75].forEach((lane) => {
      for (let d = 0; d < dashCount; d += 1) {
        const p1 = (d + dashOffset) / dashCount;
        const p2 = Math.min(1, p1 + 0.055);
        const y1 = horizonY + (H - horizonY) * (p1 * p1 * 0.75 + p1 * 0.25);
        const y2 = horizonY + (H - horizonY) * (p2 * p2 * 0.75 + p2 * 0.25);
        const e1 = edgeAt(y1);
        const e2 = edgeAt(y2);
        ctx.beginPath();
        ctx.moveTo(e1.left + (e1.right - e1.left) * lane, y1);
        ctx.lineTo(e2.left + (e2.right - e2.left) * lane, y2);
        ctx.stroke();
      }
    });

    const drawVehicle = (
      lane: number,
      depth: number,
      body: string,
      highlight?: { label: string; isAlert: boolean },
    ) => {
      const eased = depth * depth * 0.65 + depth * 0.35;
      const y = horizonY + (H - horizonY) * eased;
      const e = edgeAt(y);
      const cx = e.left + (e.right - e.left) * lane;
      const vw = 22 + depth * 64;
      const vh = 14 + depth * 36;

      ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.fillRect(cx - vw / 2 - 2, y - 3, vw + 4, 6);
      ctx.fillStyle = body;
      ctx.fillRect(cx - vw / 2, y - vh, vw, vh * 0.75);
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(cx - vw * 0.34, y - vh * 1.25, vw * 0.68, vh * 0.42);

      if (highlight) {
        const pad = 8;
        const boxColor = highlight.isAlert ? '#dc2626' : '#1e3a5f';
        ctx.strokeStyle = boxColor;
        ctx.lineWidth = 3;
        ctx.strokeRect(cx - vw / 2 - pad, y - vh * 1.3 - pad, vw + pad * 2, vh * 1.3 + pad * 1.4);

        ctx.font = '600 14px ui-sans-serif, system-ui, sans-serif';
        const textW = ctx.measureText(highlight.label).width + 16;
        const tagX = Math.max(8, Math.min(W - textW - 8, cx - textW / 2));
        const tagY = Math.max(8, y - vh * 1.3 - 36);
        ctx.fillStyle = boxColor;
        ctx.fillRect(tagX, tagY, textW, 24);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(highlight.label, tagX + 8, tagY + 17);
      }
    };

    // Background traffic, deterministic for each camera and time
    const greys = ['#9ca3af', '#d1d5db', '#6b7280', '#e5e7eb', '#374151'];
    const lanes = [0.16, 0.36, 0.64, 0.84];
    for (let v = 0; v < 3; v += 1) {
      const lane = lanes[(v + seed) % lanes.length];
      const speedFactor = 0.014 + ((v * 3 + seed) % 5) * 0.004;
      const phase = (((tSec * speedFactor + (v * 0.31 + (seed % 10) * 0.09)) % 1) + 1) % 1;
      const depth = lane < 0.5 ? 0.15 + phase * 0.72 : 0.87 - phase * 0.72;
      drawVehicle(lane, depth, greys[(v + seed) % greys.length]);
    }

    if (visibleDetection) {
      const deltaMin = (currentTimeMs - new Date(visibleDetection.detectionTime).getTime()) / 60_000;
      const depth = Math.max(0.25, Math.min(0.84, 0.58 + deltaMin * 0.08));
      const isAlert = visibleDetection.detectedSpeed > camera.speedLimitKmh;
      const lane = visibleDetection.travelDirection.includes('North') ? 0.66 : 0.34;
      drawVehicle(lane, depth, '#1e3a5f', {
        label: `${visibleDetection.detectedSpeed} km/h`,
        isAlert,
      });
    }
  }, [camera, isOnline, currentTimeMs, visibleDetection]);

  const isLarge = size !== 'card';

  return (
    <div
      className={`relative w-full overflow-hidden rounded-md bg-slate-700 select-none ${
        size === 'fullscreen' ? 'aspect-video max-h-[60vh]' : 'aspect-video'
      }`}
    >
      <canvas ref={canvasRef} width={W} height={H} className="h-full w-full object-cover" />

      {!isOnline && (
        <div className="absolute inset-0 flex flex-col items-center justify-center px-3 text-center text-white">
          <span className="text-base font-semibold">
            {camera.status === 'offline' ? 'No video signal' : 'Camera under maintenance'}
          </span>
          <span className="mt-1 text-sm text-slate-200">
            {camera.status === 'offline'
              ? 'The camera is offline.'
              : 'Video will return when the work is finished.'}
          </span>
        </div>
      )}

      {/* Top row: time and speed limit */}
      <div className="pointer-events-none absolute top-2 right-2 left-2 flex items-start justify-between gap-2">
        <span className="rounded bg-white/90 px-2 py-0.5 text-xs font-medium text-slate-800 tabular-nums">
          {formatTimeHms(currentTimeMs)}
        </span>
        <span className="rounded bg-white/90 px-2 py-0.5 text-xs font-medium text-slate-800">
          Limit {camera.speedLimitKmh} km/h
        </span>
      </div>

      {/* Bottom row: current vehicle, event and simulated label */}
      <div className="pointer-events-none absolute right-2 bottom-2 left-2 flex flex-col items-start gap-1">
        {visibleDetection && isOnline && (
          <span className="inline-flex max-w-full items-center gap-2 rounded bg-white/95 px-2 py-1 text-xs text-slate-800">
            <span className="font-mono font-semibold">{visibleDetection.licensePlate}</span>
            <span
              className={
                visibleDetection.detectedSpeed > camera.speedLimitKmh
                  ? 'font-semibold text-red-700'
                  : 'text-slate-700'
              }
            >
              {visibleDetection.detectedSpeed} km/h
            </span>
            {isLarge && <span className="truncate text-slate-600">{visibleDetection.vehicleType}</span>}
          </span>
        )}
        {activeEvent && isLarge && (
          <span className="max-w-full truncate rounded bg-white/95 px-2 py-1 text-xs text-slate-800">
            {activeEvent.description}
          </span>
        )}
        <div className="flex w-full items-end justify-between gap-2">
          {isLarge && location ? (
            <span className="max-w-[70%] truncate rounded bg-slate-900/60 px-2 py-0.5 text-xs text-white">
              {location.locationName}
            </span>
          ) : (
            <span />
          )}
          <span className="rounded bg-slate-900/60 px-2 py-0.5 text-xs text-white">Simulated view</span>
        </div>
      </div>
    </div>
  );
};
