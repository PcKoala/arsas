import React, { useMemo } from 'react';
import { AlertTriangle, ChevronRight, Gauge, Video, VideoOff } from 'lucide-react';
import { useArsas } from '../../context/ArsasContext';
import { TIMELINE_START } from '../../config/app';
import { EVENT_TYPE_NAMES } from '../../types/arsas';
import { formatDate, formatTimeHms, getSeverityStyles, isSameDay } from '../../utils/formatters';
import { Button, Card, PageHeader, Plate, SeverityBadge, StatusBadge } from '../ui';
import { cameraStatusToUi, maintenanceStatusToUi, typeNameLabel } from '../../data/mappings';

/** Event types counted as traffic violations, by event_types.type_name. */
const VIOLATION_TYPE_NAMES: string[] = [EVENT_TYPE_NAMES.speeding, EVENT_TYPE_NAMES.wrongWay];

const StatCard: React.FC<{
  label: string;
  value: number | string;
  detail: string;
  icon: React.ReactNode;
  tone?: 'neutral' | 'good' | 'warning' | 'bad';
}> = ({ label, value, detail, icon, tone = 'neutral' }) => {
  const toneClass = {
    neutral: 'text-slate-900',
    good: 'text-green-700',
    warning: 'text-amber-700',
    bad: 'text-red-700',
  }[tone];
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-600">{label}</p>
          <p className={`mt-2 text-3xl font-semibold ${toneClass}`}>{value}</p>
        </div>
        <div className="rounded-md bg-slate-100 p-2 text-slate-600">{icon}</div>
      </div>
      <p className="mt-2 text-sm text-slate-600">{detail}</p>
    </Card>
  );
};

