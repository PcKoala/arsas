import React, { useMemo, useState } from 'react';
import { Eye, Search } from 'lucide-react';
import { useArsas } from '../../context/ArsasContext';
import { EventSeverity } from '../../types/arsas';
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

  const visible = useMemo(() => {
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

  const counts = useMemo(() => {
    const c: Record<EventSeverity, number> = { critical: 0, high: 0, medium: 0, low: 0 };
    visible.forEach((ev) => {
      c[eventTypes.find((t) => t.id === ev.eventTypeId)?.severity ?? 'low'] += 1;
    });
    return c;
  }, [visible, eventTypes]);

  return (
    <div className="space-y-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchBox value={query} onChange={setQuery} placeholder="Search events, plates, cameras" />
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
          {SEVERITY_ORDER.map((sev) => (
            <Badge key={sev} className={getSeverityStyles(sev).badgeClass}>
              {getSeverityStyles(sev).label}: {counts[sev]}
            </Badge>
          ))}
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
