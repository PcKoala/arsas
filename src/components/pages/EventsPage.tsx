import React, { useCallback, useMemo, useState } from 'react';
import { Eye, RotateCcw, Search } from 'lucide-react';
import { useArsas } from '../../context/ArsasContext';
import { EventSeverity, TrafficEvent } from '../../types/arsas';
import { formatDateTime, getColorHex, getSeverityStyles } from '../../utils/formatters';
import { FiltersButton } from '../panels/FiltersPanel';
import {
  Badge,
  Button,
  EmptyState,
  PageHeader,
  Plate,
  SeverityBadge,
  Tabs,
  TableWrap,
  inputClass,
  tdClass,
  thClass,
} from '../ui';

const SearchBox: React.FC<{ value: string; onChange: (v: string) => void; placeholder: string }> = ({
  value,
  onChange,
  placeholder,
}) => (
  <div className="relative w-full sm:w-72">
    <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
    <input
      type="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      aria-label={placeholder}
      className={`${inputClass} pl-9`}
    />
  </div>
);

/* ------------------------------------------------------------------ */
/* Event log                                                           */
/* ------------------------------------------------------------------ */

const SEVERITY_ORDER: EventSeverity[] = ['critical', 'high', 'medium', 'low'];

/** One-click case filters, in this order. Only types present in the data are shown. */
const CASE_TYPES = ['Speeding', 'Red Light', 'Wrong Way', 'Watchlist Match'] as const;
type CaseFilter = 'all' | (typeof CASE_TYPES)[number];

/** Value of a datetime-local input ("2026-12-10T08:30") as a timestamp, or null when empty. */
const inputTime = (value: string) => (value ? new Date(value).getTime() : null);

