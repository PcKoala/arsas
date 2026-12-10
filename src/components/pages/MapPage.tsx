import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  LngLatBounds,
  Map as MapLibreMap,
  Marker,
  NavigationControl,
  Popup,
  setWorkerUrl,
} from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { useArsas } from '../../context/ArsasContext';
import { MAP_CENTER, MAP_ZOOM } from '../../data/mockData';
import { Camera, CameraLocation } from '../../types/arsas';
import { getStatusStyles } from '../../utils/formatters';
import { FiltersButton } from '../panels/FiltersPanel';
import { Card, EmptyState, PageHeader, StatusBadge } from '../ui';

const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';

// MapLibre looks for its worker next to its own file, which is not where Vite puts it.
// Point it at the worker file explicitly so tiles can be processed.
setWorkerUrl(maplibreWorkerUrl);

/** Builds the marker element: a status-coloured circle with a white border. */
function createMarkerElement(cam: Camera): HTMLButtonElement {
  const status = getStatusStyles(cam.status);
  const el = document.createElement('button');
  el.type = 'button';
  el.setAttribute('aria-label', `${cam.cameraName}, ${status.label}`);
  el.title = `${cam.cameraName} — ${status.label}`;
  el.style.width = '22px';
  el.style.height = '22px';
  el.style.borderRadius = '9999px';
  el.style.border = '3px solid #ffffff';
  el.style.boxShadow = '0 1px 4px rgba(15, 23, 42, 0.45)';
  el.style.backgroundColor = status.hex;
  el.style.cursor = 'pointer';
  return el;
}

/** Builds popup content with plain DOM (popups live outside React). */
function createPopupContent(
  cam: Camera,
  loc: CameraLocation,
  eventCount: number,
  onOpenDetails: () => void,
): HTMLElement {
  const status = getStatusStyles(cam.status);
  const root = document.createElement('div');
  root.style.minWidth = '220px';

  const title = document.createElement('div');
  title.textContent = cam.cameraName;
  title.style.cssText = 'font-weight:600;font-size:14px;color:#0f172a;';
  root.appendChild(title);

  const place = document.createElement('div');
  place.textContent = loc.locationName;
  place.style.cssText = 'font-size:14px;color:#475569;margin-top:2px;';
  root.appendChild(place);

  const rows: Array<[string, string]> = [
    ['Status', status.label],
    ['Speed limit', `${cam.speedLimitKmh} km/h`],
    ['Events', String(eventCount)],
  ];
  const list = document.createElement('div');
  list.style.cssText = 'margin-top:8px;font-size:14px;color:#334155;';
  rows.forEach(([label, value]) => {
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;justify-content:space-between;gap:16px;padding:2px 0;';
    const l = document.createElement('span');
    l.textContent = label;
    l.style.color = '#64748b';
    const v = document.createElement('span');
    v.textContent = value;
    if (label === 'Status') {
      v.style.color = status.hex;
      v.style.fontWeight = '600';
    }
    row.append(l, v);
    list.appendChild(row);
  });
  root.appendChild(list);

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = 'View camera details';
  btn.style.cssText =
    'margin-top:10px;width:100%;padding:8px 12px;border-radius:6px;border:0;background:#1e3a5f;color:#fff;font-size:14px;font-weight:500;cursor:pointer;';
  btn.addEventListener('click', onOpenDetails);
  root.appendChild(btn);

  return root;
}

