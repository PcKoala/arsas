import React, { useMemo, useState } from 'react';
import { ScrollText, Search } from 'lucide-react';
import { useArsas } from '../../context/ArsasContext';
import { formatDateTime, getSeverityStyles } from '../../utils/formatters';

export const EventLogView: React.FC = () => {
  const {
    filteredEvents,
    cameras,
    cameraLocations,
    eventTypes,
    vehicleDetections,
    jumpToEvent,
    focusedCameraId,
  } = useArsas();

  const [query, setQuery] = useState('');
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);

  const visibleEvents = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return filteredEvents;
    return filteredEvents.filter((ev) => {
      const cam = cameras.find((c) => c.id === ev.cameraId);
      const et = eventTypes.find((t) => t.id === ev.eventTypeId);
      const det = vehicleDetections.find((d) => d.id === ev.detectionId);
      return (
        ev.description.toLowerCase().includes(q) ||
        (cam?.cameraName.toLowerCase().includes(q) ?? false) ||
        (et?.typeName.toLowerCase().includes(q) ?? false) ||
        (det?.licensePlate.toLowerCase().includes(q) ?? false)
      );
    });
  }, [filteredEvents, query, cameras, eventTypes, vehicleDetections]);

  const severityCounts = useMemo(() => {
    const counts = { critical: 0, high: 0, medium: 0, low: 0 };
    visibleEvents.forEach((ev) => {
      const sev = eventTypes.find((et) => et.id === ev.eventTypeId)?.severity ?? 'low';
      counts[sev] += 1;
    });
    return counts;
  }, [visibleEvents, eventTypes]);

  return (
    <div className="flex h-full flex-col">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-900/50 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <ScrollText className="h-4 w-4 text-amber-400" />
          <div>
            <h2 className="text-sm font-semibold text-slate-100">Traffic Events &amp; Audit Log</h2>
            <p className="text-[11px] text-slate-400">
              {visibleEvents.length} events • Click any row to focus camera &amp; jump Seek
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="hidden items-center gap-1.5 font-mono text-[10px] sm:flex">
            <span className="rounded border border-red-500/40 bg-red-500/15 px-2 py-0.5 text-red-300">
              CRIT {severityCounts.critical}
            </span>
            <span className="rounded border border-orange-500/40 bg-orange-500/15 px-2 py-0.5 text-orange-300">
              HIGH {severityCounts.high}
            </span>
            <span className="rounded border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-amber-300">
              MED {severityCounts.medium}
            </span>
            <span className="rounded border border-sky-500/40 bg-sky-500/15 px-2 py-0.5 text-sky-300">
              LOW {severityCounts.low}
            </span>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-slate-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter logs, plate, camera..."
              className="w-56 rounded-lg border border-slate-800 bg-slate-950 py-1.5 pr-3 pl-8 text-xs text-slate-200 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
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
                <th className="px-3.5 py-2.5">Timestamp</th>
                <th className="px-3.5 py-2.5">Severity</th>
                <th className="px-3.5 py-2.5">Event Type</th>
                <th className="px-3.5 py-2.5">Camera</th>
                <th className="px-3.5 py-2.5">Description</th>
                <th className="px-3.5 py-2.5">Telemetry</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {visibleEvents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-xs text-slate-500">
                    No traffic events match the current filters or search query.
                  </td>
                </tr>
              ) : (
                visibleEvents.map((ev) => {
                  const cam = cameras.find((c) => c.id === ev.cameraId);
                  const loc = cameraLocations.find((l) => l.id === cam?.locationId);
                  const et = eventTypes.find((t) => t.id === ev.eventTypeId);
                  const sev = getSeverityStyles(et?.severity ?? 'low');
                  const det = vehicleDetections.find((d) => d.id === ev.detectionId);
                  const isRowSelected =
                    selectedEventId === ev.id ||
                    (selectedEventId === null && ev.cameraId === focusedCameraId);

                  return (
                    <tr
                      key={ev.id}
                      onClick={() => {
                        setSelectedEventId(ev.id);
                        jumpToEvent(ev.cameraId, ev.eventTime);
                      }}
                      className={`cursor-pointer transition ${
                        isRowSelected
                          ? 'bg-cyan-500/10 hover:bg-cyan-500/15'
                          : 'hover:bg-slate-800/60'
                      }`}
                    >
                      <td className="px-3.5 py-2.5 font-mono text-[11px] whitespace-nowrap text-cyan-300 tabular-nums">
                        {formatDateTime(ev.eventTime)}
                      </td>
                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[10px] font-semibold uppercase ${sev.badgeClass}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${sev.dotClass}`} />
                          {sev.label}
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5 font-semibold whitespace-nowrap text-slate-200">
                        {et?.typeName ?? ev.eventTypeId}
                      </td>
                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        <div className="font-medium text-slate-200">
                          {cam?.cameraName ?? ev.cameraId}
                        </div>
                        <div className="text-[10px] text-slate-500">{loc?.locationName}</div>
                      </td>
                      <td className="max-w-md px-3.5 py-2.5 text-slate-300">{ev.description}</td>
                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        {det ? (
                          <span className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-slate-950 px-2 py-0.5 font-mono text-[10px] text-slate-200">
                            <span className="text-cyan-300">{det.licensePlate}</span>
                            <span className="text-slate-500">•</span>
                            <span>{det.detectedSpeed} km/h</span>
                          </span>
                        ) : (
                          <span className="font-mono text-[10px] text-slate-500">SYSTEM</span>
                        )}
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
