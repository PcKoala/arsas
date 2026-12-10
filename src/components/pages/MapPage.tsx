import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  GeoJSONSource,
  LngLatBounds,
  Map as MapLibreMap,
  MapLayerMouseEvent,
  NavigationControl,
  Popup,
  setWorkerUrl,
} from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { useArsas } from '../../context/ArsasContext';
import { MAP_CENTER, MAP_ZOOM } from '../../data/mockData';
import { Camera, CameraLocation, JAKARTA_AREAS } from '../../types/arsas';
import { getStatusStyles } from '../../utils/formatters';
import { FiltersButton } from '../panels/FiltersPanel';
import { Card, EmptyState, PageHeader, StatusBadge } from '../ui';

const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';
const SOURCE_ID = 'cameras';
const NAVY = '#1e3a5f';
/** Above this zoom level cameras are always shown individually. */
const CLUSTER_MAX_ZOOM = 14;

// MapLibre looks for its worker next to its own file, which is not where Vite puts it.
// Point it at the worker file explicitly so tiles can be processed.
setWorkerUrl(maplibreWorkerUrl);

type CameraFeatureCollection = GeoJSON.FeatureCollection<
  GeoJSON.Point,
  { cameraId: string; name: string; status: Camera['status'] }
>;

function toGeoJson(cameras: Camera[], locations: CameraLocation[]): CameraFeatureCollection {
  const byId = new Map(locations.map((l) => [l.id, l]));
  return {
    type: 'FeatureCollection',
    features: cameras.flatMap((cam) => {
      const loc = byId.get(cam.locationId);
      if (!loc) return [];
      return [
        {
          type: 'Feature' as const,
          geometry: { type: 'Point' as const, coordinates: [loc.longitude, loc.latitude] },
          properties: { cameraId: cam.id, name: cam.cameraName, status: cam.status },
        },
      ];
    }),
  };
}

/** Popup content built with plain DOM (popups live outside React). */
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
  place.textContent = `${loc.locationName} (${loc.area})`;
  place.style.cssText = 'font-size:14px;color:#475569;margin-top:2px;';
  root.appendChild(place);

  const rows: Array<[string, string]> = [
    ['Status', status.label],
    ['Type', loc.locationType],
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
  btn.style.cssText = `margin-top:10px;width:100%;padding:8px 12px;border-radius:6px;border:0;background:${NAVY};color:#fff;font-size:14px;font-weight:500;cursor:pointer;`;
  btn.addEventListener('click', onOpenDetails);
  root.appendChild(btn);

  return root;
}

/** Adds the clustered camera source and its three layers (groups, group counts, cameras). */
function addCameraLayers(map: MapLibreMap, data: CameraFeatureCollection) {
  const isOffline = ['==', ['get', 'status'], 'offline'];
  const isMaintenance = ['==', ['get', 'status'], 'maintenance'];

  map.addSource(SOURCE_ID, {
    type: 'geojson',
    data,
    cluster: true,
    clusterRadius: 48,
    clusterMaxZoom: CLUSTER_MAX_ZOOM,
    // Count problem cameras inside each group so the group ring can show it.
    clusterProperties: {
      offline: ['+', ['case', isOffline, 1, 0]],
      maintenance: ['+', ['case', isMaintenance, 1, 0]],
    },
  });

  // Groups: navy circle; ring is red if any camera in it is offline, amber if any is under maintenance.
  map.addLayer({
    id: 'camera-groups',
    type: 'circle',
    source: SOURCE_ID,
    filter: ['has', 'point_count'],
    paint: {
      'circle-color': NAVY,
      'circle-radius': ['step', ['get', 'point_count'], 18, 5, 22, 10, 26],
      'circle-stroke-width': 4,
      'circle-stroke-color': [
        'case',
        ['>', ['get', 'offline'], 0],
        getStatusStyles('offline').hex,
        ['>', ['get', 'maintenance'], 0],
        getStatusStyles('maintenance').hex,
        '#ffffff',
      ],
    },
  });

  map.addLayer({
    id: 'camera-group-counts',
    type: 'symbol',
    source: SOURCE_ID,
    filter: ['has', 'point_count'],
    layout: {
      'text-field': ['get', 'point_count_abbreviated'],
      'text-font': ['Noto Sans Bold'],
      'text-size': 14,
      'text-allow-overlap': true,
    },
    paint: { 'text-color': '#ffffff' },
  });

  // Single cameras: status-coloured dot with a white border.
  map.addLayer({
    id: 'camera-points',
    type: 'circle',
    source: SOURCE_ID,
    filter: ['!', ['has', 'point_count']],
    paint: {
      'circle-color': [
        'match',
        ['get', 'status'],
        'online',
        getStatusStyles('online').hex,
        'maintenance',
        getStatusStyles('maintenance').hex,
        getStatusStyles('offline').hex,
      ],
      'circle-radius': 9,
      'circle-stroke-width': 3,
      'circle-stroke-color': '#ffffff',
    },
  });
}