const MapPage: React.FC = () => {
  const { filteredCameras, cameras, cameraLocations, filteredEvents, openCameraDetails } = useArsas();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef<Map<string, Marker>>(new Map());
  const [loadError, setLoadError] = useState(false);

  // Keep the latest callback without re-creating markers on every render.
  const openDetailsRef = useRef(openCameraDetails);
  openDetailsRef.current = openCameraDetails;

  const eventCounts = useMemo(() => {
    const counts = new Map<string, number>();
    filteredEvents.forEach((e) => counts.set(e.cameraId, (counts.get(e.cameraId) ?? 0) + 1));
    return counts;
  }, [filteredEvents]);

  // Create the map once.
  useEffect(() => {
    if (!containerRef.current) return;
    let loaded = false;
    const map = new MapLibreMap({
      container: containerRef.current,
      style: MAP_STYLE_URL,
      center: MAP_CENTER,
      zoom: MAP_ZOOM,
      // The style's tile source supplies the OpenFreeMap / OpenMapTiles / OpenStreetMap credit.
      attributionControl: { compact: false },
    });
    map.addControl(new NavigationControl({ showCompass: false }), 'top-right');
    map.on('load', () => {
      loaded = true;
      setLoadError(false);
    });
    // Show the message only if the map itself fails (style or worker), not for a single tile.
    map.on('error', (e) => {
      const isTileError = 'sourceId' in e && Boolean((e as { sourceId?: string }).sourceId);
      if (!loaded && !isTileError) setLoadError(true);
    });
    mapRef.current = map;

    const markers = markersRef.current;
    return () => {
      markers.forEach((m) => m.remove());
      markers.clear();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Place or refresh markers when cameras, locations, statuses or filters change.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    markersRef.current.forEach((m) => m.remove());
    markersRef.current.clear();

    filteredCameras.forEach((cam) => {
      const loc = cameraLocations.find((l) => l.id === cam.locationId);
      if (!loc) return;
      const popup = new Popup({ offset: 16, closeButton: true, maxWidth: '280px' }).setDOMContent(
        createPopupContent(cam, loc, eventCounts.get(cam.id) ?? 0, () => {
          popup.remove();
          openDetailsRef.current(cam.id);
        }),
      );
      const marker = new Marker({ element: createMarkerElement(cam) })
        .setLngLat([loc.longitude, loc.latitude])
        .setPopup(popup)
        .addTo(map);
      markersRef.current.set(cam.id, marker);
    });
  }, [filteredCameras, cameraLocations, eventCounts]);

  const showOnMap = (cam: Camera) => {
    const map = mapRef.current;
    const loc = cameraLocations.find((l) => l.id === cam.locationId);
    if (!map || !loc) return;
    map.flyTo({ center: [loc.longitude, loc.latitude], zoom: Math.max(map.getZoom(), 13) });
    const marker = markersRef.current.get(cam.id);
    if (marker && !marker.getPopup()?.isOpen()) marker.togglePopup();
  };

  const showAll = () => {
    const map = mapRef.current;
    const locs = filteredCameras
      .map((c) => cameraLocations.find((l) => l.id === c.locationId))
      .filter((l): l is CameraLocation => Boolean(l));
    if (!map || locs.length === 0) return;
    const bounds = new LngLatBounds();
    locs.forEach((l) => bounds.extend([l.longitude, l.latitude]));
    map.fitBounds(bounds, { padding: 60, maxZoom: 14 });
  };

  return (
    <div className="flex h-full flex-col">
      <PageHeader
        title="Map"
        description={`${filteredCameras.length} of ${cameras.length} cameras shown. Select a marker for details.`}
        actions={<FiltersButton />}
      />

      <div className="flex min-h-0 flex-1 flex-col gap-4 p-6 lg:flex-row">
        {/* Camera list */}
        <Card className="flex max-h-72 flex-col lg:max-h-none lg:w-80 lg:shrink-0">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
            <h2 className="text-sm font-semibold text-slate-900">Cameras</h2>
            <button type="button" onClick={showAll} className="text-sm text-navy-700 hover:underline">
              Show all on map
            </button>
          </div>
          {filteredCameras.length === 0 ? (
            <EmptyState title="No cameras match the filters" />
          ) : (
            <ul className="flex-1 divide-y divide-slate-200 overflow-y-auto">
              {filteredCameras.map((cam) => {
                const loc = cameraLocations.find((l) => l.id === cam.locationId);
                return (
                  <li key={cam.id}>
                    <button
                      type="button"
                      onClick={() => showOnMap(cam)}
                      className="w-full px-4 py-3 text-left hover:bg-slate-50"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-medium text-slate-900">{cam.cameraName}</span>
                        <StatusBadge status={cam.status} />
                      </div>
                      <div className="mt-0.5 truncate text-sm text-slate-600">{loc?.locationName}</div>
                      <div className="truncate text-sm text-slate-500">{loc?.area}</div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        {/* Map */}
        <Card className="relative min-h-[420px] flex-1 overflow-hidden">
          {/* MapLibre sets position: relative on its container, so the absolute sizing lives on a wrapper. */}
          <div className="absolute inset-0">
            <div ref={containerRef} className="h-full w-full" />
          </div>

          {/* Legend */}
          <div className="absolute top-3 left-3 rounded-md border border-slate-200 bg-white/95 px-3 py-2 text-sm shadow-sm">
            <div className="mb-1 font-medium text-slate-900">Camera status</div>
            {(['online', 'maintenance', 'offline'] as const).map((s) => {
              const st = getStatusStyles(s);
              return (
                <div key={s} className="flex items-center gap-2 text-slate-700">
                  <span className="h-3 w-3 rounded-full border-2 border-white shadow" style={{ backgroundColor: st.hex }} />
                  {st.label}
                </div>
              );
            })}
          </div>

          {loadError && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/90 p-6 text-center">
              <div>
                <p className="text-base font-medium text-slate-900">The map could not be loaded.</p>
                <p className="mt-1 text-sm text-slate-600">
                  Check the internet connection. The camera list on the left still works.
                </p>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default MapPage;
