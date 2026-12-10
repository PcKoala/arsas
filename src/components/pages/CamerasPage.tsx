import React, { useMemo, useState } from 'react';
import { useArsas } from '../../context/ArsasContext';
import { VehicleDetection } from '../../types/arsas';
import { SimulatedCameraFeed } from '../common/SimulatedCameraFeed';
import { nearestTo } from '../../utils/formatters';
import { FiltersButton } from '../panels/FiltersPanel';
import { PlaybackBar } from '../panels/PlaybackBar';
import { Button, Card, EmptyState, PageHeader, StatusBadge } from '../ui';

type Columns = 'auto' | '2' | '3';

const COLUMN_CLASSES: Record<Columns, string> = {
  auto: 'grid-cols-1 md:grid-cols-2 2xl:grid-cols-3',
  '2': 'grid-cols-1 md:grid-cols-2',
  '3': 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3',
};

export const CamerasPage: React.FC = () => {
  const {
    filteredCameras,
    cameras,
    cameraLocations,
    focusedCameraId,
    isCameraPanelOpen,
    openCameraDetails,
    seekTimeMs,
    isPlaying,
    vehicleDetections,
    filteredEvents,
    resetAllFilters,
  } = useArsas();
  const [columns, setColumns] = useState<Columns>('auto');

  const nearestByCamera = useMemo(() => {
    const map = new Map<string, VehicleDetection | undefined>();
    cameras.forEach((cam) => {
      map.set(
        cam.id,
        nearestTo(
          vehicleDetections.filter((d) => d.cameraId === cam.id),
          seekTimeMs,
          (d) => d.detectionTime,
        ),
      );
    });
    return map;
  }, [cameras, vehicleDetections, seekTimeMs]);

  return (
    <div>
      <PageHeader
        title="Cameras"
        description={`Showing ${filteredCameras.length} of ${cameras.length} cameras. Select a camera to see its details.`}
        actions={<FiltersButton />}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-6 py-3">
        <PlaybackBar compact />
        <div className="flex items-center gap-2 text-sm text-slate-600">
          Columns
          <div className="flex rounded-md border border-slate-300 bg-white p-0.5" role="group" aria-label="Columns">
            {(['auto', '2', '3'] as Columns[]).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColumns(c)}
                aria-pressed={columns === c}
                className={`rounded px-2.5 py-1 text-sm ${
                  columns === c ? 'bg-navy-700 text-white' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {c === 'auto' ? 'Auto' : c}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="p-6">
        {filteredCameras.length === 0 ? (
          <Card>
            <EmptyState
              title="No cameras match the filters"
              description="Change the filters to see more cameras."
              action={<Button onClick={resetAllFilters}>Reset filters</Button>}
            />
          </Card>
        ) : (
          <div className={`grid gap-4 ${COLUMN_CLASSES[columns]}`}>
            {filteredCameras.map((cam) => {
              const location = cameraLocations.find((l) => l.id === cam.locationId);
              const eventCount = filteredEvents.filter((e) => e.cameraId === cam.id).length;
              const isSelected = isCameraPanelOpen && cam.id === focusedCameraId;
              return (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => openCameraDetails(cam.id)}
                  className={`rounded-lg border bg-white p-3 text-left shadow-sm transition hover:border-navy-500 hover:shadow ${
                    isSelected ? 'border-navy-700 ring-2 ring-navy-100' : 'border-slate-200'
                  }`}
                >
                  <SimulatedCameraFeed
                    camera={cam}
                    location={location}
                    currentTimeMs={seekTimeMs}
                    activeDetection={nearestByCamera.get(cam.id)}
                    size="card"
                    isPlaying={isPlaying}
                  />
                  <div className="mt-3 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-slate-900">{cam.cameraName}</div>
                      <div className="truncate text-sm text-slate-600">
                        {location?.locationName ?? 'No location assigned'}
                      </div>
                    </div>
                    <StatusBadge status={cam.status} />
                  </div>
                  <div className="mt-2 flex gap-4 text-sm text-slate-600">
                    <span>Limit {cam.speedLimitKmh} km/h</span>
                    <span>
                      {eventCount} {eventCount === 1 ? 'event' : 'events'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
