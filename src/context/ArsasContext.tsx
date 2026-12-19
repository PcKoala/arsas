import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import * as api from '../data/api';
import {
  cameraStatusToDb,
  isSessionRunning,
  maintenanceStatusToDb,
  severityToUi,
} from '../data/mappings';
import { ROLE_DESCRIPTIONS, isFreshSignIn } from '../auth/auth';
import { LoadErrorScreen, LoadingScreen } from '../components/auth/StatusScreens';
import { INITIAL_SEEK_MS, TIMELINE_END_MS, TIMELINE_START_MS } from '../config/app';
import {
  Camera,
  CameraLocation,
  CameraMaintenance,
  CameraStatus,
  DetectionMedia,
  EVENT_TYPE_NAMES,
  EventSeverity,
  EventType,
  EventsTab,
  JAKARTA_AREAS,
  JakartaArea,
  MaintenanceStatus,
  NavView,
  OPERATOR_SETTINGS_TABS,
  SettingsTab,
  SimulatorSession,
  ToastMessage,
  TrafficEvent,
  UserProfile,
  UserRole,
  Vehicle,
  VehicleDetection,
  VehicleType,
} from '../types/arsas';
import { cameraShortName, formatTimeHms, toWibIso } from '../utils/formatters';

interface ArsasContextValue {
  // Auth & RBAC
  /** True right after a successful sign-in until the intro has played (never after a refresh). */
  showIntro: boolean;
  dismissIntro: () => void;
  /** The signed-in user; name and role come from public.profiles. */
  currentUser: UserProfile;
  logout: () => void;

  // Navigation
  activeView: NavView;
  setActiveView: (view: NavView) => void;
  eventsTab: EventsTab;
  setEventsTab: (tab: EventsTab) => void;
  settingsTab: SettingsTab;
  /** Opens Settings on the given tab (falls back to an allowed tab for the role). */
  openSettings: (tab: SettingsTab) => void;
  setSettingsTab: (tab: SettingsTab) => void;
  canAccessSettingsTab: (tab: SettingsTab) => boolean;

  // Slide-over panels
  isFiltersOpen: boolean;
  setFiltersOpen: (open: boolean) => void;
  isCameraPanelOpen: boolean;
  setCameraPanelOpen: (open: boolean) => void;
  /** Focus a camera and open its details panel. With a timestamp, playback jumps to it. */
  openCameraDetails: (cameraId: number, timestampIso?: string) => void;

  // Data (DB-shaped, loaded through src/data/api.ts)
  cameraLocations: CameraLocation[];
  cameras: Camera[];
  vehicleTypes: VehicleType[];
  vehicles: Vehicle[];
  eventTypes: EventType[];
  vehicleDetections: VehicleDetection[];
  detectionMedia: DetectionMedia[];
  trafficEvents: TrafficEvent[];
  simulatorSessions: SimulatorSession[];
  cameraMaintenance: CameraMaintenance[];

  // Lookups
  /** camera_name of a camera, for display ("Unknown camera" if it no longer exists). */
  getCameraName: (cameraId: number) => string;
  /** Detections, events and maintenance records of a camera; any of them blocks deleting it. */
  getCameraUsage: (cameraId: number) => api.CameraUsage;
  /** Plate of a detection: vehicles.simulated_identifier via vehicle_id. */
  getPlate: (detection: VehicleDetection) => string;
  getVehicle: (vehicleId: number | null) => Vehicle | undefined;
  getEventType: (event: TrafficEvent) => EventType | undefined;
  /** UI severity of an event's type ('info' if the type is unknown). */
  getEventSeverity: (event: TrafficEvent) => EventSeverity;
  getMediaForDetection: (detectionId: number) => DetectionMedia[];

  // Admin CRUD
  addLocation: (loc: api.CameraLocationInput) => void;
  updateLocation: (loc: CameraLocation) => void;
  deleteLocation: (id: number) => void;

  addCamera: (cam: api.CameraInput) => void;
  updateCamera: (cam: Camera) => void;
  deleteCamera: (id: number) => void;

  addVehicleType: (vt: api.VehicleTypeInput) => void;
  updateVehicleType: (vt: VehicleType) => void;
  deleteVehicleType: (id: number) => void;

  addVehicle: (veh: api.VehicleInput) => void;
  updateVehicle: (veh: Vehicle) => void;
  deleteVehicle: (id: number) => void;

  addEventType: (et: api.EventTypeInput) => void;
  updateEventType: (et: EventType) => void;
  deleteEventType: (id: number) => void;

  // Operator & Admin Simulation / Maintenance
  activeSession: SimulatorSession | undefined;
  startSimulationSession: (sessionName: string) => void;
  stopSimulationSession: (sessionId: number) => void;
  injectSimulatedEvent: () => void;
  updateCameraStatus: (cameraId: number, status: CameraStatus) => void;
  addMaintenanceRecord: (record: api.MaintenanceInput) => void;
  updateMaintenanceStatus: (id: number, status: MaintenanceStatus) => void;

