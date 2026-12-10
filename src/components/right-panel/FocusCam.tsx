import React, { useMemo } from 'react';
import { Download, Maximize2, MapPin } from 'lucide-react';
import { useArsas } from '../../context/ArsasContext';
import { getStatusStyles } from '../../utils/formatters';
import { SimulatedCameraFeed } from '../common/SimulatedCameraFeed';

export const FocusCam: React.FC = () => {
  const {
    focusedCamera,
    cameraLocations,
    seekTimeMs,
    isPlaying,
    vehicleDetections,
    trafficEvents,
    triggerSnapshot,
    setFullscreenModalOpen,
  } = useArsas();

  const nearestDetection = useMemo(() => {
    if (!focusedCamera) return undefined;
    const camDetections = vehicleDetections.filter((d) => d.cameraId === focusedCamera.id);
    if (camDetections.length === 0) return undefined;
    return camDetections.sort(
      (a, b) =>
        Math.abs(new Date(a.detectionTime).getTime() - seekTimeMs) -
        Math.abs(new Date(b.detectionTime).getTime() - seekTimeMs),
    )[0];
  }, [focusedCamera, vehicleDetections, seekTimeMs]);

  const nearestEvent = useMemo(() => {
    if (!focusedCamera) return undefined;
    const camEvents = trafficEvents.filter((e) => e.cameraId === focusedCamera.id);
    if (camEvents.length === 0) return undefined;
    const sorted = camEvents.sort(
      (a, b) =>
        Math.abs(new Date(a.eventTime).getTime() - seekTimeMs) -
        Math.abs(new Date(b.eventTime).getTime() - seekTimeMs),
    );
    const closest = sorted[0];
    if (Math.abs(new Date(closest.eventTime).getTime() - seekTimeMs) <= 240_000) {
      return closest;
    }
    return undefined;
  }, [focusedCamera, trafficEvents, seekTimeMs]);

  if (!focusedCamera) return null;

  const location = cameraLocations.find((l) => l.id === focusedCamera.locationId);
  const statusInfo = getStatusStyles(focusedCamera.status);

  return (
    <section className="shrink-0 border-b border-slate-800 p-3">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">Focus Cam</h3>
        <span className="rounded border border-cyan-500/35 bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-cyan-300">
          {focusedCamera.id}
        </span>
      </div>

      {/* Focused Video Preview with bottom-right Snapshot & Fullscreen buttons */}
      <div className="relative overflow-hidden rounded-lg border border-slate-700/80 shadow-lg">
        <SimulatedCameraFeed
          camera={focusedCamera}
          location={location}
          currentTimeMs={seekTimeMs}
          activeDetection={nearestDetection}
          activeEvent={nearestEvent}
          size="focus"
          isPlaying={isPlaying}
        />

        {/* Bottom-right corner action buttons */}
        <div className="absolute right-2 bottom-2 z-10 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => triggerSnapshot(focusedCamera.id)}
            title="Download / Save Snapshot"
            className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-600/80 bg-slate-950/85 text-slate-200 backdrop-blur-sm transition hover:border-cyan-400 hover:text-cyan-300"
          >
            <Download className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setFullscreenModalOpen(true)}
            title="Fullscreen View"
            className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-600/80 bg-slate-950/85 text-slate-200 backdrop-blur-sm transition hover:border-cyan-400 hover:text-cyan-300"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Camera Metadata */}
      <div className="mt-2.5 rounded-lg border border-slate-800 bg-slate-950/60 p-2.5 text-[11px]">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate font-semibold text-slate-100">
            {focusedCamera.cameraName}
          </span>
          <span
            className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-semibold ${statusInfo.badgeClass}`}
          >
            {statusInfo.label}
          </span>
        </div>
        <div className="mt-1.5 flex items-center justify-between gap-2 text-slate-400">
          <span className="flex min-w-0 items-center gap-1 truncate">
            <MapPin className="h-3 w-3 shrink-0 text-cyan-400" />
            <span className="truncate">{location?.locationName ?? 'Unassigned'}</span>
          </span>
          <span className="shrink-0 font-mono text-[10px] font-semibold text-amber-300">
            Limit {focusedCamera.speedLimitKmh} km/h
          </span>
        </div>
      </div>
    </section>
  );
};
