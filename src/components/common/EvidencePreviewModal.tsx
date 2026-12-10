import React, { useEffect } from 'react';
import { Crosshair, Gauge, Navigation, ShieldCheck, X } from 'lucide-react';
import { useArsas } from '../../context/ArsasContext';
import { formatDateTime, getColorHex } from '../../utils/formatters';

export const EvidencePreviewModal: React.FC = () => {
  const {
    evidenceDetectionId,
    setEvidenceDetectionId,
    vehicleDetections,
    cameras,
    cameraLocations,
    vehicles,
    simulatorSessions,
    jumpToEvent,
  } = useArsas();

  useEffect(() => {
    if (!evidenceDetectionId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setEvidenceDetectionId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [evidenceDetectionId, setEvidenceDetectionId]);

  if (!evidenceDetectionId) return null;

  const detection = vehicleDetections.find((d) => d.id === evidenceDetectionId);
  if (!detection) return null;

  const camera = cameras.find((c) => c.id === detection.cameraId);
  const location = cameraLocations.find((l) => l.id === camera?.locationId);
  const registeredVehicle = vehicles.find(
    (v) => v.simulatedIdentifier.toUpperCase() === detection.licensePlate.toUpperCase(),
  );
  const session = simulatorSessions.find((s) => s.id === detection.sessionId);
  const speedLimit = camera?.speedLimitKmh ?? 80;
  const speedDelta = detection.detectedSpeed - speedLimit;
  const isOverspeed = speedDelta > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm">
      <div className="w-full max-w-3xl overflow-hidden rounded-xl border border-slate-700 bg-slate-900 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm font-bold text-cyan-300">
                {detection.licensePlate}
              </span>
              {registeredVehicle && (
                <span className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                  <ShieldCheck className="h-3 w-3" />
                  Veh DB Match
                </span>
              )}
              {isOverspeed && (
                <span className="rounded border border-red-500/40 bg-red-500/20 px-2 py-0.5 text-[10px] font-semibold text-red-300">
                  +{speedDelta} km/h Overspeed
                </span>
              )}
            </div>
            <p className="mt-0.5 font-mono text-[11px] text-slate-400">
              Evidence Ref: {detection.evidenceReference}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setEvidenceDetectionId(null)}
            className="rounded-md border border-slate-700 bg-slate-800 p-1.5 text-slate-400 hover:text-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Simulated Evidence Still Capture */}
        <div className="p-5">
          <div className="relative overflow-hidden rounded-lg border border-slate-700/80 bg-slate-950 p-4">
            <div className="hud-scanlines pointer-events-none absolute inset-0" />
            <div className="relative grid grid-cols-1 gap-4 md:grid-cols-3">
              {/* Main Camera Still Visualization */}
              <div className="relative flex h-48 flex-col justify-between overflow-hidden rounded border border-slate-800 bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 p-3 md:col-span-2">
                <div className="flex items-center justify-between font-mono text-[10px] text-slate-400">
                  <span>{camera?.cameraName ?? detection.cameraId}</span>
                  <span className="text-cyan-300 tabular-nums">
                    {formatDateTime(detection.detectionTime)}
                  </span>
                </div>

                {/* Stylized Vehicle Silhouette & ROI Bounding Box */}
                <div className="relative mx-auto my-auto flex w-56 flex-col items-center justify-center rounded border-2 border-dashed border-cyan-400/80 bg-cyan-500/5 px-4 py-5">
                  <span className="absolute -top-2.5 left-2 rounded bg-slate-950 px-1.5 font-mono text-[9px] font-semibold text-cyan-300">
                    ANPR ROI {(detection.confidence * 100).toFixed(1)}%
                  </span>
                  <div className="flex items-center gap-2">
                    <span
                      className="h-4 w-4 rounded-full border border-slate-500"
                      style={{ backgroundColor: getColorHex(detection.color) }}
                    />
                    <span className="text-sm font-semibold text-slate-100">
                      {detection.brand} {detection.model}
                    </span>
                  </div>
                  <span className="mt-1 text-xs text-slate-400">
                    {detection.color} • {detection.vehicleType}
                  </span>
                </div>

                <div className="flex items-center justify-between font-mono text-[10px] text-slate-400">
                  <span>{location?.locationName}</span>
                  <span>{detection.travelDirection}</span>
                </div>
              </div>

              {/* Zoomed Plate Crop Card */}
              <div className="flex flex-col justify-between rounded border border-slate-800 bg-slate-900/90 p-3">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  OCR Plate Crop
                </div>
                <div className="my-3 flex flex-col items-center justify-center rounded-md border-2 border-slate-300 bg-slate-100 px-3 py-4 text-slate-950 shadow-inner">
                  <span className="text-[8px] font-bold tracking-widest text-blue-700 uppercase">
                    ARSAS ANPR OCR
                  </span>
                  <span className="mt-0.5 font-mono text-xl font-black tracking-widest">
                    {detection.licensePlate}
                  </span>
                </div>
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Confidence</span>
                    <span className="font-mono font-semibold text-emerald-300">
                      {(detection.confidence * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full bg-emerald-400"
                      style={{ width: `${Math.round(detection.confidence * 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Metadata Details */}
          <div className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
            <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-2.5">
              <div className="flex items-center gap-1 text-[10px] text-slate-500">
                <Gauge className="h-3 w-3" /> Speed / Limit
              </div>
              <div
                className={`mt-1 font-mono font-semibold ${
                  isOverspeed ? 'text-red-400' : 'text-emerald-300'
                }`}
              >
                {detection.detectedSpeed} / {speedLimit} km/h
              </div>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-2.5">
              <div className="flex items-center gap-1 text-[10px] text-slate-500">
                <Navigation className="h-3 w-3" /> Direction
              </div>
              <div className="mt-1 font-medium text-slate-200">{detection.travelDirection}</div>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-2.5">
              <div className="text-[10px] text-slate-500">Session</div>
              <div className="mt-1 truncate font-medium text-slate-200">
                {session?.sessionName ?? detection.sessionId}
              </div>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-2.5">
              <div className="text-[10px] text-slate-500">Registry Notes</div>
              <div className="mt-1 truncate font-medium text-amber-300">
                {registeredVehicle?.notes ?? 'Unregistered / Visitor'}
              </div>
            </div>
          </div>

          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                jumpToEvent(detection.cameraId, detection.detectionTime);
                setEvidenceDetectionId(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-md bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
            >
              <Crosshair className="h-3.5 w-3.5" />
              Focus Camera & Jump to Time
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
