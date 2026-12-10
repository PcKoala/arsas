import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useArsas } from '../../context/ArsasContext';
import { VehicleDetection } from '../../types/arsas';
import { SimulatedCameraFeed } from '../common/SimulatedCameraFeed';
import { nearestTo } from '../../utils/formatters';
import { FiltersButton } from '../panels/FiltersPanel';
import { PlaybackBar } from '../panels/PlaybackBar';
import { Button, Card, EmptyState, PageHeader, StatusBadge } from '../ui';

type Columns = 'auto' | '2' | '3';

const PAGE_SIZES = [6, 9, 12] as const;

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
  const [pageSize, setPageSize] = useState<number>(9);
  const [page, setPage] = useState(1);

  const pageCount = Math.max(1, Math.ceil(filteredCameras.length / pageSize));
  // Stay on a valid page when filters reduce the number of cameras.
  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);
  const currentPage = Math.min(page, pageCount);
  const firstIndex = (currentPage - 1) * pageSize;
  const pageCameras = filteredCameras.slice(firstIndex, firstIndex + pageSize);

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
            {pageCameras.map((cam) => {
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

        {filteredCameras.length > 0 && (
          <nav
            aria-label="Camera pages"
            className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600"
          >
            <div>
              Showing {firstIndex + 1}–{firstIndex + pageCameras.length} of {filteredCameras.length} cameras
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="secondary"
                size="sm"
                icon={<ChevronLeft size={16} />}
                onClick={() => setPage(currentPage - 1)}
                disabled={currentPage === 1}
              >
                Previous
              </Button>
              {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setPage(n)}
                  aria-current={n === currentPage ? 'page' : undefined}
                  aria-label={`Page ${n}`}
                  className={`h-8 min-w-8 rounded-md px-2 text-sm ${
                    n === currentPage
                      ? 'bg-navy-700 font-medium text-white'
                      : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {n}
                </button>
              ))}
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPage(currentPage + 1)}
                disabled={currentPage === pageCount}
              >
                Next
                <ChevronRight size={16} aria-hidden />
              </Button>
            </div>
            <label className="flex items-center gap-2">
              Per page
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="rounded-md border border-slate-300 bg-white px-2 py-1 text-sm text-slate-900"
              >
                {PAGE_SIZES.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
          </nav>
        )}
      </div>
    </div>
  );
};