const EventLogTab: React.FC = () => {
  const {
    filteredEvents,
    cameras,
    cameraLocations,
    eventTypes,
    vehicleDetections,
    openCameraDetails,
  } = useArsas();
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [caseFilter, setCaseFilter] = useState<CaseFilter>('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [cameraId, setCameraId] = useState('');
  const [severities, setSeverities] = useState<EventSeverity[]>([]);

  const typeById = useMemo(() => new Map(eventTypes.map((t) => [t.id, t])), [eventTypes]);

  /** Case types that appear anywhere in the event data. */
  const availableCases = useMemo(() => {
    const present = new Set(filteredEvents.map((ev) => typeById.get(ev.eventTypeId)?.typeName));
    return CASE_TYPES.filter((name) => present.has(name));
  }, [filteredEvents, typeById]);

  // A case the global filters have since hidden falls back to All.
  const activeCase: CaseFilter = caseFilter === 'all' || availableCases.includes(caseFilter) ? caseFilter : 'all';

  const cameraOptions = useMemo(() => {
    const ids = new Set(filteredEvents.map((ev) => ev.cameraId));
    return cameras.filter((c) => ids.has(c.id)).sort((a, b) => a.id.localeCompare(b.id));
  }, [filteredEvents, cameras]);

  const activeCamera = cameraOptions.some((c) => c.id === cameraId) ? cameraId : '';

  const fromMs = inputTime(from);
  const toMs = inputTime(to);
  const rangeInvalid = fromMs !== null && toMs !== null && fromMs > toMs;

  /** Each filter as a test, so counts can be worked out with all the others applied. */
  const tests = useMemo(() => {
    const q = query.trim().toLowerCase();
    return {
      search: (ev: TrafficEvent) => {
        if (!q) return true;
        const cam = cameras.find((c) => c.id === ev.cameraId);
        const det = vehicleDetections.find((d) => d.id === ev.detectionId);
        return (
          ev.description.toLowerCase().includes(q) ||
          (cam?.cameraName.toLowerCase().includes(q) ?? false) ||
          (typeById.get(ev.eventTypeId)?.typeName.toLowerCase().includes(q) ?? false) ||
          (det?.licensePlate.toLowerCase().includes(q) ?? false)
        );
      },
      time: (ev: TrafficEvent) => {
        const t = new Date(ev.eventTime).getTime();
        // To the end of the chosen minute, so "to 09:00" includes 09:00:45.
        return (fromMs === null || t >= fromMs) && (toMs === null || t < toMs + 60_000);
      },
      camera: (ev: TrafficEvent) => !activeCamera || ev.cameraId === activeCamera,
      severity: (ev: TrafficEvent) =>
        severities.length === 0 || severities.includes(typeById.get(ev.eventTypeId)?.severity ?? 'low'),
      case: (ev: TrafficEvent) => activeCase === 'all' || typeById.get(ev.eventTypeId)?.typeName === activeCase,
    };
  }, [query, cameras, vehicleDetections, typeById, fromMs, toMs, activeCamera, severities, activeCase]);

  const applyAllBut = useCallback(
    (skip: keyof typeof tests | null) =>
      filteredEvents.filter((ev) =>
        (Object.keys(tests) as Array<keyof typeof tests>).every((k) => k === skip || tests[k](ev)),
      ),
    [filteredEvents, tests],
  );

  const visible = useMemo(() => applyAllBut(null), [applyAllBut]);

  // Case counts use every filter except the case filter itself; same for priority counts.
  const caseCounts = useMemo(() => {
    const base = applyAllBut('case');
    const counts = new Map<CaseFilter, number>([['all', base.length]]);
    CASE_TYPES.forEach((name) =>
      counts.set(name, base.filter((ev) => typeById.get(ev.eventTypeId)?.typeName === name).length),
    );
    return counts;
  }, [applyAllBut, typeById]);

  const severityCounts = useMemo(() => {
    const c: Record<EventSeverity, number> = { critical: 0, high: 0, medium: 0, low: 0 };
    applyAllBut('severity').forEach((ev) => (c[typeById.get(ev.eventTypeId)?.severity ?? 'low'] += 1));
    return c;
  }, [applyAllBut, typeById]);

  const anyActive =
    query !== '' || activeCase !== 'all' || from !== '' || to !== '' || activeCamera !== '' || severities.length > 0;
  const resetFilters = () => {
    setQuery('');
    setCaseFilter('all');
    setFrom('');
    setTo('');
    setCameraId('');
    setSeverities([]);
  };
  const toggleSeverity = (sev: EventSeverity) =>
    setSeverities((prev) => (prev.includes(sev) ? prev.filter((x) => x !== sev) : [...prev, sev]));

  return (
    <div className="space-y-4 p-6">
      {/* Case filters */}
      <div role="group" aria-label="Case type" className="flex flex-wrap gap-2">
        {(['all', ...availableCases] as CaseFilter[]).map((c) => {
          const active = activeCase === c;
          return (
            <button
              key={c}
              type="button"
              aria-pressed={active}
              onClick={() => setCaseFilter(c)}
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-600 ${
                active
                  ? 'border-navy-700 bg-navy-700 text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50'
              }`}
            >
              {c === 'all' ? 'All' : c}
              <span
                className={`rounded-full px-1.5 text-xs tabular-nums ${
                  active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {caseCounts.get(c) ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search, time range, camera */}
      <div className="flex flex-wrap items-end gap-3">
        <SearchBox value={query} onChange={setQuery} placeholder="Search events, plates, cameras" />
        <label className="text-sm text-slate-700">
          <span className="mb-1 block font-medium">From</span>
          <input
            type="datetime-local"
            value={from}
            max={to || undefined}
            onChange={(e) => setFrom(e.target.value)}
            className={`${inputClass} w-auto`}
          />
        </label>
        <label className="text-sm text-slate-700">
          <span className="mb-1 block font-medium">To</span>
          <input
            type="datetime-local"
            value={to}
            min={from || undefined}
            onChange={(e) => setTo(e.target.value)}
            className={`${inputClass} w-auto`}
          />
        </label>
        <label className="text-sm text-slate-700">
          <span className="mb-1 block font-medium">Camera</span>
          <select value={activeCamera} onChange={(e) => setCameraId(e.target.value)} className={`${inputClass} w-auto`}>
            <option value="">All cameras</option>
            {cameraOptions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.cameraName}
              </option>
            ))}
          </select>
        </label>
      </div>
      {rangeInvalid && (
        <p className="text-sm text-red-700" role="alert">
          The start of the time range is after the end.
        </p>
      )}

      {/* Priority filters */}
      <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
        <span className="font-medium text-slate-700">Priority:</span>
        {SEVERITY_ORDER.map((sev) => {
          const st = getSeverityStyles(sev);
          const active = severities.includes(sev);
          return (
            <button
              key={sev}
              type="button"
              aria-pressed={active}
              onClick={() => toggleSeverity(sev)}
              title={active ? `Stop filtering by ${st.label}` : `Show only ${st.label}`}
              className={`rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-600 ${
                severities.length > 0 && !active ? 'opacity-50 hover:opacity-80' : ''
              }`}
            >
              <Badge className={`${st.badgeClass} cursor-pointer ${active ? 'ring-2 ring-navy-600 ring-offset-1' : ''}`}>
                {st.label}: {severityCounts[sev]}
              </Badge>
            </button>
          );
        })}
        <div className="ml-auto flex items-center gap-3">
          <span className="tabular-nums" aria-live="polite">
            {visible.length} of {filteredEvents.length} events
          </span>
          <Button size="sm" icon={<RotateCcw className="h-4 w-4" />} onClick={resetFilters} disabled={!anyActive}>
            Reset filters
          </Button>
        </div>
      </div>

      <TableWrap>
        <thead className="border-b border-slate-200 bg-slate-50">
          <tr>
            <th className={thClass}>Time</th>
            <th className={thClass}>Priority</th>
            <th className={thClass}>Event</th>
            <th className={thClass}>Camera</th>
            <th className={thClass}>Description</th>
            <th className={thClass}>Vehicle</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {visible.length === 0 ? (
            <tr>
              <td colSpan={6}>
                <EmptyState
                  title="No events found"
                  description="Try a different search or change the filters."
                  action={anyActive ? <Button size="sm" onClick={resetFilters}>Reset filters</Button> : undefined}
                />
              </td>
            </tr>
          ) : (
            visible.map((ev) => {
              const cam = cameras.find((c) => c.id === ev.cameraId);
              const loc = cameraLocations.find((l) => l.id === cam?.locationId);
              const et = eventTypes.find((t) => t.id === ev.eventTypeId);
              const det = vehicleDetections.find((d) => d.id === ev.detectionId);
              return (
                <tr
                  key={ev.id}
                  onClick={() => {
                    setSelectedId(ev.id);
                    openCameraDetails(ev.cameraId, ev.eventTime);
                  }}
                  className={`cursor-pointer hover:bg-slate-50 ${selectedId === ev.id ? 'bg-navy-50' : ''}`}
                >
                  <td className={`${tdClass} whitespace-nowrap tabular-nums`}>{formatDateTime(ev.eventTime)}</td>
                  <td className={tdClass}>
                    <SeverityBadge severity={et?.severity ?? 'low'} />
                  </td>
                  <td className={`${tdClass} whitespace-nowrap font-medium text-slate-900`}>
                    {et?.typeName ?? 'Unknown event type'}
                  </td>
                  <td className={tdClass}>
                    <div className="whitespace-nowrap">{cam?.cameraName ?? ev.cameraId}</div>
                    <div className="text-slate-500">{loc?.locationName}</div>
                  </td>
                  <td className={`${tdClass} min-w-[260px]`}>{ev.description}</td>
                  <td className={`${tdClass} whitespace-nowrap`}>
                    {det ? (
                      <div className="space-y-1">
                        <Plate plate={det.licensePlate} />
                        <div className="text-slate-600">{det.detectedSpeed} km/h</div>
                      </div>
                    ) : (
                      <span className="text-slate-500">—</span>
                    )}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </TableWrap>
      <p className="text-sm text-slate-500">Select a row to open the camera at the time of the event.</p>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Plate recognition                                                   */
/* ------------------------------------------------------------------ */

const PlateRecognitionTab: React.FC = () => {
  const { filteredDetections, cameras, vehicles, openCameraDetails, setEvidenceDetectionId } = useArsas();
  const [query, setQuery] = useState('');
  const [speedingOnly, setSpeedingOnly] = useState(false);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return filteredDetections.filter((det) => {
      const cam = cameras.find((c) => c.id === det.cameraId);
      if (speedingOnly && det.detectedSpeed <= (cam?.speedLimitKmh ?? 80)) return false;
      if (!q) return true;
      return (
        det.licensePlate.toLowerCase().includes(q) ||
        det.brand.toLowerCase().includes(q) ||
        det.model.toLowerCase().includes(q) ||
        det.vehicleType.toLowerCase().includes(q) ||
        (cam?.cameraName.toLowerCase().includes(q) ?? false)
      );
    });
  }, [filteredDetections, cameras, query, speedingOnly]);

  return (
    <div className="space-y-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchBox value={query} onChange={setQuery} placeholder="Search plate, make, camera" />
        <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={speedingOnly}
            onChange={(e) => setSpeedingOnly(e.target.checked)}
            className="h-4 w-4 accent-navy-700"
          />
          Show speeding only
        </label>
      </div>

      <TableWrap>
        <thead className="border-b border-slate-200 bg-slate-50">
          <tr>
            <th className={thClass}>Plate</th>
            <th className={thClass}>Vehicle</th>
            <th className={thClass}>Speed / limit</th>
            <th className={thClass}>Direction</th>
            <th className={thClass}>Read accuracy</th>
            <th className={thClass}>Camera and time</th>
            <th className={`${thClass} text-right`}>Photo</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {visible.length === 0 ? (
            <tr>
              <td colSpan={7}>
                <EmptyState
                  title="No plate readings found"
                  description="Try a different search or change the filters."
                />
              </td>
            </tr>
          ) : (
            visible.map((det) => {
              const cam = cameras.find((c) => c.id === det.cameraId);
              const limit = cam?.speedLimitKmh ?? 80;
              const over = det.detectedSpeed - limit;
              const registered = vehicles.find(
                (v) => v.simulatedIdentifier.toUpperCase() === det.licensePlate.toUpperCase(),
              );
              return (
                <tr
                  key={det.id}
                  onClick={() => openCameraDetails(det.cameraId, det.detectionTime)}
                  className="cursor-pointer hover:bg-slate-50"
                >
                  <td className={`${tdClass} whitespace-nowrap`}>
                    <Plate plate={det.licensePlate} />
                    {registered && (
                      <div className="mt-1 text-xs text-slate-600" title={registered.notes}>
                        In vehicle register
                      </div>
                    )}
                  </td>
                  <td className={`${tdClass} whitespace-nowrap`}>
                    <div className="flex items-center gap-2">
                      <span
                        className="h-3 w-3 shrink-0 rounded-full border border-slate-400"
                        style={{ backgroundColor: getColorHex(det.color) }}
                        aria-hidden
                      />
                      <span className="font-medium text-slate-900">
                        {det.brand} {det.model}
                      </span>
                    </div>
                    <div className="text-slate-600">
                      {det.vehicleType}, {det.color}
                    </div>
                  </td>
                  <td className={`${tdClass} whitespace-nowrap`}>
                    <span className={over > 0 ? 'font-semibold text-red-700' : 'text-slate-900'}>
                      {det.detectedSpeed} km/h
                    </span>
                    <span className="text-slate-500"> / {limit}</span>
                    {over > 0 && <div className="text-sm text-red-700">{over} km/h over</div>}
                  </td>
                  <td className={`${tdClass} whitespace-nowrap`}>{det.travelDirection}</td>
                  <td className={`${tdClass} whitespace-nowrap tabular-nums`}>
                    {(det.confidence * 100).toFixed(1)}%
                  </td>
                  <td className={`${tdClass} whitespace-nowrap`}>
                    <div>{cam?.cameraName ?? det.cameraId}</div>
                    <div className="text-slate-500 tabular-nums">{formatDateTime(det.detectionTime)}</div>
                  </td>
                  <td className={`${tdClass} text-right`}>
                    <Button
                      size="sm"
                      icon={<Eye className="h-4 w-4" />}
                      onClick={(e) => {
                        e.stopPropagation();
                        setEvidenceDetectionId(det.id);
                      }}
                    >
                      View
                    </Button>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </TableWrap>
      <p className="text-sm text-slate-500">
        Read accuracy is how confident the system is that it read the plate correctly.
      </p>
    </div>
  );
};

/* ------------------------------------------------------------------ */

export const EventsPage: React.FC = () => {
  const { eventsTab, setEventsTab, filteredEvents, filteredDetections } = useArsas();
  return (
    <div>
      <PageHeader
        title="Events"
        description="Everything the cameras have recorded. Filters apply to both tabs."
        actions={<FiltersButton />}
      />
      <Tabs
        tabs={[
          { id: 'log', label: 'Event Log', count: filteredEvents.length },
          { id: 'plates', label: 'Plate Recognition', count: filteredDetections.length },
        ]}
        active={eventsTab}
        onChange={setEventsTab}
      />
      {eventsTab === 'log' ? <EventLogTab /> : <PlateRecognitionTab />}
    </div>
  );
};