const MapPage: React.FC = () => {
  const { filteredCameras, cameras, cameraLocations, filteredEvents, openCameraDetails } = useArsas();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const popupRef = useRef<Popup | null>(null);
  const [loadError, setLoadError] = useState(false);

  const eventCounts = useMemo(() => {
    const counts = new Map<string, number>();
    filteredEvents.forEach((e) => counts.set(e.cameraId, (counts.get(e.cameraId) ?? 0) + 1));
    return counts;
  }, [filteredEvents]);

  const geojson = useMemo(() => toGeoJson(filteredCameras, cameraLocations), [filteredCameras, cameraLocations]);

  // Latest values for map event handlers, which are registered once.
  const latest = useRef({ geojson, cameras, cameraLocations, eventCounts, openCameraDetails });
  latest.current = { geojson, cameras, cameraLocations, eventCounts, openCameraDetails };

  const openPopup = (cameraId: string) => {
    const map = mapRef.current;
    const { cameras: cams, cameraLocations: locs, eventCounts: counts, openCameraDetails: open } = latest.current;
    const cam = cams.find((c) => c.id === cameraId);
    const loc = cam && locs.find((l) => l.id === cam.locationId);
    if (!map || !cam || !loc) return;
    popupRef.current?.remove();
    const popup = new Popup({ offset: 14, maxWidth: '300px' })
      .setLngLat([loc.longitude, loc.latitude])
      .setDOMContent(
        createPopupContent(cam, loc, counts.get(cam.id) ?? 0, () => {
          popup.remove();
          open(cam.id);
        }),
      )
      .addTo(map);
    popupRef.current = popup;
  };
  const openPopupRef = useRef(openPopup);
  openPopupRef.current = openPopup;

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
      addCameraLayers(map, latest.current.geojson);
    });

    // Select a group: zoom in until it splits.
    map.on('click', 'camera-groups', async (e: MapLayerMouseEvent) => {
      const feature = e.features?.[0];
      if (!feature || feature.geometry.type !== 'Point') return;
      const clusterId = feature.properties?.cluster_id as number;
      const source = map.getSource<GeoJSONSource>(SOURCE_ID);
      if (!source) return;
      const zoom = await source.getClusterExpansionZoom(clusterId);
      map.easeTo({ center: feature.geometry.coordinates as [number, number], zoom });
    });

    // Select a camera: show its details popup.
    map.on('click', 'camera-points', (e: MapLayerMouseEvent) => {
      const cameraId = e.features?.[0]?.properties?.cameraId as string | undefined;
      if (cameraId) openPopupRef.current(cameraId);
    });

    (['camera-groups', 'camera-points'] as const).forEach((layer) => {
      map.on('mouseenter', layer, () => (map.getCanvas().style.cursor = 'pointer'));
      map.on('mouseleave', layer, () => (map.getCanvas().style.cursor = ''));
    });

    // Show the message only if the map itself fails (style or worker), not for a single tile.
    map.on('error', (e) => {
      const isTileError = 'sourceId' in e && Boolean((e as { sourceId?: string }).sourceId);
      if (!loaded && !isTileError) setLoadError(true);
    });
    mapRef.current = map;

    return () => {
      popupRef.current?.remove();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Refresh camera data when cameras, statuses or filters change.
  useEffect(() => {
    mapRef.current?.getSource<GeoJSONSource>(SOURCE_ID)?.setData(geojson);
  }, [geojson]);

  const showOnMap = (cam: Camera) => {
    const map = mapRef.current;
    const loc = cameraLocations.find((l) => l.id === cam.locationId);
    if (!map || !loc) return;
    // Zoom past the clustering level so the camera is shown on its own.
    map.flyTo({ center: [loc.longitude, loc.latitude], zoom: Math.max(map.getZoom(), CLUSTER_MAX_ZOOM + 1) });
    openPopup(cam.id);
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
        description={`${filteredCameras.length} of ${cameras.length} cameras shown. Select a camera or a numbered group.`}
        actions={<FiltersButton />}
      />

      <div className="flex min-h-0 flex-1 flex-col gap-4 p-6 lg:flex-row">
        {/* Camera list, grouped by area */}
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
            <div className="flex-1 overflow-y-auto">
              {JAKARTA_AREAS.map((area) => {
                const inArea = filteredCameras.filter(
                  (c) => cameraLocations.find((l) => l.id === c.locationId)?.area === area,
                );
                if (inArea.length === 0) return null;
                return (
                  <section key={area}>
                    <h3 className="sticky top-0 border-b border-slate-200 bg-slate-50 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-slate-600">
                      {area} ({inArea.length})
                    </h3>
                    <ul className="divide-y divide-slate-200">
                      {inArea.map((cam) => {
                        const loc = cameraLocations.find((l) => l.id === cam.locationId);
                        return (
                          <li key={cam.id}>
                            <button
                              type="button"
                              onClick={() => showOnMap(cam)}
                              className="w-full px-4 py-3 text-left hover:bg-slate-50"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="truncate text-sm font-medium text-slate-900">
                                  {cam.cameraName}
                                </span>
                                <StatusBadge status={cam.status} />
                              </div>
                              <div className="mt-0.5 truncate text-sm text-slate-600">{loc?.locationName}</div>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                );
              })}
            </div>
          )}
        </Card>

        {/* Map */}
        <Card className="relative min-h-[420px] flex-1 overflow-hidden">
          {/* MapLibre sets position: relative on its container, so the absolute sizing lives on a wrapper. */}
          <div className="absolute inset-0">
            <div ref={containerRef} className="h-full w-full" />
          </div>

          {/* Legend */}
          <div className="absolute top-3 left-3 max-w-[15rem] rounded-md border border-slate-200 bg-white/95 px-3 py-2 text-sm shadow-sm">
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
            <div className="mt-2 flex items-start gap-2 border-t border-slate-200 pt-2 text-slate-700">
              <span
                className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
                style={{ backgroundColor: NAVY }}
              >
                3
              </span>
              <span>
                Group of cameras. A red or amber ring means one of them has a problem. Select to zoom in.
              </span>
            </div>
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