  // Filters
  selectedAreas: JakartaArea[];
  toggleAreaFilter: (area: JakartaArea) => void;
  selectAllAreas: () => void;
  clearAllAreas: () => void;
  /** Area of a camera, from its location. */
  getCameraArea: (cameraId: number) => JakartaArea | undefined;
  selectedCameraIds: number[];
  selectedEventTypeIds: number[];
  toggleCameraFilter: (id: number) => void;
  selectAllCameras: () => void;
  clearAllCameras: () => void;
  toggleEventTypeFilter: (id: number) => void;
  selectAllEventTypes: () => void;
  clearAllEventTypes: () => void;
  resetAllFilters: () => void;
  isEventTypeFilterActive: boolean;
  filteredEvents: TrafficEvent[];
  filteredDetections: VehicleDetection[];
  filteredCameras: Camera[];

  // Focus Cam & Seek
  focusedCameraId: number;
  focusedCamera: Camera | undefined;
  seekTimeMs: number;
  setSeekTimeMs: (ms: number) => void;
  isPlaying: boolean;
  setIsPlaying: (playing: boolean) => void;
  togglePlay: () => void;
  playbackSpeed: 1 | 2 | 4;
  setPlaybackSpeed: (speed: 1 | 2 | 4) => void;
  focusCamera: (cameraId: number, jumpToLatestEvent?: boolean) => void;
  jumpToEvent: (cameraId: number, timestampIso: string) => void;

  // Modals & Toasts
  isFullscreenModalOpen: boolean;
  setFullscreenModalOpen: (open: boolean) => void;
  evidenceDetectionId: number | null;
  setEvidenceDetectionId: (id: number | null) => void;
  toasts: ToastMessage[];
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  triggerSnapshot: (cameraId: number) => void;
}

const ArsasContext = createContext<ArsasContextValue | undefined>(undefined);

function isViewAllowedForRole(view: NavView, role: UserRole): boolean {
  if (view === 'settings') return role === 'Admin' || role === 'Operator';
  return true;
}

function isSettingsTabAllowed(tab: SettingsTab, role: UserRole): boolean {
  if (role === 'Admin') return true; // includes Users, which is Admin only
  if (role === 'Operator') return OPERATOR_SETTINGS_TABS.includes(tab);
  return false;
}

function defaultSettingsTab(role: UserRole): SettingsTab {
  return role === 'Admin' ? 'cameras' : 'simulation';
}

const byTimeDesc = <T,>(get: (row: T) => string) => (a: T, b: T) =>
  new Date(get(b)).getTime() - new Date(get(a)).getTime();

interface ArsasProviderProps {
  /** A user with a role (src/auth/AuthGate.tsx renders the provider only for them). */
  user: UserProfile;
  /** Signs out; an optional message is shown on the login screen. */
  onSignOut: (message?: string) => void;
  children: React.ReactNode;
}

