import React, { useMemo, useState } from 'react';
import { Camera as CameraIcon, Grid2x2, Grid3x3, LayoutGrid, RotateCcw } from 'lucide-react';
import { useArsas } from '../../context/ArsasContext';
import { SimulatedCameraFeed } from '../common/SimulatedCameraFeed';

type GridDensity = 'auto' | '2' | '3';

export const CameraGridView: React.FC = () => {
  const {
    filteredCameras,
    cameras,
    cameraLocations,
    focusedCameraId,
    focusCamera,
    seekTimeMs,
    isPlaying,
    vehicleDetections,
    filteredEvents,
    resetAllFilters,
  } = useArsas();

  const [density, setDensity] = useState<GridDensity>('auto');

  const gridColsClass =
    density === '2'
      ? 'grid-cols-1 md:grid-cols-2'
      : density === '3'
        ? 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'
        : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-2 2xl:grid-cols-3';

  const latestDetectionsByCam = useMemo(() => {
    const map = new Map<string, (typeof vehicleDetections)[number]>();
    cameras.forEach((cam) => {
      const list = vehicleDetections.filter((d) => d.cameraId === cam.id);
      if (list.length > 0) {
        const nearest = [...list].sort(
          (a, b) =>
            Math.abs(new Date(a.detectionTime).getTime() - seekTimeMs) -
            Math.abs(new Date(b.detectionTime).getTime() - seekTimeMs),
        )[0];
        map.set(cam.id, nearest);
      }
    });
    return map;
  }, [cameras, vehicleDetections, seekTimeMs]);

  return (
    <div className="flex h-full flex-col">
      {/* View Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/50 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <CameraIcon className="h-4 w-4 text-cyan-400" />
          <div>
            <h2 className="text-sm font-semibold text-slate-100">Live Surveillance Grid</h2>
            <p className="text-[11px] text-slate-400">
              Showing {filteredCameras.length} of {cameras.length} cameras • Click any feed to
              focus
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950 p-0.5">
          <button
            type="button"
            onClick={() => setDensity('auto')}
            title="Auto Grid"
            className={`rounded px-2 py-1 text-[11px] font-medium transition ${
              density === 'auto'
                ? 'bg-cyan-500/20 text-cyan-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDensity('2')}
            title="2 Columns"
            className={`rounded px-2 py-1 text-[11px] font-medium transition ${
              density === '2'
                ? 'bg-cyan-500/20 text-cyan-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Grid2x2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDensity('3')}
            title="3 Columns"
            className={`rounded px-2 py-1 text-[11px] font-medium transition ${
              density === '3'
                ? 'bg-cyan-500/20 text-cyan-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Grid3x3 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Camera Grid */}
      <div className="flex-1 overflow-y-auto p-4">
        {filteredCameras.length === 0 ? (
          <div className="flex h-full min-h-[260px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-900/30 p-6 text-center">
            <CameraIcon className="h-8 w-8 text-slate-600" />
            <p className="mt-2 text-sm font-medium text-slate-300">
              No cameras match the active filters
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Adjust the Cams or Event Type checkboxes in the right panel.
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/25"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className={`grid gap-3.5 ${gridColsClass}`}>
            {filteredCameras.map((cam) => {
              const isFocused = cam.id === focusedCameraId;
              const location = cameraLocations.find((l) => l.id === cam.locationId);
              const detection = latestDetectionsByCam.get(cam.id);
              const eventCount = filteredEvents.filter((e) => e.cameraId === cam.id).length;

              return (
                <div
                  key={cam.id}
                  onClick={() => focusCamera(cam.id, true)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      focusCamera(cam.id, true);
                    }
                  }}
                  className={`group cursor-pointer overflow-hidden rounded-xl border bg-slate-900/90 p-2 transition ${
                    isFocused
                      ? 'border-cyan-400 ring-2 ring-cyan-500/30 shadow-[0_0_24px_rgba(6,182,212,0.18)]'
                      : 'border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <SimulatedCameraFeed
                    camera={cam}
                    location={location}
                    currentTimeMs={seekTimeMs}
                    activeDetection={detection}
                    size="card"
                    isPlaying={isPlaying}
                  />

                  <div className="mt-2 flex items-center justify-between gap-2 px-1">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-xs font-semibold text-slate-100">
                          {cam.cameraName}
                        </span>
                        {isFocused && (
                          <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 text-[9px] font-bold uppercase text-cyan-300">
                            Focused
                          </span>
                        )}
                      </div>
                      <p className="truncate text-[10px] text-slate-400">
                        {location?.locationName ?? 'Unassigned location'}
                      </p>
                    </div>
                    <div className="shrink-0 text-right font-mono text-[10px]">
                      <div className="text-amber-300">{cam.speedLimitKmh} km/h</div>
                      <div className="text-slate-500">{eventCount} evts</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
