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
import type { FilterSpecification } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { useArsas } from '../../context/ArsasContext';
import { MAP_CENTER, MAP_ZOOM } from '../../config/app';
import { Search, X } from 'lucide-react';
import { Camera, CameraLocation, CameraStatus, JAKARTA_AREAS, JakartaArea } from '../../types/arsas';
import { getStatusStyles } from '../../utils/formatters';
import { FiltersButton } from '../panels/FiltersPanel';
import { Card, EmptyState, PageHeader, StatusBadge, inputClass } from '../ui';
import { cameraStatusToUi } from '../../data/mappings';

const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';
const SOURCE_ID = 'cameras';
const NAVY = '#1e3a5f';
/** Above this zoom level cameras are always shown individually. */
const CLUSTER_MAX_ZOOM = 14;
/** From this zoom level single cameras get an ID label. */
const LABEL_MIN_ZOOM = 12;
/** Most cameras listed in the hover card of a group. */
const HOVER_LIST_MAX = 8;
const STATUS_ORDER: CameraStatus[] = ['online', 'maintenance', 'offline'];

// MapLibre looks for its worker next to its own file, which is not where Vite puts it.
// Point it at the worker file explicitly so tiles can be processed.
setWorkerUrl(maplibreWorkerUrl);

type CameraFeatureProps = { cameraId: number; label: string; name: string; status: CameraStatus };
type CameraFeatureCollection = GeoJSON.FeatureCollection<GeoJSON.Point, CameraFeatureProps>;

/** Map position [lng, lat]: the camera's own coordinates, else its location's. */
function cameraPosition(cam: Camera, loc: CameraLocation | undefined): [number, number] | null {
  const lng = cam.longitude ?? loc?.longitude ?? null;
  const lat = cam.latitude ?? loc?.latitude ?? null;
  return lng != null && lat != null ? [lng, lat] : null;
}

/** Short map label: the first word of camera_name ("CAM-01 JORR Pondok Pinang" -> "CAM-01"). */
const shortCameraLabel = (cameraName: string) => cameraName.split(/\s+/)[0] ?? cameraName;