export const ArsasProvider: React.FC<ArsasProviderProps> = ({ user: currentUser, onSignOut, children }) => {
  // The intro and welcome toast play after a sign-in from the login screen, not after a reload.
  const [showIntro, setShowIntro] = useState(isFreshSignIn);
  const dismissIntro = useCallback(() => setShowIntro(false), []);
  const [activeView, setActiveViewState] = useState<NavView>('overview');
  const [eventsTab, setEventsTab] = useState<EventsTab>('log');
  const [settingsTab, setSettingsTabState] = useState<SettingsTab>(() => defaultSettingsTab(currentUser.role));
  const [isFiltersOpen, setFiltersOpen] = useState(false);
  const [isCameraPanelOpen, setCameraPanelOpen] = useState(false);

  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [cameraLocations, setCameraLocations] = useState<CameraLocation[]>([]);
  const [cameras, setCameras] = useState<Camera[]>([]);
  const [vehicleTypes, setVehicleTypes] = useState<VehicleType[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [eventTypes, setEventTypes] = useState<EventType[]>([]);
  const [vehicleDetections, setVehicleDetections] = useState<VehicleDetection[]>([]);
  const [detectionMedia, setDetectionMedia] = useState<DetectionMedia[]>([]);
  const [trafficEvents, setTrafficEvents] = useState<TrafficEvent[]>([]);
  const [simulatorSessions, setSimulatorSessions] = useState<SimulatorSession[]>([]);
  const [cameraMaintenance, setCameraMaintenance] = useState<CameraMaintenance[]>([]);

  const [selectedAreas, setSelectedAreas] = useState<JakartaArea[]>([...JAKARTA_AREAS]);
  const [selectedCameraIds, setSelectedCameraIds] = useState<number[]>([]);
  const [selectedEventTypeIds, setSelectedEventTypeIds] = useState<number[]>([]);

  const [focusedCameraId, setFocusedCameraId] = useState<number>(0);
  const [seekTimeMs, setSeekTimeMsState] = useState<number>(INITIAL_SEEK_MS);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<1 | 2 | 4>(1);

  const [isFullscreenModalOpen, setFullscreenModalOpen] = useState<boolean>(false);
  const [evidenceDetectionId, setEvidenceDetectionId] = useState<number | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { ...toast, id }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 4200);
    },
    [dismissToast],
  );

  // ---------------------------------------------------------------------------
  // Loading & refreshing through the data layer
  // ---------------------------------------------------------------------------

  const refresh = useMemo(
    () => ({
      locations: async () => setCameraLocations(await api.getCameraLocations()),
      cameras: async () => setCameras(await api.getCameras()),
      vehicleTypes: async () => setVehicleTypes(await api.getVehicleTypes()),
      vehicles: async () => setVehicles(await api.getVehicles()),
      eventTypes: async () => setEventTypes(await api.getEventTypes()),
      detections: async () => setVehicleDetections(await api.getDetections()),
      media: async () => setDetectionMedia(await api.getDetectionMedia()),
      events: async () => setTrafficEvents(await api.getEvents()),
      sessions: async () => setSimulatorSessions(await api.getSessions()),
      maintenance: async () => setCameraMaintenance(await api.getMaintenance()),
    }),
    [],
  );

  useEffect(() => {
    let cancelled = false;
    setLoadError(null);
    void (async () => {
      let results;
      try {
        results = await Promise.all([
        api.getCameraLocations(),
        api.getCameras(),
        api.getVehicleTypes(),
        api.getVehicles(),
        api.getEventTypes(),
        api.getDetections(),
        api.getDetectionMedia(),
        api.getEvents(),
        api.getSessions(),
        api.getMaintenance(),
        ]);
      } catch (err) {
        if (cancelled) return;
        if (err instanceof api.DataError && err.kind === 'session') {
          onSignOut(err.message);
          return;
        }
        setLoadError(err instanceof Error ? err.message : String(err));
        return;
      }
      if (cancelled) return;
      const [locs, cams, vts, vehs, ets, dets, media, evs, sessions, maint] = results;
      setCameraLocations(locs);
      setCameras(cams);
      setVehicleTypes(vts);
      setVehicles(vehs);
      setEventTypes(ets);
      setVehicleDetections(dets);
      setDetectionMedia(media);
      setTrafficEvents(evs);
      setSimulatorSessions(sessions);
      setCameraMaintenance(maint);
      setSelectedCameraIds(cams.map((c) => c.cameraId));
      setSelectedEventTypeIds(ets.map((t) => t.eventTypeId));
      setFocusedCameraId(cams[0]?.cameraId ?? 0);
      setIsLoaded(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [loadAttempt, onSignOut]);

  /** Runs a data-layer call; a DataError becomes a warning toast. Returns false on failure. */
  const run = useCallback(
    async (failTitle: string, action: () => Promise<unknown>): Promise<boolean> => {
      try {
        await action();
        return true;
      } catch (err) {
        if (err instanceof api.DataError && err.kind === 'session') {
          onSignOut(err.message);
          return false;
        }
        addToast({
          title: failTitle,
          description: err instanceof Error ? err.message : String(err),
          variant: 'warning',
        });
        return false;
      }
    },
    [addToast, onSignOut],
  );

  // ---------------------------------------------------------------------------
  // Lookups
  // ---------------------------------------------------------------------------

  const vehicleById = useMemo(() => new Map(vehicles.map((v) => [v.vehicleId, v])), [vehicles]);
  const eventTypeById = useMemo(() => new Map(eventTypes.map((t) => [t.eventTypeId, t])), [eventTypes]);
  const eventTypeByName = useMemo(() => new Map(eventTypes.map((t) => [t.typeName, t])), [eventTypes]);
  const mediaByDetection = useMemo(() => {
    const map = new Map<number, DetectionMedia[]>();
    detectionMedia.forEach((m) => map.set(m.detectionId, [...(map.get(m.detectionId) ?? []), m]));
    return map;
  }, [detectionMedia]);

  const cameraById = useMemo(() => new Map(cameras.map((c) => [c.cameraId, c])), [cameras]);
  const getCameraName = useCallback(
    (cameraId: number) => cameraById.get(cameraId)?.cameraName ?? 'Unknown camera',
    [cameraById],
  );
  const getCameraUsage = useCallback(
    (cameraId: number): api.CameraUsage => ({
      detections: vehicleDetections.filter((d) => d.cameraId === cameraId).length,
      events: trafficEvents.filter((e) => e.cameraId === cameraId).length,
      maintenance: cameraMaintenance.filter((m) => m.cameraId === cameraId).length,
    }),
    [vehicleDetections, trafficEvents, cameraMaintenance],
  );

  const getVehicle = useCallback(
    (vehicleId: number | null) => (vehicleId == null ? undefined : vehicleById.get(vehicleId)),
    [vehicleById],
  );
  const getPlate = useCallback(
    (det: VehicleDetection) => getVehicle(det.vehicleId)?.simulatedIdentifier ?? '—',
    [getVehicle],
  );
  const getEventType = useCallback(
    (ev: TrafficEvent) =>
      (ev.eventTypeId != null ? eventTypeById.get(ev.eventTypeId) : undefined) ?? eventTypeByName.get(ev.eventType),
    [eventTypeById, eventTypeByName],
  );
  const getEventSeverity = useCallback(
    (ev: TrafficEvent): EventSeverity => {
      const et = getEventType(ev);
      return et ? severityToUi(et.severity) : 'info';
    },
    [getEventType],
  );
  const getMediaForDetection = useCallback(
    (detectionId: number) => mediaByDetection.get(detectionId) ?? [],
    [mediaByDetection],
  );

  // ---------------------------------------------------------------------------
  // Auth & navigation
  // ---------------------------------------------------------------------------

  // Welcome toast once per sign-in (StrictMode runs effects twice in development).
  const welcomed = useRef(false);
  useEffect(() => {
    if (!showIntro || welcomed.current) return;
    welcomed.current = true;
    addToast({
      title: `Signed in as ${currentUser.name} (${currentUser.role})`,
      description: ROLE_DESCRIPTIONS[currentUser.role],
      variant: 'info',
    });
  }, [showIntro, currentUser, addToast]);

  const logout = useCallback(() => {
    setIsPlaying(false);
    onSignOut();
  }, [onSignOut]);

  const setActiveView = useCallback(
    (view: NavView) => {
      if (!isViewAllowedForRole(view, currentUser.role)) {
        addToast({
          title: 'Not available',
          description: `Your role (${currentUser.role}) does not have access to this page.`,
          variant: 'warning',
        });
        return;
      }
      setActiveViewState(view);
    },
    [currentUser.role, addToast],
  );

  const canAccessSettingsTab = useCallback(
    (tab: SettingsTab) => isSettingsTabAllowed(tab, currentUser.role),
    [currentUser.role],
  );

  const setSettingsTab = useCallback(
    (tab: SettingsTab) => {
      if (isSettingsTabAllowed(tab, currentUser.role)) setSettingsTabState(tab);
    },
    [currentUser.role],
  );

  const openSettings = useCallback(
    (tab: SettingsTab) => {
      if (!isViewAllowedForRole('settings', currentUser.role)) {
        setActiveView('settings'); // shows the "not available" message
        return;
      }
      setSettingsTabState(
        isSettingsTabAllowed(tab, currentUser.role) ? tab : defaultSettingsTab(currentUser.role),
      );
      setActiveViewState('settings');
    },
    [currentUser.role, setActiveView],
  );

  // ---------------------------------------------------------------------------
  // Playback
  // ---------------------------------------------------------------------------

  useEffect(() => {
    if (!isPlaying) return;
    const interval = window.setInterval(() => {
      setSeekTimeMsState((prev) => {
        // Advance 15 seconds per 250ms tick at 1x so scrubbing across 2-hour window is visibly active
        const step = 15_000 * playbackSpeed;
        const next = prev + step;
        if (next >= TIMELINE_END_MS) {
          return TIMELINE_START_MS;
        }
        return next;
      });
    }, 250);
    return () => window.clearInterval(interval);
  }, [isPlaying, playbackSpeed]);

  const setSeekTimeMs = useCallback((ms: number) => {
    const clamped = Math.max(TIMELINE_START_MS, Math.min(TIMELINE_END_MS, ms));
    setSeekTimeMsState(clamped);
  }, []);

  const togglePlay = useCallback(() => {
    setIsPlaying((prev) => !prev);
  }, []);

  // ---------------------------------------------------------------------------
  // Derived filtered collections
  // ---------------------------------------------------------------------------

  const isEventTypeFilterActive = selectedEventTypeIds.length < eventTypes.length;

  const cameraAreaById = useMemo(() => {
    const areaByLocation = new Map(cameraLocations.map((l) => [l.locationId, l.area]));
    return new Map(
      cameras.map((c) => [c.cameraId, c.locationId != null ? areaByLocation.get(c.locationId) : undefined]),
    );
  }, [cameras, cameraLocations]);

  const getCameraArea = useCallback(
    (cameraId: number) => cameraAreaById.get(cameraId),
    [cameraAreaById],
  );

  /** Cameras allowed by both the camera checklist and the area filter. */
  const allowedCameraIds = useMemo(() => {
    const ids = new Set<number>();
    selectedCameraIds.forEach((id) => {
      const area = cameraAreaById.get(id);
      // Cameras whose location has no area are only hidden when an area filter is active.
      if (area ? selectedAreas.includes(area) : selectedAreas.length === JAKARTA_AREAS.length) {
        ids.add(id);
      }
    });
    return ids;
  }, [selectedCameraIds, selectedAreas, cameraAreaById]);

  const filteredEvents = useMemo(() => {
    return trafficEvents
      .filter(
        (ev) =>
          allowedCameraIds.has(ev.cameraId) &&
          ev.eventTypeId != null &&
          selectedEventTypeIds.includes(ev.eventTypeId),
      )
      .sort(byTimeDesc((e) => e.eventTime));
  }, [trafficEvents, allowedCameraIds, selectedEventTypeIds]);

  const filteredDetections = useMemo(() => {
    const allowedDetectionIds = new Set(
      filteredEvents.map((e) => e.detectionId).filter((id): id is number => id != null),
    );
    return vehicleDetections
      .filter((det) => {
        if (!allowedCameraIds.has(det.cameraId)) return false;
        if (isEventTypeFilterActive) {
          return allowedDetectionIds.has(det.detectionId);
        }
        return true;
      })
      .sort(byTimeDesc((d) => d.detectionTime));
  }, [vehicleDetections, allowedCameraIds, isEventTypeFilterActive, filteredEvents]);

  const filteredCameras = useMemo(() => {
    const activeEventCamIds = new Set(filteredEvents.map((e) => e.cameraId));
    return cameras.filter((cam) => {
      if (!allowedCameraIds.has(cam.cameraId)) return false;
      if (isEventTypeFilterActive) {
        return activeEventCamIds.has(cam.cameraId);
      }
      return true;
    });
  }, [cameras, allowedCameraIds, isEventTypeFilterActive, filteredEvents]);

  const focusedCamera = useMemo(
    () => cameras.find((c) => c.cameraId === focusedCameraId) ?? cameras[0],
    [cameras, focusedCameraId],
  );

  // Filter actions
  const toggleAreaFilter = useCallback((area: JakartaArea) => {
    setSelectedAreas((prev) =>
      prev.includes(area) ? prev.filter((a) => a !== area) : [...prev, area],
    );
  }, []);
  const selectAllAreas = useCallback(() => setSelectedAreas([...JAKARTA_AREAS]), []);
  const clearAllAreas = useCallback(() => setSelectedAreas([]), []);

  const toggleCameraFilter = useCallback((id: number) => {
    setSelectedCameraIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }, []);

  const selectAllCameras = useCallback(() => {
    setSelectedCameraIds(cameras.map((c) => c.cameraId));
  }, [cameras]);

  const clearAllCameras = useCallback(() => {
    setSelectedCameraIds([]);
  }, []);

  const toggleEventTypeFilter = useCallback((id: number) => {
    setSelectedEventTypeIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }, []);

  const selectAllEventTypes = useCallback(() => {
    setSelectedEventTypeIds(eventTypes.map((et) => et.eventTypeId));
  }, [eventTypes]);

  const clearAllEventTypes = useCallback(() => {
    setSelectedEventTypeIds([]);
  }, []);

  const resetAllFilters = useCallback(() => {
    setSelectedAreas([...JAKARTA_AREAS]);
    setSelectedCameraIds(cameras.map((c) => c.cameraId));
    setSelectedEventTypeIds(eventTypes.map((et) => et.eventTypeId));
  }, [cameras, eventTypes]);

  // Focus & Jump actions
  const focusCamera = useCallback(
    (cameraId: number, jumpToLatestEvent = true) => {
      setFocusedCameraId(cameraId);
      if (jumpToLatestEvent) {
        const latestFiltered = filteredEvents.find((ev) => ev.cameraId === cameraId);
        const latestOverall = trafficEvents
          .filter((ev) => ev.cameraId === cameraId)
          .sort(byTimeDesc((e) => e.eventTime))[0];
        const target = latestFiltered ?? latestOverall;
        if (target) {
          setSeekTimeMs(new Date(target.eventTime).getTime());
        }
      }
    },
    [filteredEvents, trafficEvents, setSeekTimeMs],
  );

  const jumpToEvent = useCallback(
    (cameraId: number, timestampIso: string) => {
      setFocusedCameraId(cameraId);
      setSeekTimeMs(new Date(timestampIso).getTime());
    },
    [setSeekTimeMs],
  );

  const openCameraDetails = useCallback(
    (cameraId: number, timestampIso?: string) => {
      if (timestampIso) {
        jumpToEvent(cameraId, timestampIso);
      } else {
        focusCamera(cameraId, true);
      }
      setFiltersOpen(false);
      setCameraPanelOpen(true);
    },
    [jumpToEvent, focusCamera],
  );

  const triggerSnapshot = useCallback(
    (cameraId: number) => {
      const name = getCameraName(cameraId);
      const timeLabel = formatTimeHms(seekTimeMs).replace(/:/g, '');
      const filename = `ARSAS_${cameraShortName(name)}_${timeLabel}.png`;
      addToast({
        title: 'Snapshot saved',
        description: `${name} image saved as ${filename}`,
        variant: 'success',
      });
    },
    [getCameraName, seekTimeMs, addToast],
  );

  // ---------------------------------------------------------------------------
  // Admin CRUD
  // ---------------------------------------------------------------------------

  const addLocation = useCallback(
    (loc: api.CameraLocationInput) => {
      void run('Could not add location', async () => {
        await api.createCameraLocation(loc);
        await refresh.locations();
        addToast({ title: 'Location Added', description: loc.locationName, variant: 'success' });
      });
    },
    [run, refresh, addToast],
  );

  const updateLocation = useCallback(
    (loc: CameraLocation) => {
      void run('Could not update location', async () => {
        await api.updateCameraLocation(loc);
        await refresh.locations();
        addToast({ title: 'Location Updated', description: loc.locationName, variant: 'info' });
      });
    },
    [run, refresh, addToast],
  );

  const deleteLocation = useCallback(
    (id: number) => {
      const loc = cameraLocations.find((l) => l.locationId === id);
      void run('Cannot Delete Location', async () => {
        await api.deleteCameraLocation(id);
        await refresh.locations();
        addToast({ title: 'Location Removed', description: loc?.locationName, variant: 'info' });
      });
    },
    [cameraLocations, run, refresh, addToast],
  );

  const addCamera = useCallback(
    (cam: api.CameraInput) => {
      void run('Could not register camera', async () => {
        const created = await api.createCamera(cam);
        await refresh.cameras();
        setSelectedCameraIds((prev) => [...prev, created.cameraId]);
        addToast({ title: 'Camera Registered', description: cam.cameraName, variant: 'success' });
      });
    },
    [run, refresh, addToast],
  );

  const updateCamera = useCallback(
    (cam: Camera) => {
      void run('Could not update camera', async () => {
        await api.updateCamera(cam);
        await refresh.cameras();
        addToast({ title: 'Camera Updated', description: cam.cameraName, variant: 'info' });
      });
    },
    [run, refresh, addToast],
  );

  const deleteCamera = useCallback(
    (id: number) => {
      if (cameras.length <= 1) {
        addToast({
          title: 'Action Blocked',
          description: 'At least one surveillance camera must remain active.',
          variant: 'warning',
        });
        return;
      }
      const cam = cameras.find((c) => c.cameraId === id);
      void run('Cannot Delete Camera', async () => {
        await api.deleteCamera(id);
        await refresh.cameras();
        setSelectedCameraIds((prev) => prev.filter((cid) => cid !== id));
        const remaining = cameras.filter((c) => c.cameraId !== id);
        if (focusedCameraId === id && remaining[0]) {
          setFocusedCameraId(remaining[0].cameraId);
        }
        addToast({ title: 'Camera Removed', description: cam?.cameraName, variant: 'info' });
      });
    },
    [cameras, focusedCameraId, run, refresh, addToast],
  );

  const addVehicleType = useCallback(
    (vt: api.VehicleTypeInput) => {
      void run('Could not add vehicle type', async () => {
        await api.createVehicleType(vt);
        await refresh.vehicleTypes();
        addToast({ title: 'Vehicle Type Added', description: vt.typeName, variant: 'success' });
      });
    },
    [run, refresh, addToast],
  );

  const updateVehicleType = useCallback(
    (vt: VehicleType) => {
      void run('Could not update vehicle type', async () => {
        await api.updateVehicleType(vt);
        await refresh.vehicleTypes();
        addToast({ title: 'Vehicle Type Updated', description: vt.typeName, variant: 'info' });
      });
    },
    [run, refresh, addToast],
  );

  const deleteVehicleType = useCallback(
    (id: number) => {
      const vt = vehicleTypes.find((t) => t.vehicleTypeId === id);
      void run('Cannot Delete Vehicle Type', async () => {
        await api.deleteVehicleType(id);
        await refresh.vehicleTypes();
        addToast({ title: 'Vehicle Type Removed', description: vt?.typeName, variant: 'info' });
      });
    },
    [vehicleTypes, run, refresh, addToast],
  );

  const addVehicle = useCallback(
    (veh: api.VehicleInput) => {
      void run('Could not register vehicle', async () => {
        await api.createVehicle(veh);
        await refresh.vehicles();
        addToast({
          title: 'Vehicle Registered',
          description: `${veh.simulatedIdentifier} (${veh.vehicleBrand ?? ''} ${veh.vehicleModel ?? ''})`.trim(),
          variant: 'success',
        });
      });
    },
    [run, refresh, addToast],
  );

  const updateVehicle = useCallback(
    (veh: Vehicle) => {
      void run('Could not update vehicle', async () => {
        await api.updateVehicle(veh);
        await refresh.vehicles();
        addToast({ title: 'Vehicle Updated', description: veh.simulatedIdentifier, variant: 'info' });
      });
    },
    [run, refresh, addToast],
  );

  const deleteVehicle = useCallback(
    (id: number) => {
      const veh = vehicles.find((v) => v.vehicleId === id);
      void run('Cannot Delete Vehicle', async () => {
        await api.deleteVehicle(id);
        await refresh.vehicles();
        addToast({ title: 'Vehicle Removed', description: veh?.simulatedIdentifier, variant: 'info' });
      });
    },
    [vehicles, run, refresh, addToast],
  );

  const addEventType = useCallback(
    (et: api.EventTypeInput) => {
      void run('Could not create event type', async () => {
        const created = await api.createEventType(et);
        await refresh.eventTypes();
        setSelectedEventTypeIds((prev) => [...prev, created.eventTypeId]);
        addToast({ title: 'Event Type Created', description: et.typeName, variant: 'success' });
      });
    },
    [run, refresh, addToast],
  );

  const updateEventType = useCallback(
    (et: EventType) => {
      void run('Could not update event type', async () => {
        await api.updateEventType(et);
        await Promise.all([refresh.eventTypes(), refresh.events()]);
        addToast({ title: 'Event Type Updated', description: et.typeName, variant: 'info' });
      });
    },
    [run, refresh, addToast],
  );

  const deleteEventType = useCallback(
    (id: number) => {
      const et = eventTypes.find((t) => t.eventTypeId === id);
      void run('Cannot Delete Event Type', async () => {
        await api.deleteEventType(id);
        await refresh.eventTypes();
        setSelectedEventTypeIds((prev) => prev.filter((eid) => eid !== id));
        addToast({ title: 'Event Type Removed', description: et?.typeName, variant: 'info' });
      });
    },
    [eventTypes, run, refresh, addToast],
  );

  // ---------------------------------------------------------------------------
  // Simulation & Maintenance
  // ---------------------------------------------------------------------------

  const activeSession = useMemo(
    () => simulatorSessions.find((s) => isSessionRunning(s.sessionStatus)),
    [simulatorSessions],
  );

  const startSimulationSession = useCallback(
    (sessionName: string) => {
      void run('Could not start simulation', async () => {
        const session = await api.startSession(sessionName, toWibIso(seekTimeMs));
        await refresh.sessions();
        addToast({ title: 'Simulation Session Started', description: session.sessionName, variant: 'success' });
      });
    },
    [seekTimeMs, run, refresh, addToast],
  );

  const stopSimulationSession = useCallback(
    (sessionId: number) => {
      void run('Could not stop simulation', async () => {
        await api.stopSession(sessionId, toWibIso(seekTimeMs));
        await refresh.sessions();
        addToast({
          title: 'Simulation Session Stopped',
          description: 'Feed generator paused; telemetry log retained.',
          variant: 'warning',
        });
      });
    },
    [seekTimeMs, run, refresh, addToast],
  );

  const injectSimulatedEvent = useCallback(() => {
    if (!activeSession) {
      addToast({
        title: 'No Active Simulation',
        description: 'Start a simulation session before injecting live detections.',
        variant: 'warning',
      });
      return;
    }
    const onlineCams = cameras.filter((c) => c.cameraStatus === 'ACTIVE');
    const targetCam = onlineCams[Math.floor(Math.random() * onlineCams.length)] ?? cameras[0];
    const sampleVehicle = vehicles[Math.floor(Math.random() * vehicles.length)];
    if (!targetCam || !sampleVehicle) return;

    const limit = targetCam.speedLimitKmh ?? 60;
    const isOverspeed = Math.random() > 0.35;
    const speed = isOverspeed
      ? limit + Math.floor(12 + Math.random() * 28)
      : Math.max(25, limit - Math.floor(4 + Math.random() * 14));

    const eventTimeMs = Math.min(
      TIMELINE_END_MS - 60_000,
      Math.max(TIMELINE_START_MS + 60_000, seekTimeMs + 15_000),
    );
    const plate = sampleVehicle.simulatedIdentifier;

    // Simulated vehicles are saved at most one every 3 seconds; extra clicks wait in a short queue.
    const waiting = api.pendingSimulatedWrites();
    if (waiting > 0) {
      addToast({
        title: 'Simulated vehicle queued',
        description: `${waiting} ahead of it; one vehicle is saved every ${api.SIMULATOR_MIN_INTERVAL_MS / 1000} seconds.`,
        variant: 'info',
      });
    }

    void run('Could not add simulated vehicle', async () => {
      await api.recordSimulatedDetection({
        cameraId: targetCam.cameraId,
        vehicleId: sampleVehicle.vehicleId,
        sessionId: activeSession.sessionId,
        detectionTime: toWibIso(eventTimeMs),
        detectedSpeed: speed,
        travelDirection: Math.random() > 0.5 ? 'Northbound' : 'Southbound',
        recognitionConfidence: Math.round((94 + Math.random() * 5.5) * 100) / 100,
        eventTypeName: isOverspeed ? EVENT_TYPE_NAMES.speeding : EVENT_TYPE_NAMES.vehicleDetected,
        eventDescription: isOverspeed
          ? `(Simulated) ${plate} recorded at ${speed} km/h in a ${limit} km/h zone.`
          : `(Simulated) ${plate} passed ${targetCam.cameraName} at ${speed} km/h.`,
      });
      await Promise.all([refresh.detections(), refresh.media(), refresh.events()]);
      setFocusedCameraId(targetCam.cameraId);
      setSeekTimeMs(eventTimeMs);
      addToast({
        title: isOverspeed ? 'Simulated speeding event added' : 'Simulated vehicle added',
        description: `${plate} • ${speed} km/h @ ${targetCam.cameraName}`,
        variant: isOverspeed ? 'warning' : 'info',
      });
    });
  }, [activeSession, cameras, vehicles, seekTimeMs, run, refresh, setSeekTimeMs, addToast]);

  const updateCameraStatus = useCallback(
    (cameraId: number, status: CameraStatus) => {
      void run('Could not change camera status', async () => {
        await api.setCameraStatus(cameraId, cameraStatusToDb(status), {
          at: toWibIso(seekTimeMs),
          notes: 'Changed by staff',
        });
        await Promise.all([refresh.cameras(), refresh.events()]);
        addToast({
          title: `Camera Status: ${status.toUpperCase()}`,
          description: `${getCameraName(cameraId)} updated across all views.`,
          variant: status === 'online' ? 'success' : status === 'maintenance' ? 'warning' : 'error',
        });
      });
    },
    [getCameraName, seekTimeMs, run, refresh, addToast],
  );

  const addMaintenanceRecord = useCallback(
    (record: api.MaintenanceInput) => {
      void run('Could not log maintenance', async () => {
        await api.addMaintenance(record, toWibIso(seekTimeMs));
        await Promise.all([refresh.maintenance(), refresh.cameras()]);
        addToast({
          title: 'Maintenance Logged',
          description: `${record.maintenanceType} scheduled for ${getCameraName(record.cameraId)}`,
          variant: 'success',
        });
      });
    },
    [getCameraName, seekTimeMs, run, refresh, addToast],
  );

  const updateMaintenanceStatus = useCallback(
    (id: number, status: MaintenanceStatus) => {
      void run('Could not update maintenance', async () => {
        await api.updateMaintenanceStatus(id, maintenanceStatusToDb(status), toWibIso(seekTimeMs));
        await Promise.all([refresh.maintenance(), refresh.cameras()]);
        addToast({
          title: 'Maintenance Status Updated',
          description: `#${id} -> ${status}`,
          variant: 'info',
        });
      });
    },
    [seekTimeMs, run, refresh, addToast],
  );

  const value: ArsasContextValue = {
    showIntro,
    dismissIntro,
    currentUser,
    logout,
    activeView,
    setActiveView,
    eventsTab,
    setEventsTab,
    settingsTab,
    setSettingsTab,
    openSettings,
    canAccessSettingsTab,
    isFiltersOpen,
    setFiltersOpen,
    isCameraPanelOpen,
    setCameraPanelOpen,
    openCameraDetails,
    cameraLocations,
    cameras,
    vehicleTypes,
    vehicles,
    eventTypes,
    vehicleDetections,
    detectionMedia,
    trafficEvents,
    simulatorSessions,
    cameraMaintenance,
    getCameraName,
    getCameraUsage,
    getPlate,
    getVehicle,
    getEventType,
    getEventSeverity,
    getMediaForDetection,
    addLocation,
    updateLocation,
    deleteLocation,
    addCamera,
    updateCamera,
    deleteCamera,
    addVehicleType,
    updateVehicleType,
    deleteVehicleType,
    addVehicle,
    updateVehicle,
    deleteVehicle,
    addEventType,
    updateEventType,
    deleteEventType,
    activeSession,
    startSimulationSession,
    stopSimulationSession,
    injectSimulatedEvent,
    updateCameraStatus,
    addMaintenanceRecord,
    updateMaintenanceStatus,
    selectedAreas,
    toggleAreaFilter,
    selectAllAreas,
    clearAllAreas,
    getCameraArea,
    selectedCameraIds,
    selectedEventTypeIds,
    toggleCameraFilter,
    selectAllCameras,
    clearAllCameras,
    toggleEventTypeFilter,
    selectAllEventTypes,
    clearAllEventTypes,
    resetAllFilters,
    isEventTypeFilterActive,
    filteredEvents,
    filteredDetections,
    filteredCameras,
    focusedCameraId,
    focusedCamera,
    seekTimeMs,
    setSeekTimeMs,
    isPlaying,
    setIsPlaying,
    togglePlay,
    playbackSpeed,
    setPlaybackSpeed,
    focusCamera,
    jumpToEvent,
    isFullscreenModalOpen,
    setFullscreenModalOpen,
    evidenceDetectionId,
    setEvidenceDetectionId,
    toasts,
    addToast,
    dismissToast,
    triggerSnapshot,
  };

  if (loadError) {
    return (
      <LoadErrorScreen
        message={loadError}
        onRetry={() => setLoadAttempt((n) => n + 1)}
        onSignOut={() => onSignOut()}
      />
    );
  }
  if (!isLoaded) return <LoadingScreen message="Loading cameras, vehicles and events…" />;

  return <ArsasContext.Provider value={value}>{children}</ArsasContext.Provider>;
};

export function useArsas(): ArsasContextValue {
  const ctx = useContext(ArsasContext);
  if (!ctx) {
    throw new Error('useArsas must be used inside ArsasProvider');
  }
  return ctx;
}