export const OverviewPage: React.FC = () => {
  const {
    cameras,
    cameraLocations,
    trafficEvents,
    vehicleDetections,
    cameraMaintenance,
    currentUser,
    openCameraDetails,
    setActiveView,
    setEventsTab,
    openSettings,
    getEventType,
    getEventSeverity,
    getPlate,
  } = useArsas();

  // The simulated data covers one day; "today" means that day.
  const today = TIMELINE_START;

  const online = cameras.filter((c) => cameraStatusToUi(c.cameraStatus) === 'online');
  const offline = cameras.filter((c) => cameraStatusToUi(c.cameraStatus) === 'offline');
  const maintenance = cameras.filter((c) => cameraStatusToUi(c.cameraStatus) === 'maintenance');
  const faulty = [...offline, ...maintenance];

  const todaysEvents = useMemo(
    () => trafficEvents.filter((ev) => isSameDay(ev.eventTime, today)),
    [trafficEvents, today],
  );

  const typeNameOf = (ev: (typeof trafficEvents)[number]) => getEventType(ev)?.typeName ?? ev.eventType;
  const violations = todaysEvents.filter((ev) => VIOLATION_TYPE_NAMES.includes(typeNameOf(ev)));
  const speedingCount = violations.filter((ev) => typeNameOf(ev) === EVENT_TYPE_NAMES.speeding).length;
  const wrongWayCount = violations.length - speedingCount;

  const needsAction = useMemo(
    () =>
      todaysEvents
        .filter((ev) => getSeverityStyles(getEventSeverity(ev)).needsAction)
        .sort((a, b) => new Date(b.eventTime).getTime() - new Date(a.eventTime).getTime()),
    [todaysEvents, getEventSeverity],
  );
  const criticalCount = needsAction.filter((ev) => getEventSeverity(ev) === 'critical').length;

  const canMaintain = currentUser.role === 'Admin' || currentUser.role === 'Operator';

  return (
    <div>
      <PageHeader
        title="Overview"
        description={`Summary for today, ${formatDate(today)}.`}
      />

      <div className="space-y-6 p-6">
        {/* Summary cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Cameras online"
            value={`${online.length} of ${cameras.length}`}
            detail={online.length === cameras.length ? 'All cameras are working.' : 'Working normally.'}
            icon={<Video className="h-5 w-5" />}
            tone="good"
          />
          <StatCard
            label="Cameras with problems"
            value={faulty.length}
            detail={`${offline.length} offline, ${maintenance.length} under maintenance`}
            icon={<VideoOff className="h-5 w-5" />}
            tone={offline.length > 0 ? 'bad' : faulty.length > 0 ? 'warning' : 'good'}
          />
          <StatCard
            label="Violations today"
            value={violations.length}
            detail={`${speedingCount} speeding, ${wrongWayCount} wrong way`}
            icon={<Gauge className="h-5 w-5" />}
            tone={violations.length > 0 ? 'warning' : 'good'}
          />
          <StatCard
            label="Events that need action"
            value={needsAction.length}
            detail={`${criticalCount} critical, ${needsAction.length - criticalCount} high`}
            icon={<AlertTriangle className="h-5 w-5" />}
            tone={criticalCount > 0 ? 'bad' : needsAction.length > 0 ? 'warning' : 'good'}
          />
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          {/* Events that need action */}
          <Card className="xl:col-span-2">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Events that need action</h2>
                <p className="text-sm text-slate-600">High and critical events today, newest first.</p>
              </div>
              <Button
                size="sm"
                onClick={() => {
                  setEventsTab('log');
                  setActiveView('events');
                }}
              >
                View all events
              </Button>
            </div>
            {needsAction.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-slate-600">
                No events need action today.
              </p>
            ) : (
              <ul className="divide-y divide-slate-200">
                {needsAction.map((ev) => {
                  const et = getEventType(ev);
                  const cam = cameras.find((c) => c.cameraId === ev.cameraId);
                  const det = vehicleDetections.find((d) => d.detectionId === ev.detectionId);
                  return (
                    <li key={ev.eventId}>
                      <button
                        type="button"
                        onClick={() => openCameraDetails(ev.cameraId, ev.eventTime)}
                        className="flex w-full items-start gap-4 px-5 py-3.5 text-left hover:bg-slate-50"
                      >
                        <span className="w-16 shrink-0 pt-0.5 text-sm text-slate-600 tabular-nums">
                          {formatTimeHms(ev.eventTime).slice(0, 5)}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-slate-900">
                              {(et ? typeNameLabel(et.typeName) : 'Event')}
                            </span>
                            <SeverityBadge severity={getEventSeverity(ev)} />
                            {det && <Plate plate={getPlate(det)} />}
                          </span>
                          <span className="mt-1 block text-sm text-slate-700">{ev.description}</span>
                          <span className="mt-0.5 block text-sm text-slate-500">
                            {cam?.cameraName ?? 'Unknown camera'}
                          </span>
                        </span>
                        <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-slate-400" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          {/* Cameras with problems */}
          <Card>
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Cameras with problems</h2>
                <p className="text-sm text-slate-600">Offline or under maintenance.</p>
              </div>
              {canMaintain && (
                <Button size="sm" onClick={() => openSettings('maintenance')}>
                  Maintenance
                </Button>
              )}
            </div>
            {faulty.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-slate-600">All cameras are online.</p>
            ) : (
              <ul className="divide-y divide-slate-200">
                {faulty.map((cam) => {
                  const loc = cameraLocations.find((l) => l.locationId === cam.locationId);
                  const openJob = cameraMaintenance.find(
                    (m) => m.cameraId === cam.cameraId && m.maintenanceStatus !== 'COMPLETED',
                  );
                  return (
                    <li key={cam.cameraId}>
                      <button
                        type="button"
                        onClick={() => openCameraDetails(cam.cameraId)}
                        className="w-full px-5 py-3.5 text-left hover:bg-slate-50"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-slate-900">{cam.cameraName}</span>
                          <StatusBadge status={cameraStatusToUi(cam.cameraStatus)} />
                        </div>
                        <p className="mt-1 text-sm text-slate-600">{loc?.locationName}</p>
                        <p className="mt-1 text-sm text-slate-700">
                          {openJob
                            ? `${maintenanceStatusToUi(openJob.maintenanceStatus)}: ${openJob.maintenanceType} (${openJob.technicianName ?? 'unassigned'})`
                            : 'No maintenance job recorded yet.'}
                        </p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};
