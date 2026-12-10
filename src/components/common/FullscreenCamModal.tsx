import React, { useEffect, useMemo } from 'react';
import { Download, MapPin, Pause, Play, X } from 'lucide-react';
import { useArsas } from '../../context/ArsasContext';
import { formatTimeHms, getSeverityStyles, getStatusStyles } from '../../utils/formatters';
import { SimulatedCameraFeed } from './SimulatedCameraFeed';

export const FullscreenCamModal: React.FC = () => {
  const {
    isFullscreenModalOpen,
    setFullscreenModalOpen,
    focusedCamera,
    cameraLocations,
    seekTimeMs,
    isPlaying,
    togglePlay,
    triggerSnapshot,
    vehicleDetections,
    trafficEvents,
    eventTypes,
    jumpToEvent,
  } = useArsas();

  useEffect(() => {
    if (!isFullscreenModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFullscreenModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreenModalOpen, setFullscreenModalOpen]);

  const camEvents = useMemo(() => {
    if (!focusedCamera) return [];
    return trafficEvents
      .filter((ev) => ev.cameraId === focusedCamera.id)
      .sort((a, b) => new Date(b.eventTime).getTime() - new Date(a.eventTime).getTime());
  }, [focusedCamera, trafficEvents]);

  const nearestDetection = useMemo(() => {
    if (!focusedCamera) return undefined;
    const list = vehicleDetections.filter((d) => d.cameraId === focusedCamera.id);
    return list.sort(
      (a, b) =>
        Math.abs(new Date(a.detectionTime).getTime() - seekTimeMs) -
        Math.abs(new Date(b.detectionTime).getTime() - seekTimeMs),
    )[0];
  }, [focusedCamera, vehicleDetections, seekTimeMs]);

  if (!isFullscreenModalOpen || !focusedCamera) return null;

  const location = cameraLocations.find((l) => l.id === focusedCamera.locationId);
  const statusInfo = getStatusStyles(focusedCamera.status);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-md">
      <div className="flex h-[88vh] w-full max-w-6xl flex-col overflow-hidden rounded-xl border border-slate-700/80 bg-slate-900 shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
          <div className="flex items-center gap-3">
            <span className={`h-2.5 w-2.5 rounded-full ${statusInfo.dotClass}`} />
            <div>
              <h2 className="text-sm font-semibold text-slate-100">
                {focusedCamera.cameraName} — Expanded Surveillance Monitor
              </h2>
              <p className="flex items-center gap-1.5 text-xs text-slate-400">
                <MapPin className="h-3.5 w-3.5 text-cyan-400" />
                {location?.locationName ?? 'Unassigned Location'}
                {location && (
                  <span className="font-mono text-[11px] text-slate-500">
                    ({location.latitude.toFixed(4)}, {location.longitude.toFixed(4)})
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={togglePlay}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-500/50 hover:text-cyan-300"
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {isPlaying ? 'Pause' : 'Play'}
            </button>
            <button
              type="button"
              onClick={() => triggerSnapshot(focusedCamera.id)}
              className="inline-flex items-center gap-1.5 rounded-md border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-medium text-cyan-300 hover:bg-cyan-500/25"
            >
              <Download className="h-3.5 w-3.5" />
              Save Snapshot
            </button>
            <button
              type="button"
              onClick={() => setFullscreenModalOpen(false)}
              className="rounded-md border border-slate-700 bg-slate-800 p-1.5 text-slate-400 hover:text-slate-100"
              aria-label="Close fullscreen modal"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-4">
          <div className="relative flex flex-col p-4 lg:col-span-3">
            <SimulatedCameraFeed
              camera={focusedCamera}
              location={location}
              currentTimeMs={seekTimeMs}
              activeDetection={nearestDetection}
              size="fullscreen"
              isPlaying={isPlaying}
            />
            <div className="mt-3 grid grid-cols-2 gap-3 rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-xs sm:grid-cols-4">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-500">Status</div>
                <div className="mt-0.5 font-semibold text-slate-200">{statusInfo.label}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-500">Speed Limit</div>
                <div className="mt-0.5 font-mono font-semibold text-cyan-300">
                  {focusedCamera.speedLimitKmh} km/h
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-500">Installed</div>
                <div className="mt-0.5 font-mono text-slate-200">
                  {focusedCamera.installationDate}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-500">
                  Seek Position
                </div>
                <div className="mt-0.5 font-mono text-emerald-300 tabular-nums">
                  {formatTimeHms(seekTimeMs)}
                </div>
              </div>
            </div>
          </div>

          {/* Camera Event Timeline Side List */}
          <div className="flex min-h-0 flex-col border-t border-slate-800 bg-slate-950/40 lg:border-t-0 lg:border-l">
            <div className="border-b border-slate-800 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Camera Events ({camEvents.length})
            </div>
            <div className="flex-1 space-y-2 overflow-y-auto p-3">
              {camEvents.length === 0 ? (
                <p className="text-xs text-slate-500">No events logged for this camera.</p>
              ) : (
                camEvents.map((ev) => {
                  const evType = eventTypes.find((et) => et.id === ev.eventTypeId);
                  const sev = getSeverityStyles(evType?.severity ?? 'low');
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => jumpToEvent(ev.cameraId, ev.eventTime)}
                      className="w-full rounded-lg border border-slate-800 bg-slate-900/80 p-2.5 text-left transition hover:border-cyan-500/40 hover:bg-slate-800/80"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${sev.badgeClass}`}
                        >
                          {evType?.typeName ?? 'Event'}
                        </span>
                        <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                          {formatTimeHms(ev.eventTime)}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">
                        {ev.description}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
