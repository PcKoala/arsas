import React, { useEffect, useRef } from 'react';
import { Camera, CameraLocation, TrafficEvent, VehicleDetection } from '../../types/arsas';
import { formatDateTime, getStatusStyles } from '../../utils/formatters';

interface SimulatedCameraFeedProps {
  camera: Camera;
  location?: CameraLocation;
  currentTimeMs: number;
  activeDetection?: VehicleDetection;
  activeEvent?: TrafficEvent;
  isFocused?: boolean;
  size: 'card' | 'focus' | 'fullscreen';
  isPlaying?: boolean;
}

function hashSeed(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) {
    h = (h * 31 + str.charCodeAt(i)) % 10000;
  }
  return h;
}

export const SimulatedCameraFeed: React.FC<SimulatedCameraFeedProps> = ({
  camera,
  location,
  currentTimeMs,
  activeDetection,
  activeEvent,
  size,
  isPlaying = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const statusInfo = getStatusStyles(camera.status);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = 640;
    const height = 360;
    const seed = hashSeed(camera.id);
    const tSec = currentTimeMs / 1000;

    // Clear frame
    ctx.fillStyle = '#060b16';
    ctx.fillRect(0, 0, width, height);

    if (camera.status === 'offline') {
      // Static signal-loss blocks
      for (let y = 0; y < height; y += 6) {
        const lum = ((y * 17 + seed + Math.floor(tSec * 3)) % 30) + 10;
        ctx.fillStyle = `rgb(${lum}, ${lum + 3}, ${lum + 8})`;
        ctx.fillRect(0, y, width, 4);
      }
      ctx.fillStyle = 'rgba(239, 68, 68, 0.12)';
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.5)';
      ctx.lineWidth = 2;
      ctx.strokeRect(20, 20, width - 40, height - 40);
      return;
    }

    if (camera.status === 'maintenance') {
      // Diagnostic grid & SMPTE-inspired calibration bars
      const bars = ['#0f172a', '#1e293b', '#334155', '#475569', '#92400e', '#78350f', '#0f172a'];
      const barW = width / bars.length;
      bars.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.45;
        ctx.fillRect(i * barW, 0, barW, height);
      });
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.25)';
      ctx.lineWidth = 1;
      for (let x = 0; x < width; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      return;
    }

    // ONLINE: Draw dark surveillance perspective roadway
    const horizonY = 92;
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    skyGrad.addColorStop(0, '#040812');
    skyGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, horizonY);

    // Distant city/gantry silhouettes
    ctx.fillStyle = '#131f36';
    for (let i = 0; i < 14; i += 1) {
      const bx = ((i * 53 + seed) % (width - 20));
      const bh = 12 + ((i * 19 + seed) % 30);
      ctx.fillRect(bx, horizonY - bh, 26, bh);
    }

    // Ground & Asphalt trapezoid
    ctx.fillStyle = '#090f1c';
    ctx.fillRect(0, horizonY, width, height - horizonY);

    const topLeftX = 215;
    const topRightX = 425;
    const botLeftX = 35;
    const botRightX = 605;

    const roadGrad = ctx.createLinearGradient(0, horizonY, 0, height);
    roadGrad.addColorStop(0, '#161e2e');
    roadGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = roadGrad;
    ctx.beginPath();
    ctx.moveTo(topLeftX, horizonY);
    ctx.lineTo(topRightX, horizonY);
    ctx.lineTo(botRightX, height);
    ctx.lineTo(botLeftX, height);
    ctx.closePath();
    ctx.fill();

    // Road edge solid lines
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(topLeftX + 6, horizonY);
    ctx.lineTo(botLeftX + 12, height);
    ctx.moveTo(topRightX - 6, horizonY);
    ctx.lineTo(botRightX - 12, height);
    ctx.stroke();

    // Center median line
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo((topLeftX + topRightX) / 2, horizonY);
    ctx.lineTo((botLeftX + botRightX) / 2, height);
    ctx.stroke();

    // Dashed lane dividers (animated via tSec)
    const dashCount = 8;
    const dashOffset = (tSec * 0.4) % 1;
    [0.25, 0.75].forEach((laneRatio) => {
      for (let d = 0; d < dashCount; d += 1) {
        const p1 = (d + dashOffset) / dashCount;
        const p2 = Math.min(1, p1 + 0.055);
        if (p1 > 1) continue;
        const y1 = horizonY + (height - horizonY) * (p1 * p1 * 0.75 + p1 * 0.25);
        const y2 = horizonY + (height - horizonY) * (p2 * p2 * 0.75 + p2 * 0.25);
        const xLeft1 = topLeftX + (botLeftX - topLeftX) * ((y1 - horizonY) / (height - horizonY));
        const xRight1 =
          topRightX + (botRightX - topRightX) * ((y1 - horizonY) / (height - horizonY));
        const xLeft2 = topLeftX + (botLeftX - topLeftX) * ((y2 - horizonY) / (height - horizonY));
        const xRight2 =
          topRightX + (botRightX - topRightX) * ((y2 - horizonY) / (height - horizonY));
        const lx1 = xLeft1 + (xRight1 - xLeft1) * laneRatio;
        const lx2 = xLeft2 + (xRight2 - xLeft2) * laneRatio;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(lx1, y1);
        ctx.lineTo(lx2, y2);
        ctx.stroke();
      }
    });

    // Helper to draw a vehicle at depth t in [0.12, 0.92]
    const drawVehicle = (
      laneRatio: number,
      depth: number,
      bodyColor: string,
      highlight?: { plate: string; speed: number; isAlert: boolean },
    ) => {
      const eased = depth * depth * 0.65 + depth * 0.35;
      const y = horizonY + (height - horizonY) * eased;
      const leftEdge = topLeftX + (botLeftX - topLeftX) * eased;
      const rightEdge = topRightX + (botRightX - topRightX) * eased;
      const cx = leftEdge + (rightEdge - leftEdge) * laneRatio;
      const vw = 22 + depth * 64;
      const vh = 14 + depth * 36;

      // Shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.fillRect(cx - vw / 2 - 2, y - 3, vw + 4, 6);

      // Chassis
      ctx.fillStyle = bodyColor;
      ctx.fillRect(cx - vw / 2, y - vh, vw, vh * 0.75);

      // Cabin
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(cx - vw * 0.34, y - vh * 1.25, vw * 0.68, vh * 0.42);

      // Headlights / Taillights
      const isOutbound = laneRatio < 0.5;
      ctx.fillStyle = isOutbound ? '#ef4444' : '#e0f2fe';
      const lightW = Math.max(3, vw * 0.16);
      const lightH = Math.max(2, vh * 0.16);
      ctx.fillRect(cx - vw * 0.42, y - vh * 0.55, lightW, lightH);
      ctx.fillRect(cx + vw * 0.42 - lightW, y - vh * 0.55, lightW, lightH);

      if (highlight) {
        const boxPad = 8;
        ctx.strokeStyle = highlight.isAlert ? '#ef4444' : '#22d3ee';
        ctx.lineWidth = 2;
        ctx.strokeRect(
          cx - vw / 2 - boxPad,
          y - vh * 1.3 - boxPad,
          vw + boxPad * 2,
          vh * 1.3 + boxPad * 1.4,
        );

        // Tag above bounding box
        const tag = `${highlight.plate} • ${highlight.speed} km/h`;
        ctx.font = 'bold 11px ui-monospace, SFMono-Regular, Menlo, monospace';
        const textW = ctx.measureText(tag).width + 12;
        const tagX = Math.max(8, Math.min(width - textW - 8, cx - textW / 2));
        const tagY = Math.max(46, y - vh * 1.3 - 28);
        ctx.fillStyle = highlight.isAlert
          ? 'rgba(127, 29, 29, 0.92)'
          : 'rgba(8, 51, 68, 0.92)';
        ctx.fillRect(tagX, tagY, textW, 20);
        ctx.strokeStyle = highlight.isAlert ? '#f87171' : '#22d3ee';
        ctx.lineWidth = 1;
        ctx.strokeRect(tagX, tagY, textW, 20);
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(tag, tagX + 6, tagY + 14);
      }
    };

    // Ambient traffic vehicles derived deterministically from currentTimeMs + camera seed
    const ambientColors = ['#475569', '#64748b', '#334155', '#1e40af', '#991b1b'];
    const lanes = [0.16, 0.36, 0.64, 0.84];
    for (let v = 0; v < 3; v += 1) {
      const laneIdx = (v + seed) % lanes.length;
      const laneRatio = lanes[laneIdx];
      const speedFactor = 0.014 + ((v * 3 + seed) % 5) * 0.004;
      const rawPhase = ((tSec * speedFactor + (v * 0.31 + (seed % 10) * 0.09)) % 1 + 1) % 1;
      const depth = laneRatio < 0.5 ? 0.15 + rawPhase * 0.72 : 0.87 - rawPhase * 0.72;
      drawVehicle(laneRatio, depth, ambientColors[(v + seed) % ambientColors.length]);
    }

    // Highlighted target detection when within 4 minutes of seek time
    if (activeDetection) {
      const detMs = new Date(activeDetection.detectionTime).getTime();
      const deltaMin = (currentTimeMs - detMs) / 60_000;
      if (Math.abs(deltaMin) <= 4) {
        const progress = Math.max(0.25, Math.min(0.84, 0.58 + deltaMin * 0.08));
        const isAlert = activeDetection.detectedSpeed > camera.speedLimitKmh;
        const targetLane = activeDetection.travelDirection.includes('North') ? 0.66 : 0.34;
        drawVehicle(targetLane, progress, '#0284c7', {
          plate: activeDetection.licensePlate,
          speed: activeDetection.detectedSpeed,
          isAlert,
        });
      }
    }

    // Subtle sensor crosshair in center
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(width / 2 - 14, height / 2);
    ctx.lineTo(width / 2 + 14, height / 2);
    ctx.moveTo(width / 2, height / 2 - 14);
    ctx.lineTo(width / 2, height / 2 + 14);
    ctx.stroke();
  }, [camera, currentTimeMs, activeDetection]);

  const heightClass =
    size === 'fullscreen'
      ? 'h-full min-h-[360px]'
      : size === 'focus'
        ? 'aspect-video'
        : 'aspect-video';

  return (
    <div
      className={`relative w-full overflow-hidden rounded-lg bg-slate-950 select-none ${heightClass}`}
    >
      <canvas
        ref={canvasRef}
        width={640}
        height={360}
        className="h-full w-full object-cover"
      />

      {/* Subtle scanline texture */}
      <div className="hud-scanlines pointer-events-none absolute inset-0" />

      {/* Center overlay for offline / maintenance */}
      {camera.status === 'offline' && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-slate-950/55 px-3 text-center">
          <span className="rounded border border-red-500/40 bg-red-950/80 px-2.5 py-1 font-mono text-[11px] font-semibold tracking-wider text-red-300">
            SIGNAL LOST — NO VIDEO FEED
          </span>
          <span className="mt-1 font-mono text-[10px] text-slate-400">
            Awaiting roadside unit heartbeat
          </span>
        </div>
      )}

      {camera.status === 'maintenance' && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-slate-950/50 px-3 text-center">
          <span className="rounded border border-amber-500/40 bg-amber-950/80 px-2.5 py-1 font-mono text-[11px] font-semibold tracking-wider text-amber-300">
            MAINTENANCE MODE — CALIBRATING
          </span>
          <span className="mt-1 font-mono text-[10px] text-amber-200/75">
            ANPR optical alignment in progress
          </span>
        </div>
      )}

      {/* Top-Left HUD: REC + Camera Name + Status */}
      <div className="pointer-events-none absolute top-2 left-2 flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1.5 rounded bg-slate-950/80 px-2 py-0.5 text-[11px] font-semibold text-slate-100 backdrop-blur-sm border border-slate-700/70">
          <span
            className={`h-2 w-2 rounded-full ${
              camera.status === 'online'
                ? isPlaying
                  ? 'bg-red-500 animate-pulse'
                  : 'bg-emerald-400'
                : statusInfo.dotClass
            }`}
          />
          {camera.cameraName}
        </span>
        <span
          className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide backdrop-blur-sm ${statusInfo.badgeClass}`}
        >
          {statusInfo.label}
        </span>
      </div>

      {/* Top-Right HUD: Timestamp + Speed Limit Sign */}
      <div className="pointer-events-none absolute top-2 right-2 flex items-center gap-2">
        <span className="rounded border border-slate-700/70 bg-slate-950/80 px-2 py-0.5 font-mono text-[10px] text-cyan-300 tabular-nums backdrop-blur-sm">
          {formatDateTime(currentTimeMs)}
        </span>
        <span
          title={`Speed Limit ${camera.speedLimitKmh} km/h`}
          className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-red-500 bg-slate-100 text-[10px] font-extrabold text-slate-950 shadow"
        >
          {camera.speedLimitKmh}
        </span>
      </div>

      {/* Bottom-Left HUD: Location & Active Detection Banner */}
      <div className="pointer-events-none absolute bottom-2 left-2 right-16 flex flex-col gap-1">
        {activeDetection && camera.status === 'online' && (
          <div className="inline-flex w-fit max-w-full items-center gap-2 rounded border border-cyan-500/35 bg-slate-950/85 px-2 py-0.5 font-mono text-[10px] text-slate-200 backdrop-blur-sm">
            <span className="font-bold text-cyan-300">{activeDetection.licensePlate}</span>
            <span className="text-slate-400">•</span>
            <span
              className={
                activeDetection.detectedSpeed > camera.speedLimitKmh
                  ? 'font-semibold text-red-400'
                  : 'text-emerald-300'
              }
            >
              {activeDetection.detectedSpeed} km/h
            </span>
            <span className="hidden sm:inline text-slate-400 truncate">
              {activeDetection.vehicleType}
            </span>
          </div>
        )}
        {activeEvent && size !== 'card' && (
          <div className="w-fit max-w-full truncate rounded border border-slate-700/60 bg-slate-950/80 px-2 py-0.5 text-[10px] text-slate-300 backdrop-blur-sm">
            {activeEvent.description}
          </div>
        )}
        {location && (
          <span className="w-fit max-w-full truncate rounded bg-slate-950/70 px-1.5 py-0.5 text-[10px] text-slate-400">
            {location.locationName}
          </span>
        )}
      </div>
    </div>
  );
};