function toGeoJson(cameras: Camera[], locations: CameraLocation[]): CameraFeatureCollection {
  const byId = new Map(locations.map((l) => [l.locationId, l]));
  return {
    type: 'FeatureCollection',
    features: cameras.flatMap((cam) => {
      const loc = cam.locationId != null ? byId.get(cam.locationId) : undefined;
      const position = cameraPosition(cam, loc);
      if (!loc || !position) return [];
      return [
        {
          type: 'Feature' as const,
          geometry: { type: 'Point' as const, coordinates: position },
          properties: {
            cameraId: cam.cameraId,
            label: shortCameraLabel(cam.cameraName),
            name: cam.cameraName,
            status: cameraStatusToUi(cam.cameraStatus),
          },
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
  const status = getStatusStyles(cameraStatusToUi(cam.cameraStatus));
  const root = document.createElement('div');
  root.style.minWidth = '220px';

  const title = document.createElement('div');
  title.textContent = cam.cameraName;
  title.style.cssText = 'font-weight:600;font-size:14px;color:#0f172a;';
  root.appendChild(title);

  const place = document.createElement('div');
  place.textContent = loc.area ? `${loc.locationName} (${loc.area})` : loc.locationName;
  place.style.cssText = 'font-size:14px;color:#475569;margin-top:2px;';
  root.appendChild(place);

  const rows: Array<[string, string]> = [
    ['Status', status.label],
    ['Type', loc.locationType ?? '—'],
    ['Speed limit', `${cam.speedLimitKmh ?? '—'} km/h`],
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

/** Hover card for a group of cameras: the cameras in it, with status dots. */
function createGroupContent(cams: CameraFeatureProps[], total: number) {
  const root = document.createElement('div');
  root.style.cssText = 'min-width:200px;font-size:13px;color:#334155;';
  const title = document.createElement('div');
  title.textContent = `${total} cameras in this group`;
  title.style.cssText = 'font-weight:600;color:#0f172a;margin-bottom:4px;';
  root.appendChild(title);
  [...cams]
    .sort((a, b) => a.cameraId - b.cameraId)
    .forEach((c) => {
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;align-items:center;gap:6px;padding:1px 0;white-space:nowrap;';
      const dot = document.createElement('span');
      dot.style.cssText = `width:8px;height:8px;border-radius:50%;flex-shrink:0;background:${getStatusStyles(c.status).hex};`;
      dot.title = getStatusStyles(c.status).label;
      const label = document.createElement('span');
      label.textContent = c.name;
      row.append(dot, label);
      root.appendChild(row);
    });
  if (total > cams.length) {
    const more = document.createElement('div');
    more.textContent = `and ${total - cams.length} more. Select the group to zoom in.`;
    more.style.cssText = 'margin-top:4px;color:#64748b;';
    root.appendChild(more);
  } else {
    const hint = document.createElement('div');
    hint.textContent = 'Select the group to zoom in.';
    hint.style.cssText = 'margin-top:4px;color:#64748b;';
    root.appendChild(hint);
  }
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

  // Ring around the camera chosen in the list or on the map.
  map.addLayer({
    id: 'camera-selected',
    type: 'circle',
    source: SOURCE_ID,
    filter: selectedFilter(null),
    paint: {
      'circle-radius': 17,
      'circle-color': 'rgba(30, 58, 95, 0.15)',
      'circle-stroke-width': 3,
      'circle-stroke-color': NAVY,
    },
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

  // Camera ID under each single camera once zoomed in.
  map.addLayer({
    id: 'camera-labels',
    type: 'symbol',
    source: SOURCE_ID,
    minzoom: LABEL_MIN_ZOOM,
    filter: ['!', ['has', 'point_count']],
    layout: {
      'text-field': ['get', 'label'],
      'text-font': ['Noto Sans Bold'],
      'text-size': 12,
      'text-anchor': 'top',
      'text-offset': [0, 1.1],
    },
    paint: { 'text-color': '#0f172a', 'text-halo-color': '#ffffff', 'text-halo-width': 2 },
  });
}

/** Layer filter for the selection ring: only the chosen single camera. */
const selectedFilter = (cameraId: number | null): FilterSpecification => [
  'all',
  ['!', ['has', 'point_count']],
  ['==', ['get', 'cameraId'], cameraId ?? -1],
];

const MapPage: React.FC = () => {
  const { filteredCameras, cameras, cameraLocations, filteredEvents, openCameraDetails } = useArsas();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const popupRef = useRef<Popup | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [query, setQuery] = useState('');
  const [areaFilter, setAreaFilter] = useState<JakartaArea | ''>('');
  const [statusFilter, setStatusFilter] = useState<CameraStatus | ''>('');
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const locationById = useMemo(() => new Map(cameraLocations.map((l) => [l.locationId, l])), [cameraLocations]);

  /** Cameras after the page filters (search, area) but before the status filter, for the status counts. */
  const searched = useMemo(() => {
    const q = query.trim().toLowerCase();
    return filteredCameras.filter((cam) => {
      const loc = cam.locationId != null ? locationById.get(cam.locationId) : undefined;
      if (areaFilter && loc?.area !== areaFilter) return false;
      if (!q) return true;
      return [String(cam.cameraId), cam.cameraName, loc?.locationName ?? '', loc?.locationDescription ?? ''].some((v) =>
        v.toLowerCase().includes(q),
      );
    });
  }, [filteredCameras, locationById, query, areaFilter]);

  const panelCameras = useMemo(
    () => (statusFilter ? searched.filter((c) => cameraStatusToUi(c.cameraStatus) === statusFilter) : searched),
    [searched, statusFilter],
  );

  const statusCounts = useMemo(() => {
    const c: Record<CameraStatus, number> = { online: 0, maintenance: 0, offline: 0 };
    searched.forEach((cam) => (c[cameraStatusToUi(cam.cameraStatus)] += 1));
    return c;
  }, [searched]);

  const panelFiltered = query !== '' || areaFilter !== '' || statusFilter !== '';
  const clearPanelFilters = () => {
    setQuery('');
    setAreaFilter('');
    setStatusFilter('');
  };

  const eventCounts = useMemo(() => {
    const counts = new Map<number, number>();
    filteredEvents.forEach((e) => counts.set(e.cameraId, (counts.get(e.cameraId) ?? 0) + 1));
    return counts;
  }, [filteredEvents]);

  // The map shows the same cameras as the list.
  const geojson = useMemo(() => toGeoJson(panelCameras, cameraLocations), [panelCameras, cameraLocations]);
  // A camera filtered out of the list is no longer highlighted.
  const activeSelectedId =
    selectedId != null && panelCameras.some((c) => c.cameraId === selectedId) ? selectedId : null;

  // Latest values for map event handlers, which are registered once.
  const latest = useRef({ geojson, cameras, cameraLocations, eventCounts, openCameraDetails, activeSelectedId });
  latest.current = { geojson, cameras, cameraLocations, eventCounts, openCameraDetails, activeSelectedId };

  const openPopup = (cameraId: number) => {
    const map = mapRef.current;
    const { cameras: cams, cameraLocations: locs, eventCounts: counts, openCameraDetails: open } = latest.current;
    const cam = cams.find((c) => c.cameraId === cameraId);
    const loc = cam && locs.find((l) => l.locationId === cam.locationId);
    const position = cam && cameraPosition(cam, loc);
    if (!map || !cam || !loc || !position) return;
    popupRef.current?.remove();
    setSelectedId(cam.cameraId);
    const popup = new Popup({ offset: 14, maxWidth: '300px' })
      .setLngLat(position)
      .setDOMContent(
        createPopupContent(cam, loc, counts.get(cam.cameraId) ?? 0, () => {
          popup.remove();
          open(cam.cameraId);
        }),
      )
      .addTo(map);
    // Closing the details clears the highlight, unless another camera was chosen meanwhile.
    popup.on('close', () => {
      if (popupRef.current === popup) {
        popupRef.current = null;
        setSelectedId(null);
      }
    });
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
      map.setFilter('camera-selected', selectedFilter(latest.current.activeSelectedId));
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
      const cameraId = e.features?.[0]?.properties?.cameraId as number | undefined;
      if (cameraId != null) openPopupRef.current(cameraId);
    });

    // Hover a group: list the cameras in it.
    const hoverPopup = new Popup({ closeButton: false, closeOnClick: false, offset: 22, maxWidth: '320px' });
    let hoveredCluster: number | null = null;
    map.on('mousemove', 'camera-groups', async (e: MapLayerMouseEvent) => {
      const feature = e.features?.[0];
      if (!feature || feature.geometry.type !== 'Point') return;
      const clusterId = feature.properties?.cluster_id as number;
      if (clusterId === hoveredCluster) return;
      hoveredCluster = clusterId;
      const total = feature.properties?.point_count as number;
      const coords = feature.geometry.coordinates as [number, number];
      const source = map.getSource<GeoJSONSource>(SOURCE_ID);
      if (!source) return;
      try {
        const leaves = await source.getClusterLeaves(clusterId, HOVER_LIST_MAX, 0);
        if (hoveredCluster !== clusterId) return; // The pointer moved on meanwhile.
        const cams = leaves.map((f) => f.properties as CameraFeatureProps);
        hoverPopup.setLngLat(coords).setDOMContent(createGroupContent(cams, total)).addTo(map);
      } catch {
        // The group no longer exists (data or zoom changed); nothing to show.
      }
    });
    const hideHover = () => {
      hoveredCluster = null;
      hoverPopup.remove();
    };
    map.on('mouseleave', 'camera-groups', hideHover);
    map.on('movestart', hideHover);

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

  // Move the highlight ring to the chosen camera.
  useEffect(() => {
    const map = mapRef.current;
    if (map?.getLayer('camera-selected')) map.setFilter('camera-selected', selectedFilter(activeSelectedId));
    if (!activeSelectedId) popupRef.current?.remove();
  }, [activeSelectedId]);

  const showOnMap = (cam: Camera) => {
    const map = mapRef.current;
    const loc = cameraLocations.find((l) => l.locationId === cam.locationId);
    const position = cameraPosition(cam, loc);
    if (!map || !position) return;
    // Zoom past the clustering level so the camera is shown on its own.
    map.flyTo({ center: position, zoom: Math.max(map.getZoom(), CLUSTER_MAX_ZOOM + 1) });
    openPopup(cam.cameraId);
  };

  const showAll = () => {
    const map = mapRef.current;
    const positions = panelCameras
      .map((c) => cameraPosition(c, cameraLocations.find((l) => l.locationId === c.locationId)))
      .filter((p): p is [number, number] => p !== null);
    if (!map || positions.length === 0) return;
    const bounds = new LngLatBounds();
    positions.forEach((p) => bounds.extend(p));
    map.fitBounds(bounds, { padding: 60, maxZoom: 14 });
  };

  return (
    <div className="flex h-full flex-col">
      <PageHeader
        title="Map"
        description={`${filteredCameras.length} of ${cameras.length} cameras shown. Select a camera in the list or on the map.`}
        actions={<FiltersButton />}
      />

      <div className="flex min-h-0 flex-1 flex-col gap-4 p-6 lg:flex-row">
        {/* Camera list with search and filters, grouped by area */}
        <Card className="flex max-h-[28rem] flex-col lg:max-h-none lg:w-80 lg:shrink-0">
          <div className="space-y-3 border-b border-slate-200 px-4 py-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                Cameras{' '}
                <span className="font-normal text-slate-500" aria-live="polite">
                  ({panelCameras.length} of {filteredCameras.length})
                </span>
              </h2>
              <button type="button" onClick={showAll} className="text-sm text-navy-700 hover:underline">
                Fit on map
              </button>
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search ID, name or street"
                aria-label="Search cameras by ID, name or street"
                className={`${inputClass} pl-9`}
              />
            </div>
            <select
              value={areaFilter}
              onChange={(e) => setAreaFilter(e.target.value as JakartaArea | '')}
              aria-label="Area"
              className={inputClass}
            >
              <option value="">All areas</option>
              {JAKARTA_AREAS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
            <div role="group" aria-label="Status" className="flex flex-wrap gap-1.5">
              {(['', ...STATUS_ORDER] as Array<CameraStatus | ''>).map((st) => {
                const active = statusFilter === st;
                const label = st ? getStatusStyles(st).label.replace('Under maintenance', 'Maintenance') : 'All';
                const count = st ? statusCounts[st] : searched.length;
                return (
                  <button
                    key={st || 'all'}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setStatusFilter(st)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-600 ${
                      active
                        ? 'border-navy-700 bg-navy-700 text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {st && (
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: getStatusStyles(st).hex }}
                        aria-hidden
                      />
                    )}
                    {label} <span className="tabular-nums opacity-80">{count}</span>
                  </button>
                );
              })}
              {panelFiltered && (
                <button
                  type="button"
                  onClick={clearPanelFilters}
                  className="inline-flex items-center gap-1 px-1.5 text-xs text-navy-700 hover:underline"
                >
                  <X className="h-3.5 w-3.5" aria-hidden /> Clear
                </button>
              )}
            </div>
          </div>
          {panelCameras.length === 0 ? (
            <EmptyState
              title="No cameras found"
              description={panelFiltered ? 'Try a different search or clear the filters.' : 'No cameras match the filters.'}
            />
          ) : (
            <div className="flex-1 overflow-y-auto">
              {JAKARTA_AREAS.map((area) => {
                const inArea = panelCameras.filter((c) => c.locationId != null && locationById.get(c.locationId)?.area === area);
                if (inArea.length === 0) return null;
                return (
                  <section key={area}>
                    <h3 className="sticky top-0 border-b border-slate-200 bg-slate-50 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-slate-600">
                      {area} ({inArea.length})
                    </h3>
                    <ul className="divide-y divide-slate-200">
                      {inArea.map((cam) => {
                        const loc = cam.locationId != null ? locationById.get(cam.locationId) : undefined;
                        const isSelected = cam.cameraId === activeSelectedId;
                        return (
                          <li key={cam.cameraId}>
                            <button
                              type="button"
                              onClick={() => showOnMap(cam)}
                              aria-current={isSelected ? 'true' : undefined}
                              className={`w-full border-l-4 px-4 py-3 text-left ${
                                isSelected ? 'border-navy-700 bg-navy-50' : 'border-transparent hover:bg-slate-50'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="truncate text-sm font-medium text-slate-900">
                                  {cam.cameraName}
                                </span>
                                <StatusBadge status={cameraStatusToUi(cam.cameraStatus)} />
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
          <div className="absolute top-3 left-3 w-60 rounded-md border border-slate-200 bg-white/95 px-3 py-2 text-sm text-slate-700 shadow-sm">
            <div className="mb-1 font-medium text-slate-900">Legend</div>
            {(
              [
                ['online', 'Online'],
                ['maintenance', 'Under maintenance'],
                ['offline', 'Offline'],
              ] as const
            ).map(([s, text]) => (
              <div key={s} className="flex items-center gap-2">
                <span
                  className="h-3 w-3 shrink-0 rounded-full border-2 border-white shadow"
                  style={{ backgroundColor: getStatusStyles(s).hex }}
                  aria-hidden
                />
                {text}
              </div>
            ))}
            <div className="mt-2 space-y-1.5 border-t border-slate-200 pt-2">
              <div className="flex items-start gap-2">
                <span
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-white text-[11px] font-bold text-white shadow"
                  style={{ backgroundColor: NAVY }}
                  aria-hidden
                >
                  3
                </span>
                <span>Group: the number is how many cameras are in it. Hover to list them.</span>
              </div>
              <div className="flex items-start gap-2">
                <span
                  className="h-5 w-5 shrink-0 rounded-full border-[3px]"
                  style={{ backgroundColor: NAVY, borderColor: getStatusStyles('offline').hex }}
                  aria-hidden
                />
                <span>Red ring: at least one camera in the group is offline.</span>
              </div>
              <div className="flex items-start gap-2">
                <span
                  className="h-5 w-5 shrink-0 rounded-full border-[3px]"
                  style={{ backgroundColor: NAVY, borderColor: getStatusStyles('maintenance').hex }}
                  aria-hidden
                />
                <span>Amber ring: one is under maintenance (none offline).</span>
              </div>
              <div className="text-xs text-slate-500">Zoom in to see camera IDs.</div>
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
