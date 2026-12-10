import React, { useMemo, useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import { useArsas } from '../../context/ArsasContext';
import { getSeverityStyles, getStatusStyles } from '../../utils/formatters';

export const FiltersPanel: React.FC = () => {
  const {
    cameras,
    eventTypes,
    selectedCameraIds,
    selectedEventTypeIds,
    toggleCameraFilter,
    selectAllCameras,
    clearAllCameras,
    toggleEventTypeFilter,
    selectAllEventTypes,
    clearAllEventTypes,
    resetAllFilters,
  } = useArsas();

  const [camQuery, setCamQuery] = useState('');
  const [eventQuery, setEventQuery] = useState('');

  const filteredCamList = useMemo(() => {
    const q = camQuery.trim().toLowerCase();
    if (!q) return cameras;
    return cameras.filter((c) => c.cameraName.toLowerCase().includes(q));
  }, [cameras, camQuery]);

  const filteredEventList = useMemo(() => {
    const q = eventQuery.trim().toLowerCase();
    if (!q) return eventTypes;
    return eventTypes.filter((et) => et.typeName.toLowerCase().includes(q));
  }, [eventTypes, eventQuery]);

  const isModified =
    selectedCameraIds.length !== cameras.length ||
    selectedEventTypeIds.length !== eventTypes.length;

  return (
    <section className="flex min-h-0 flex-1 flex-col border-b border-slate-800 p-3">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">Filters</h3>
          <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
            {selectedCameraIds.length}/{cameras.length} • {selectedEventTypeIds.length}/
            {eventTypes.length}
          </span>
        </div>
        {isModified && (
          <button
            type="button"
            onClick={resetAllFilters}
            className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-800/80 px-1.5 py-0.5 text-[10px] font-medium text-cyan-300 hover:border-cyan-500/50"
          >
            <RotateCcw className="h-2.5 w-2.5" />
            Reset
          </button>
        )}
      </div>

      {/* 2 Side-by-Side Columns: Cams & Event Type */}
      <div className="grid min-h-0 flex-1 grid-cols-2 gap-2">
        {/* Left Sub-column: Cams */}
        <div className="flex min-h-0 flex-col rounded-lg border border-slate-800 bg-slate-950/60 p-2">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-300">Cams</span>
            <div className="flex gap-1 text-[10px]">
              <button
                type="button"
                onClick={selectAllCameras}
                className="text-cyan-400 hover:underline"
              >
                All
              </button>
              <span className="text-slate-600">/</span>
              <button
                type="button"
                onClick={clearAllCameras}
                className="text-slate-400 hover:text-slate-200 hover:underline"
              >
                None
              </button>
            </div>
          </div>

          <div className="relative mb-1.5">
            <Search className="pointer-events-none absolute top-1.5 left-2 h-3 w-3 text-slate-500" />
            <input
              type="text"
              value={camQuery}
              onChange={(e) => setCamQuery(e.target.value)}
              placeholder="Search cams..."
              className="w-full rounded border border-slate-800 bg-slate-900 py-1 pr-2 pl-6 text-[11px] text-slate-200 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div className="flex-1 space-y-1 overflow-y-auto pr-0.5">
            {filteredCamList.map((cam) => {
              const checked = selectedCameraIds.includes(cam.id);
              const status = getStatusStyles(cam.status);
              return (
                <label
                  key={cam.id}
                  className="flex cursor-pointer items-center gap-1.5 rounded px-1 py-1 text-[11px] hover:bg-slate-800/60"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleCameraFilter(cam.id)}
                    className="h-3 w-3 shrink-0 rounded border-slate-600 bg-slate-900 accent-cyan-400"
                  />
                  <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${status.dotClass}`} />
                  <span className="truncate text-slate-200" title={cam.cameraName}>
                    {cam.cameraName}
                  </span>
                </label>
              );
            })}
            {filteredCamList.length === 0 && (
              <p className="py-2 text-center text-[10px] text-slate-500">No match</p>
            )}
          </div>
        </div>

        {/* Right Sub-column: Event Type */}
        <div className="flex min-h-0 flex-col rounded-lg border border-slate-800 bg-slate-950/60 p-2">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-300">Event Type</span>
            <div className="flex gap-1 text-[10px]">
              <button
                type="button"
                onClick={selectAllEventTypes}
                className="text-cyan-400 hover:underline"
              >
                All
              </button>
              <span className="text-slate-600">/</span>
              <button
                type="button"
                onClick={clearAllEventTypes}
                className="text-slate-400 hover:text-slate-200 hover:underline"
              >
                None
              </button>
            </div>
          </div>

          <div className="relative mb-1.5">
            <Search className="pointer-events-none absolute top-1.5 left-2 h-3 w-3 text-slate-500" />
            <input
              type="text"
              value={eventQuery}
              onChange={(e) => setEventQuery(e.target.value)}
              placeholder="Search events..."
              className="w-full rounded border border-slate-800 bg-slate-900 py-1 pr-2 pl-6 text-[11px] text-slate-200 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div className="flex-1 space-y-1 overflow-y-auto pr-0.5">
            {filteredEventList.map((et) => {
              const checked = selectedEventTypeIds.includes(et.id);
              const sev = getSeverityStyles(et.severity);
              return (
                <label
                  key={et.id}
                  className="flex cursor-pointer items-center gap-1.5 rounded px-1 py-1 text-[11px] hover:bg-slate-800/60"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleEventTypeFilter(et.id)}
                    className="h-3 w-3 shrink-0 rounded border-slate-600 bg-slate-900 accent-cyan-400"
                  />
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${sev.dotClass}`}
                    title={`Severity: ${sev.label}`}
                  />
                  <span className="truncate text-slate-200" title={et.typeName}>
                    {et.typeName}
                  </span>
                </label>
              );
            })}
            {filteredEventList.length === 0 && (
              <p className="py-2 text-center text-[10px] text-slate-500">No match</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
