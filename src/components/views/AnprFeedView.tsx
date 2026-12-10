import React, { useMemo, useState } from 'react';
import { Eye, ScanLine, Search, ShieldAlert } from 'lucide-react';
import { useArsas } from '../../context/ArsasContext';
import { formatDateTime, getColorHex } from '../../utils/formatters';

export const AnprFeedView: React.FC = () => {
  const {
    filteredDetections,
    cameras,
    vehicles,
    jumpToEvent,
    setEvidenceDetectionId,
  } = useArsas();

  const [query, setQuery] = useState('');
  const [overspeedOnly, setOverspeedOnly] = useState(false);

  const visibleDetections = useMemo(() => {
    const q = query.trim().toLowerCase();
    return filteredDetections.filter((det) => {
      const cam = cameras.find((c) => c.id === det.cameraId);
      const limit = cam?.speedLimitKmh ?? 80;
      if (overspeedOnly && det.detectedSpeed <= limit) return false;
      if (!q) return true;
      return (
        det.licensePlate.toLowerCase().includes(q) ||
        det.brand.toLowerCase().includes(q) ||
        det.model.toLowerCase().includes(q) ||
        det.vehicleType.toLowerCase().includes(q) ||
        (cam?.cameraName.toLowerCase().includes(q) ?? false)
      );
    });
  }, [filteredDetections, cameras, query, overspeedOnly]);

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-900/50 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <ScanLine className="h-4 w-4 text-cyan-400" />
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              ANPR Feed — Vehicle Detections
            </h2>
            <p className="text-[11px] text-slate-400">
              {visibleDetections.length} plate captures • Automatic Number Plate Recognition
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setOverspeedOnly((prev) => !prev)}
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
              overspeedOnly
                ? 'border-red-500/50 bg-red-500/20 text-red-300'
                : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200'
            }`}
          >
            Overspeed Only
          </button>

          <div className="relative">
            <Search className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-slate-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search plate, brand, cam..."
              className="w-52 rounded-lg border border-slate-800 bg-slate-950 py-1.5 pr-3 pl-8 text-xs text-slate-200 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto p-4">
        <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/70">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/80 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                <th className="px-3.5 py-2.5">License Plate</th>
                <th className="px-3.5 py-2.5">Vehicle</th>
                <th className="px-3.5 py-2.5">Speed vs Limit</th>
                <th className="px-3.5 py-2.5">Direction</th>
                <th className="px-3.5 py-2.5">Confidence</th>
                <th className="px-3.5 py-2.5">Camera &amp; Time</th>
                <th className="px-3.5 py-2.5 text-right">Evidence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {visibleDetections.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-xs text-slate-500">
                    No ANPR detections match your active filters.
                  </td>
                </tr>
              ) : (
                visibleDetections.map((det) => {
                  const cam = cameras.find((c) => c.id === det.cameraId);
                  const speedLimit = cam?.speedLimitKmh ?? 80;
                  const delta = det.detectedSpeed - speedLimit;
                  const isOverspeed = delta > 0;
                  const regVehicle = vehicles.find(
                    (v) => v.simulatedIdentifier.toUpperCase() === det.licensePlate.toUpperCase(),
                  );
                  const confPct = Math.round(det.confidence * 100);

                  return (
                    <tr
                      key={det.id}
                      onClick={() => jumpToEvent(det.cameraId, det.detectionTime)}
                      className="cursor-pointer transition hover:bg-slate-800/60"
                    >
                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="rounded border border-slate-600 bg-slate-950 px-2 py-0.5 font-mono text-xs font-bold tracking-wider text-cyan-300">
                            {det.licensePlate}
                          </span>
                          {regVehicle && (
                            <span
                              title={regVehicle.notes}
                              className="inline-flex items-center gap-1 rounded border border-amber-500/35 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300"
                            >
                              <ShieldAlert className="h-3 w-3" />
                              DB
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-3 w-3 shrink-0 rounded-full border border-slate-600"
                            style={{ backgroundColor: getColorHex(det.color) }}
                            title={det.color}
                          />
                          <div>
                            <div className="font-medium text-slate-100">
                              {det.brand} {det.model}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              {det.vehicleType} • {det.color}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-3.5 py-2.5 whitespace-nowrap font-mono">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`font-bold ${
                              isOverspeed ? 'text-red-400' : 'text-emerald-300'
                            }`}
                          >
                            {det.detectedSpeed} km/h
                          </span>
                          <span className="text-slate-500">/ {speedLimit}</span>
                          {isOverspeed && (
                            <span className="rounded bg-red-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-red-300">
                              +{delta}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        <span className="rounded border border-slate-700 bg-slate-950 px-2 py-0.5 text-[11px] text-slate-300">
                          {det.travelDirection}
                        </span>
                      </td>

                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-14 overflow-hidden rounded-full bg-slate-800">
                            <div
                              className={`h-full ${
                                confPct >= 95 ? 'bg-emerald-400' : 'bg-cyan-400'
                              }`}
                              style={{ width: `${confPct}%` }}
                            />
                          </div>
                          <span className="font-mono text-[11px] text-slate-300">
                            {(det.confidence * 100).toFixed(1)}%
                          </span>
                        </div>
                      </td>

                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        <div className="text-slate-200">{cam?.cameraName ?? det.cameraId}</div>
                        <div className="font-mono text-[10px] text-slate-400 tabular-nums">
                          {formatDateTime(det.detectionTime)}
                        </div>
                      </td>

                      <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEvidenceDetectionId(det.id);
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-semibold text-cyan-300 hover:bg-cyan-500/25"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Preview
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
