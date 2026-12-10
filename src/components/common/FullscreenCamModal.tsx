import React, { useMemo } from 'react';
import { Download, Pause, Play } from 'lucide-react';
import { useArsas } from '../../context/ArsasContext';
import { formatDate, formatTimeHms, nearestTo } from '../../utils/formatters';
import { Button, Modal, SeverityBadge, StatusBadge } from '../ui';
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

  const camEvents = useMemo(() => {
    if (!focusedCamera) return [];
    return trafficEvents
      .filter((ev) => ev.cameraId === focusedCamera.id)
      .sort((a, b) => new Date(b.eventTime).getTime() - new Date(a.eventTime).getTime());
  }, [focusedCamera, trafficEvents]);

  const nearestDetection = useMemo(
    () =>
      focusedCamera
        ? nearestTo(
            vehicleDetections.filter((d) => d.cameraId === focusedCamera.id),
            seekTimeMs,
            (d) => d.detectionTime,
          )
        : undefined,
    [focusedCamera, vehicleDetections, seekTimeMs],
  );

  if (!isFullscreenModalOpen || !focusedCamera) return null;
  const location = cameraLocations.find((l) => l.id === focusedCamera.locationId);

  return (
    <Modal
      open
      onClose={() => setFullscreenModalOpen(false)}
      title={focusedCamera.cameraName}
      subtitle={location?.locationName ?? 'No location assigned'}
      widthClass="max-w-6xl"
      headerActions={
        <>
          <Button
            variant="primary"
            icon={isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            onClick={togglePlay}
          >
            {isPlaying ? 'Pause' : 'Play'}
          </Button>
          <Button icon={<Download className="h-4 w-4" />} onClick={() => triggerSnapshot(focusedCamera.id)}>
            Save snapshot
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-4">
        <div className="p-5 lg:col-span-3">
          <SimulatedCameraFeed
            camera={focusedCamera}
            location={location}
            currentTimeMs={seekTimeMs}
            activeDetection={nearestDetection}
            size="fullscreen"
            isPlaying={isPlaying}
          />
          <dl className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-slate-500">Status</dt>
              <dd className="mt-1">
                <StatusBadge status={focusedCamera.status} />
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Speed limit</dt>
              <dd className="mt-1 font-medium text-slate-900">{focusedCamera.speedLimitKmh} km/h</dd>
            </div>
            <div>
              <dt className="text-slate-500">Installed</dt>
              <dd className="mt-1 text-slate-900">{formatDate(focusedCamera.installationDate)}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Playback time</dt>
              <dd className="mt-1 font-medium text-slate-900 tabular-nums">
                {formatTimeHms(seekTimeMs)}
              </dd>
            </div>
          </dl>
        </div>

        <div className="border-t border-slate-200 lg:border-t-0 lg:border-l">
          <h3 className="border-b border-slate-200 px-4 py-3 text-sm font-semibold text-slate-900">
            Events at this camera ({camEvents.length})
          </h3>
          {camEvents.length === 0 ? (
            <p className="px-4 py-4 text-sm text-slate-600">No events recorded.</p>
          ) : (
            <ul className="max-h-[60vh] divide-y divide-slate-200 overflow-y-auto">
              {camEvents.map((ev) => {
                const et = eventTypes.find((t) => t.id === ev.eventTypeId);
                return (
                  <li key={ev.id}>
                    <button
                      type="button"
                      onClick={() => jumpToEvent(ev.cameraId, ev.eventTime)}
                      className="w-full px-4 py-3 text-left hover:bg-slate-50"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <SeverityBadge severity={et?.severity ?? 'low'} />
                        <span className="text-sm text-slate-600 tabular-nums">
                          {formatTimeHms(ev.eventTime)}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-medium text-slate-900">{et?.typeName ?? 'Event'}</p>
                      <p className="text-sm text-slate-700">{ev.description}</p>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </Modal>
  );
};
