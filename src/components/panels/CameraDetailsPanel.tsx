import React, { useMemo } from 'react';
import { Download, Maximize2 } from 'lucide-react';
import { useArsas } from '../../context/ArsasContext';
import { formatDate, formatTimeHms, nearestTo } from '../../utils/formatters';
import { CameraVideoFeed } from '../common/CameraVideoFeed';
import { Button, SeverityBadge, SlideOver, StatusBadge } from '../ui';
import { PlaybackBar } from './PlaybackBar';
import { cameraStatusToUi, typeNameLabel } from '../../data/mappings';

export const CameraDetailsPanel: React.FC = () => {
  const {
    isCameraPanelOpen,
    setCameraPanelOpen,
    focusedCamera,
    cameraLocations,
    seekTimeMs,
    trafficEvents,
    triggerSnapshot,
    setFullscreenModalOpen,
    jumpToEvent,
    getEventType,
    getEventSeverity,
  } = useArsas();

  const camEvents = useMemo(
    () =>
      focusedCamera
        ? trafficEvents
            .filter((e) => e.cameraId === focusedCamera.cameraId)
            .sort((a, b) => new Date(b.eventTime).getTime() - new Date(a.eventTime).getTime())
        : [],
    [focusedCamera, trafficEvents],
  );

  const nearestEventCandidate = nearestTo(camEvents, seekTimeMs, (e) => e.eventTime);
  const nearestEvent =
    nearestEventCandidate &&
    Math.abs(new Date(nearestEventCandidate.eventTime).getTime() - seekTimeMs) <= 240_000
      ? nearestEventCandidate
      : undefined;

  if (!focusedCamera) return null;
  const location = cameraLocations.find((l) => l.locationId === focusedCamera.locationId);

  return (
    <SlideOver
      open={isCameraPanelOpen}
      onClose={() => setCameraPanelOpen(false)}
      title={focusedCamera.cameraName}
      subtitle={location?.locationName ?? 'No location assigned'}
      widthClass="max-w-xl"
    >
      <div className="space-y-5 p-5">
        <div>
          <CameraVideoFeed
            camera={focusedCamera}
            location={location}
            currentTimeMs={seekTimeMs}
            size="focus"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              icon={<Download className="h-4 w-4" />}
              onClick={() => triggerSnapshot(focusedCamera.cameraId)}
            >
              Save snapshot
            </Button>
            <Button
              icon={<Maximize2 className="h-4 w-4" />}
              onClick={() => setFullscreenModalOpen(true)}
            >
              Full screen
            </Button>
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-lg border border-slate-200 p-4 text-sm">
          <div>
            <dt className="text-slate-500">Status</dt>
            <dd className="mt-1">
              <StatusBadge status={cameraStatusToUi(focusedCamera.cameraStatus)} />
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Speed limit</dt>
            <dd className="mt-1 font-medium text-slate-900">{focusedCamera.speedLimitKmh ?? '—'} km/h</dd>
          </div>
          <div>
            <dt className="text-slate-500">Camera ID</dt>
            <dd className="mt-1 text-slate-900">{focusedCamera.cameraId}</dd>
          </div>
          {location && (
            <>
              <div>
                <dt className="text-slate-500">Area</dt>
                <dd className="mt-1 text-slate-900">{location.area}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Type of location</dt>
                <dd className="mt-1 text-slate-900">{location.locationType}</dd>
              </div>
            </>
          )}
          <div>
            <dt className="text-slate-500">Installed</dt>
            <dd className="mt-1 text-slate-900">{focusedCamera.installationDate ? formatDate(focusedCamera.installationDate) : '—'}</dd>
          </div>
          {location && (
            <div className="col-span-2">
              <dt className="text-slate-500">Location</dt>
              <dd className="mt-1 text-slate-900">{location.locationDescription}</dd>
              <dd className="text-slate-600 tabular-nums">
                {location.latitude?.toFixed(4)}, {location.longitude?.toFixed(4)}
              </dd>
            </div>
          )}
        </dl>

        <div className="rounded-lg border border-slate-200 p-4">
          <PlaybackBar />
        </div>

        <div>
          <h3 className="mb-2 text-sm font-semibold text-slate-900">
            Events at this camera ({camEvents.length})
          </h3>
          {camEvents.length === 0 ? (
            <p className="text-sm text-slate-600">No events recorded.</p>
          ) : (
            <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200">
              {camEvents.map((ev) => {
                const et = getEventType(ev);
                const isCurrent = nearestEvent?.eventId === ev.eventId;
                return (
                  <li key={ev.eventId}>
                    <button
                      type="button"
                      onClick={() => jumpToEvent(ev.cameraId, ev.eventTime)}
                      className={`w-full px-4 py-3 text-left hover:bg-slate-50 ${isCurrent ? 'bg-navy-50' : ''}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2">
                          <span className="text-sm font-medium text-slate-900">
                            {(et ? typeNameLabel(et.typeName) : 'Event')}
                          </span>
                          <SeverityBadge severity={getEventSeverity(ev)} />
                        </span>
                        <span className="text-sm text-slate-600 tabular-nums">
                          {formatTimeHms(ev.eventTime)}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-slate-700">{ev.description}</p>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {camEvents.length > 0 && (
            <p className="mt-2 text-sm text-slate-500">
              Select an event to move playback to that moment.
            </p>
          )}
        </div>
      </div>
    </SlideOver>
  );
};
