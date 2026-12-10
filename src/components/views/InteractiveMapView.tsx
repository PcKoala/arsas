import React, { useMemo, useState } from 'react';
import { Compass, Map as MapIcon, MapPin, Minus, Plus, RotateCcw } from 'lucide-react';
import { useArsas } from '../../context/ArsasContext';
import { formatTimeHms, getStatusStyles } from '../../utils/formatters';

export const InteractiveMapView: React.FC = () => {
  const {
    filteredCameras,
    cameraLocations,
    focusedCameraId,
    focusCamera,
    filteredEvents,
    eventTypes,
    jumpToEvent,
  } = useArsas();

  const [zoom, setZoom] = useState(1);

  // Project lat/lng dynamically into SVG coordinate space [90..710] x [70..430]
  const bounds = useMemo(() => {
    if (cameraLocations.length === 0) {
      return { minLat: 37.74, maxLat: 37.81, minLng: -122.46, maxLng: -122.38 };
    }
    const lats = cameraLocations.map((l) => l.latitude);
    const lngs = cameraLocations.map((l) => l.longitude);
    const minLat = Math.min(...lats) - 0.012;
    const maxLat = Math.max(...lats) + 0.012;
    const minLng = Math.min(...lngs) - 0.014;
    const maxLng = Math.max(...lngs) + 0.014;
    return { minLat, maxLat, minLng, maxLng };
  }, [cameraLocations]);

  const project = (lat: number, lng: number) => {
    const xRatio = (lng - bounds.minLng) / Math.max(0.001, bounds.maxLng - bounds.minLng);
    const yRatio = (bounds.maxLat - lat) / Math.max(0.001, bounds.maxLat - bounds.minLat);
    return {
      x: 80 + xRatio * 640,
      y: 60 + yRatio * 360,
    };
  };

  const selectedCamera =
    filteredCameras.find((c) => c.id === focusedCameraId) ?? filteredCameras[0];
  const selectedLocation = cameraLocations.find((l) => l.id === selectedCamera?.locationId);
  const selectedEvents = useMemo(() => {
    if (!selectedCamera) return [];
    return filteredEvents.filter((e) => e.cameraId === selectedCamera.id).slice(0, 4);
  }, [selectedCamera, filteredEvents]);

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/50 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <MapIcon className="h-4 w-4 text-cyan-400" />
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              Corridor Geospatial Surveillance Map
            </h2>
            <p className="text-[11px] text-slate-400">
              {filteredCameras.length} active pins • Speed limits &amp; roadside telemetry
            </p>
          </div>
        </div>

        {/* Status Legend & Zoom Controls */}
        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-3 text-[11px] sm:flex">
            <span className="flex items-center gap-1.5 text-emerald-300">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" /> Online
            </span>
            <span className="flex items-center gap-1.5 text-amber-300">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Maintenance
            </span>
            <span className="flex items-center gap-1.5 text-red-300">
              <span className="h-2.5 w-2.5 rounded-full bg-red-500" /> Offline
            </span>
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950 p-0.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.15).toFixed(2))))}
              className="rounded p-1 text-slate-400 hover:text-white"
              title="Zoom Out"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="px-1.5 font-mono text-[10px] text-slate-300">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
              className="rounded p-1 text-slate-400 hover:text-white"
              title="Zoom In"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              className="rounded p-1 text-slate-400 hover:text-white"
              title="Reset Zoom"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Interactive SVG Map + Inspector Overlay */}
      <div className="relative flex-1 overflow-hidden bg-slate-950">
        <div className="h-full w-full overflow-auto">
          <svg
            viewBox="0 0 800 480"
            className="h-full w-full min-h-[380px] transition-transform duration-200"
            style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
          >
            <defs>
              <pattern id="arsas-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path
                  d="M 40 0 L 0 0 0 40"
                  fill="none"
                  stroke="rgba(51, 65, 85, 0.35)"
                  strokeWidth="0.75"
                />
              </pattern>
              <radialGradient id="radar-glow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="rgba(6, 182, 212, 0.14)" />
                <stop offset="100%" stopColor="rgba(2, 6, 23, 0)" />
              </radialGradient>
            </defs>

            <rect width="800" height="480" fill="#040915" />
            <rect width="800" height="480" fill="url(#arsas-grid)" />
            <circle cx="400" cy="240" r="240" fill="url(#radar-glow)" />

            {/* Stylized Metropolitan Road Arteries */}
            <g strokeLinecap="round" fill="none">
              <path
                d="M 55 110 Q 260 130 430 225 T 735 370"
                stroke="#1e293b"
                strokeWidth="18"
              />
              <path
                d="M 55 110 Q 260 130 430 225 T 735 370"
                stroke="#0ea5e9"
                strokeOpacity="0.28"
                strokeWidth="2"
                strokeDasharray="8 6"
              />

              <path d="M 110 385 Q 320 280 515 165 T 740 120" stroke="#1e293b" strokeWidth="14" />
              <path
                d="M 110 385 Q 320 280 515 165 T 740 120"
                stroke="#38bdf8"
                strokeOpacity="0.22"
                strokeWidth="1.5"
              />

              <path d="M 420 40 L 420 440" stroke="#1e293b" strokeWidth="12" />
              <path d="M 160 245 L 690 245" stroke="#1e293b" strokeWidth="10" />
            </g>

            {/* District Labels */}
            <g className="fill-slate-600 font-mono text-[10px]" letterSpacing="2">
              <text x="90" y="75">I-280 NORTH CORRIDOR</text>
              <text x="540" y="95">PORT FREIGHT SECTOR</text>
              <text x="90" y="425">TWIN PEAKS / TUNNEL</text>
              <text x="530" y="425">US-101 TOLL PLAZA</text>
            </g>

            {/* Camera Pins */}
            {filteredCameras.map((cam) => {
              const loc = cameraLocations.find((l) => l.id === cam.locationId);
              if (!loc) return null;
              const { x, y } = project(loc.latitude, loc.longitude);
              const isSelected = cam.id === focusedCameraId;
              const pinColor =
                cam.status === 'online'
                  ? '#10b981'
                  : cam.status === 'maintenance'
                    ? '#f59e0b'
                    : '#ef4444';

              return (
                <g
                  key={cam.id}
                  transform={`translate(${x}, ${y})`}
                  onClick={() => focusCamera(cam.id, true)}
                  className="cursor-pointer"
                >
                  {isSelected && (
                    <circle
                      r="22"
                      fill="none"
                      stroke="#22d3ee"
                      strokeWidth="1.5"
                      strokeDasharray="4 3"
                    />
                  )}
                  <circle r="13" fill={pinColor} fillOpacity="0.2" />
                  <circle
                    r="7"
                    fill={pinColor}
                    stroke={isSelected ? '#ffffff' : '#020617'}
                    strokeWidth="2"
                  />

                  {/* Pin Label Pill */}
                  <g transform="translate(12, -16)">
                    <rect
                      width="116"
                      height="32"
                      rx="6"
                      fill="rgba(15, 23, 42, 0.92)"
                      stroke={isSelected ? '#22d3ee' : 'rgba(51, 65, 85, 0.9)'}
                      strokeWidth={isSelected ? '1.5' : '1'}
                    />
                    <text
                      x="8"
                      y="13"
                      className="fill-slate-100 font-mono text-[10px] font-bold"
                    >
                      {cam.id} • {cam.speedLimitKmh} km/h
                    </text>
                    <text x="8" y="25" className="fill-slate-400 text-[9px]">
                      {loc.locationName.slice(0, 19)}
                    </text>
                  </g>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Compass Badge */}
        <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/85 px-2.5 py-1 font-mono text-[10px] text-slate-300 backdrop-blur-sm">
          <Compass className="h-3.5 w-3.5 text-cyan-400" />
          N 37.77° • W 122.42°
        </div>

        {/* Bottom Inspector Card for Focused Camera */}
        {selectedCamera && (
          <div className="absolute right-3 bottom-3 left-3 rounded-xl border border-slate-700/80 bg-slate-900/95 p-3.5 shadow-2xl backdrop-blur-md md:left-auto md:w-96">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-cyan-400" />
                  <span className="text-xs font-bold text-slate-100">
                    {selectedCamera.cameraName}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-300">
                  {selectedLocation?.locationName}
                </p>
                <p className="mt-0.5 text-[10px] text-slate-400">
                  {selectedLocation?.description}
                </p>
              </div>
              <span
                className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                  getStatusStyles(selectedCamera.status).badgeClass
                }`}
              >
                {getStatusStyles(selectedCamera.status).label}
              </span>
            </div>

            <div className="mt-2.5 grid grid-cols-3 gap-2 rounded-lg border border-slate-800 bg-slate-950/70 p-2 font-mono text-[10px]">
              <div>
                <div className="text-slate-500">SPEED LIMIT</div>
                <div className="font-bold text-amber-300">{selectedCamera.speedLimitKmh} km/h</div>
              </div>
              <div>
                <div className="text-slate-500">LATITUDE</div>
                <div className="text-slate-200">{selectedLocation?.latitude.toFixed(4)}</div>
              </div>
              <div>
                <div className="text-slate-500">LONGITUDE</div>
                <div className="text-slate-200">{selectedLocation?.longitude.toFixed(4)}</div>
              </div>
            </div>

            {selectedEvents.length > 0 && (
              <div className="mt-2.5 space-y-1">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Recent Pin Events
                </div>
                {selectedEvents.map((ev) => {
                  const et = eventTypes.find((t) => t.id === ev.eventTypeId);
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => jumpToEvent(ev.cameraId, ev.eventTime)}
                      className="flex w-full items-center justify-between rounded border border-slate-800 bg-slate-950/60 px-2 py-1 text-left text-[10px] hover:border-cyan-500/40"
                    >
                      <span className="truncate text-slate-200">
                        {et?.typeName}: {ev.description}
                      </span>
                      <span className="ml-2 shrink-0 font-mono text-cyan-300">
                        {formatTimeHms(ev.eventTime)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
