import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  EVENT_TYPE_IDS,
  INITIAL_SEEK_MS,
  ROLE_DESCRIPTIONS,
  ROLE_PROFILES,
  TIMELINE_END_MS,
  TIMELINE_START_MS,
  initialCameraLocations,
  initialCameraMaintenance,
  initialCameras,
  initialEventTypes,
  initialSimulatorSessions,
  initialTrafficEvents,
  initialVehicleDetections,
  initialVehicleTypes,
  initialVehicles,
} from '../data/mockData';
import {
  Camera,
  CameraLocation,
  CameraMaintenance,
  CameraStatus,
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
import { formatTimeHms, toLocalIso } from '../utils/formatters';

interface ArsasContextValue {
  // Auth & RBAC
  isAuthenticated: boolean;
  currentUser: UserProfile;
  login: (role: UserRole, customName?: string) => void;
  logout: () => void;
  switchRole: (role: UserRole) => void;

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
  openCameraDetails: (cameraId: string, timestampIso?: string) => void;

  // Master & operational data
  cameraLocations: CameraLocation[];
  cameras: Camera[];
  vehicleTypes: VehicleType[];
  vehicles: Vehicle[];
  eventTypes: EventType[];
  vehicleDetections: VehicleDetection[];
  trafficEvents: TrafficEvent[];
  simulatorSessions: SimulatorSession[];
  cameraMaintenance: CameraMaintenance[];

  // Admin CRUD
  addLocation: (loc: Omit<CameraLocation, 'id'>) => void;
  updateLocation: (loc: CameraLocation) => void;
  deleteLocation: (id: string) => void;

  addCamera: (cam: Omit<Camera, 'id'>) => void;
  updateCamera: (cam: Camera) => void;
  deleteCamera: (id: string) => void;

  addVehicleType: (vt: Omit<VehicleType, 'id'>) => void;
  updateVehicleType: (vt: VehicleType) => void;
  deleteVehicleType: (id: string) => void;

  addVehicle: (veh: Omit<Vehicle, 'id'>) => void;
  updateVehicle: (veh: Vehicle) => void;
  deleteVehicle: (id: string) => void;

  addEventType: (et: Omit<EventType, 'id'>) => void;
  updateEventType: (et: EventType) => void;
  deleteEventType: (id: string) => void;

  // Operator & Admin Simulation / Maintenance
  activeSession: SimulatorSession | undefined;
  startSimulationSession: (sessionName: string) => void;
  stopSimulationSession: (sessionId: string) => void;
  injectSimulatedEvent: () => void;
  updateCameraStatus: (cameraId: string, status: CameraStatus) => void;
  addMaintenanceRecord: (record: Omit<CameraMaintenance, 'id'>) => void;
  updateMaintenanceStatus: (id: string, status: MaintenanceStatus) => void;

  // Filters
  selectedAreas: JakartaArea[];
  toggleAreaFilter: (area: JakartaArea) => void;
  selectAllAreas: () => void;
  clearAllAreas: () => void;
  /** Area of a camera, from its location. */
  getCameraArea: (cameraId: string) => JakartaArea | undefined;
  selectedCameraIds: string[];
  selectedEventTypeIds: string[];
  toggleCameraFilter: (id: string) => void;
  selectAllCameras: () => void;
  clearAllCameras: () => void;
  toggleEventTypeFilter: (id: string) => void;
  selectAllEventTypes: () => void;
  clearAllEventTypes: () => void;
  resetAllFilters: () => void;
  isEventTypeFilterActive: boolean;
  filteredEvents: TrafficEvent[];
  filteredDetections: VehicleDetection[];
  filteredCameras: Camera[];

  // Focus Cam & Seek
  focusedCameraId: string;
  focusedCamera: Camera | undefined;
  seekTimeMs: number;
  setSeekTimeMs: (ms: number) => void;
  isPlaying: boolean;
  setIsPlaying: (playing: boolean) => void;
  togglePlay: () => void;
  playbackSpeed: 1 | 2 | 4;
  setPlaybackSpeed: (speed: 1 | 2 | 4) => void;
  focusCamera: (cameraId: string, jumpToLatestEvent?: boolean) => void;
  jumpToEvent: (cameraId: string, timestampIso: string) => void;

  // Modals & Toasts
  isFullscreenModalOpen: boolean;
  setFullscreenModalOpen: (open: boolean) => void;
  evidenceDetectionId: string | null;
  setEvidenceDetectionId: (id: string | null) => void;
  toasts: ToastMessage[];
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  triggerSnapshot: (cameraId: string) => void;
}

const ArsasContext = createContext<ArsasContextValue | undefined>(undefined);

function isViewAllowedForRole(view: NavView, role: UserRole): boolean {
  if (view === 'settings') return role === 'Admin' || role === 'Operator';
  return true;
}

function isSettingsTabAllowed(tab: SettingsTab, role: UserRole): boolean {
  if (role === 'Admin') return true;
  if (role === 'Operator') return OPERATOR_SETTINGS_TABS.includes(tab);
  return false;
}

function defaultSettingsTab(role: UserRole): SettingsTab {
  return role === 'Admin' ? 'cameras' : 'simulation';
}

function nextId(prefix: string, existingIds: string[]): string {
  const maxNum = existingIds.reduce((max, id) => {
    const match = id.match(/\d+$/);
    const num = match ? parseInt(match[0], 10) : 0;
    return num > max ? num : max;
  }, 0);
  return `${prefix}-${String(maxNum + 1).padStart(2, '0')}`;
}

export const ArsasProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserProfile>(ROLE_PROFILES.Admin);
  const [activeView, setActiveViewState] = useState<NavView>('overview');
  const [eventsTab, setEventsTab] = useState<EventsTab>('log');
  const [settingsTab, setSettingsTabState] = useState<SettingsTab>('cameras');
  const [isFiltersOpen, setFiltersOpen] = useState(false);
  const [isCameraPanelOpen, setCameraPanelOpen] = useState(false);

  const [cameraLocations, setCameraLocations] = useState<CameraLocation[]>(initialCameraLocations);
  const [cameras, setCameras] = useState<Camera[]>(initialCameras);
  const [vehicleTypes, setVehicleTypes] = useState<VehicleType[]>(initialVehicleTypes);
  const [vehicles, setVehicles] = useState<Vehicle[]>(initialVehicles);
  const [eventTypes, setEventTypes] = useState<EventType[]>(initialEventTypes);
  const [vehicleDetections, setVehicleDetections] =
    useState<VehicleDetection[]>(initialVehicleDetections);
  const [trafficEvents, setTrafficEvents] = useState<TrafficEvent[]>(initialTrafficEvents);
  const [simulatorSessions, setSimulatorSessions] =
    useState<SimulatorSession[]>(initialSimulatorSessions);
  const [cameraMaintenance, setCameraMaintenance] =
    useState<CameraMaintenance[]>(initialCameraMaintenance);

  const [selectedAreas, setSelectedAreas] = useState<JakartaArea[]>([...JAKARTA_AREAS]);
  const [selectedCameraIds, setSelectedCameraIds] = useState<string[]>(() =>
    initialCameras.map((c) => c.id),
  );
  const [selectedEventTypeIds, setSelectedEventTypeIds] = useState<string[]>(() =>
    initialEventTypes.map((et) => et.id),
  );

  const [focusedCameraId, setFocusedCameraId] = useState<string>(initialCameras[0].id);
  const [seekTimeMs, setSeekTimeMsState] = useState<number>(INITIAL_SEEK_MS);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<1 | 2 | 4>(1);

  const [isFullscreenModalOpen, setFullscreenModalOpen] = useState<boolean>(false);
  const [evidenceDetectionId, setEvidenceDetectionId] = useState<string | null>(null);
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

  const login = useCallback(
    (role: UserRole, customName?: string) => {
      const profile = ROLE_PROFILES[role];
      setCurrentUser({
        ...profile,
        name: customName && customName.trim() ? customName.trim() : profile.name,
      });
      setActiveViewState('overview');
      setSettingsTabState(defaultSettingsTab(role));
      setIsAuthenticated(true);
      addToast({
        title: `Signed in as ${role}`,
        description: ROLE_DESCRIPTIONS[role],
        variant: 'info',
      });
    },
    [addToast],
  );

  const logout = useCallback(() => {
    setIsPlaying(false);
    setFiltersOpen(false);
    setCameraPanelOpen(false);
    setFullscreenModalOpen(false);
    setEvidenceDetectionId(null);
    setIsAuthenticated(false);
  }, []);

  const switchRole = useCallback(
    (role: UserRole) => {
      setCurrentUser(ROLE_PROFILES[role]);
      setActiveViewState((prev) => (isViewAllowedForRole(prev, role) ? prev : 'overview'));
      setSettingsTabState((prev) =>
        isSettingsTabAllowed(prev, role) ? prev : defaultSettingsTab(role),
      );
      addToast({
        title: `Switched to ${role} (demo)`,
        description: ROLE_DESCRIPTIONS[role],
        variant: 'info',
      });
    },
    [addToast],
  );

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

  // Playback tick loop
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

  // Derived filtered collections
  const isEventTypeFilterActive = selectedEventTypeIds.length < eventTypes.length;

  const cameraAreaById = useMemo(() => {
    const areaByLocation = new Map(cameraLocations.map((l) => [l.id, l.area]));
    return new Map(cameras.map((c) => [c.id, areaByLocation.get(c.locationId)]));
  }, [cameras, cameraLocations]);

  const getCameraArea = useCallback(
    (cameraId: string) => cameraAreaById.get(cameraId),
    [cameraAreaById],
  );

  /** Cameras allowed by both the camera checklist and the area filter. */
  const allowedCameraIds = useMemo(() => {
    const ids = new Set<string>();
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
        (ev) => allowedCameraIds.has(ev.cameraId) && selectedEventTypeIds.includes(ev.eventTypeId),
      )
      .sort((a, b) => new Date(b.eventTime).getTime() - new Date(a.eventTime).getTime());
  }, [trafficEvents, allowedCameraIds, selectedEventTypeIds]);

  const filteredDetections = useMemo(() => {
    const allowedDetectionIds = new Set(
      filteredEvents.map((e) => e.detectionId).filter((id): id is string => Boolean(id)),
    );
    return vehicleDetections
      .filter((det) => {
        if (!allowedCameraIds.has(det.cameraId)) return false;
        if (isEventTypeFilterActive) {
          return allowedDetectionIds.has(det.id);
        }
        return true;
      })
      .sort((a, b) => new Date(b.detectionTime).getTime() - new Date(a.detectionTime).getTime());
  }, [vehicleDetections, allowedCameraIds, isEventTypeFilterActive, filteredEvents]);

  const filteredCameras = useMemo(() => {
    const activeEventCamIds = new Set(filteredEvents.map((e) => e.cameraId));
    return cameras.filter((cam) => {
      if (!allowedCameraIds.has(cam.id)) return false;
      if (isEventTypeFilterActive) {
        return activeEventCamIds.has(cam.id);
      }
      return true;
    });
  }, [cameras, allowedCameraIds, isEventTypeFilterActive, filteredEvents]);

  const focusedCamera = useMemo(
    () => cameras.find((c) => c.id === focusedCameraId) ?? cameras[0],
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

  const toggleCameraFilter = useCallback((id: string) => {
    setSelectedCameraIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }, []);

  const selectAllCameras = useCallback(() => {
    setSelectedCameraIds(cameras.map((c) => c.id));
  }, [cameras]);

  const clearAllCameras = useCallback(() => {
    setSelectedCameraIds([]);
  }, []);

  const toggleEventTypeFilter = useCallback((id: string) => {
    setSelectedEventTypeIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }, []);

  const selectAllEventTypes = useCallback(() => {
    setSelectedEventTypeIds(eventTypes.map((et) => et.id));
  }, [eventTypes]);

  const clearAllEventTypes = useCallback(() => {
    setSelectedEventTypeIds([]);
  }, []);

  const resetAllFilters = useCallback(() => {
    setSelectedAreas([...JAKARTA_AREAS]);
    setSelectedCameraIds(cameras.map((c) => c.id));
    setSelectedEventTypeIds(eventTypes.map((et) => et.id));
  }, [cameras, eventTypes]);

  // Focus & Jump actions
  const focusCamera = useCallback(
    (cameraId: string, jumpToLatestEvent = true) => {
      setFocusedCameraId(cameraId);
      if (jumpToLatestEvent) {
        const latestFiltered = filteredEvents.find((ev) => ev.cameraId === cameraId);
        const latestOverall = trafficEvents
          .filter((ev) => ev.cameraId === cameraId)
          .sort((a, b) => new Date(b.eventTime).getTime() - new Date(a.eventTime).getTime())[0];
        const target = latestFiltered ?? latestOverall;
        if (target) {
          setSeekTimeMs(new Date(target.eventTime).getTime());
        }
      }
    },
    [filteredEvents, trafficEvents, setSeekTimeMs],
  );

  const jumpToEvent = useCallback(
    (cameraId: string, timestampIso: string) => {
      setFocusedCameraId(cameraId);
      setSeekTimeMs(new Date(timestampIso).getTime());
    },
    [setSeekTimeMs],
  );

  const openCameraDetails = useCallback(
    (cameraId: string, timestampIso?: string) => {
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
    (cameraId: string) => {
      const cam = cameras.find((c) => c.id === cameraId);
      const timeLabel = formatTimeHms(seekTimeMs).replace(/:/g, '');
      const filename = `ARSAS_${cameraId}_${timeLabel}.png`;
      addToast({
        title: 'Snapshot saved',
        description: `${cam?.cameraName ?? cameraId} image saved as ${filename}`,
        variant: 'success',
      });
    },
    [cameras, seekTimeMs, addToast],
  );

  // Admin CRUD: Locations
  const addLocation = useCallback(
    (loc: Omit<CameraLocation, 'id'>) => {
      const id = nextId(
        'LOC',
        cameraLocations.map((l) => l.id),
      );
      setCameraLocations((prev) => [...prev, { ...loc, id }]);
      addToast({ title: 'Location Added', description: loc.locationName, variant: 'success' });
    },
    [cameraLocations, addToast],
  );

  const updateLocation = useCallback(
    (loc: CameraLocation) => {
      setCameraLocations((prev) => prev.map((item) => (item.id === loc.id ? loc : item)));
      addToast({ title: 'Location Updated', description: loc.locationName, variant: 'info' });
    },
    [addToast],
  );

  const deleteLocation = useCallback(
    (id: string) => {
      const inUse = cameras.some((c) => c.locationId === id);
      if (inUse) {
        addToast({
          title: 'Cannot Delete Location',
          description: 'Reassign or remove cameras mounted at this location first.',
          variant: 'warning',
        });
        return;
      }
      setCameraLocations((prev) => prev.filter((item) => item.id !== id));
      addToast({ title: 'Location Removed', description: id, variant: 'info' });
    },
    [cameras, addToast],
  );

  // Admin CRUD: Cameras
  const addCamera = useCallback(
    (cam: Omit<Camera, 'id'>) => {
      const id = nextId(
        'CAM',
        cameras.map((c) => c.id),
      );
      setCameras((prev) => [...prev, { ...cam, id }]);
      setSelectedCameraIds((prev) => [...prev, id]);
      addToast({ title: 'Camera Registered', description: cam.cameraName, variant: 'success' });
    },
    [cameras, addToast],
  );

  const updateCamera = useCallback(
    (cam: Camera) => {
      setCameras((prev) => prev.map((item) => (item.id === cam.id ? cam : item)));
      addToast({ title: 'Camera Updated', description: cam.cameraName, variant: 'info' });
    },
    [addToast],
  );

  const deleteCamera = useCallback(
    (id: string) => {
      if (cameras.length <= 1) {
        addToast({
          title: 'Action Blocked',
          description: 'At least one surveillance camera must remain active.',
          variant: 'warning',
        });
        return;
      }
      const remaining = cameras.filter((item) => item.id !== id);
      setCameras(remaining);
      setSelectedCameraIds((prev) => prev.filter((cid) => cid !== id));
      if (focusedCameraId === id && remaining[0]) {
        setFocusedCameraId(remaining[0].id);
      }
      addToast({ title: 'Camera Removed', description: id, variant: 'info' });
    },
    [cameras, focusedCameraId, addToast],
  );

  // Admin CRUD: Vehicle Types
  const addVehicleType = useCallback(
    (vt: Omit<VehicleType, 'id'>) => {
      const id = nextId(
        'VT',
        vehicleTypes.map((v) => v.id),
      );
      setVehicleTypes((prev) => [...prev, { ...vt, id }]);
      addToast({ title: 'Vehicle Type Added', description: vt.typeName, variant: 'success' });
    },
    [vehicleTypes, addToast],
  );

  const updateVehicleType = useCallback(
    (vt: VehicleType) => {
      setVehicleTypes((prev) => prev.map((item) => (item.id === vt.id ? vt : item)));
      addToast({ title: 'Vehicle Type Updated', description: vt.typeName, variant: 'info' });
    },
    [addToast],
  );

  const deleteVehicleType = useCallback(
    (id: string) => {
      const inUse = vehicles.some((v) => v.vehicleTypeId === id);
      if (inUse) {
        addToast({
          title: 'Cannot Delete Vehicle Type',
          description: 'One or more registered vehicles reference this classification.',
          variant: 'warning',
        });
        return;
      }
      setVehicleTypes((prev) => prev.filter((item) => item.id !== id));
      addToast({ title: 'Vehicle Type Removed', description: id, variant: 'info' });
    },
    [vehicles, addToast],
  );

  // Admin CRUD: Vehicles
  const addVehicle = useCallback(
    (veh: Omit<Vehicle, 'id'>) => {
      const id = nextId(
        'VEH',
        vehicles.map((v) => v.id),
      );
      setVehicles((prev) => [{ ...veh, id }, ...prev]);
      addToast({
        title: 'Vehicle Registered',
        description: `${veh.simulatedIdentifier} (${veh.brand} ${veh.model})`,
        variant: 'success',
      });
    },
    [vehicles, addToast],
  );

  const updateVehicle = useCallback(
    (veh: Vehicle) => {
      setVehicles((prev) => prev.map((item) => (item.id === veh.id ? veh : item)));
      addToast({
        title: 'Vehicle Updated',
        description: veh.simulatedIdentifier,
        variant: 'info',
      });
    },
    [addToast],
  );

  const deleteVehicle = useCallback(
    (id: string) => {
      setVehicles((prev) => prev.filter((item) => item.id !== id));
      addToast({ title: 'Vehicle Removed', description: id, variant: 'info' });
    },
    [addToast],
  );

  // Admin CRUD: Event Types
  const addEventType = useCallback(
    (et: Omit<EventType, 'id'>) => {
      const id = nextId(
        'EVT',
        eventTypes.map((e) => e.id),
      );
      setEventTypes((prev) => [...prev, { ...et, id }]);
      setSelectedEventTypeIds((prev) => [...prev, id]);
      addToast({ title: 'Event Type Created', description: et.typeName, variant: 'success' });
    },
    [eventTypes, addToast],
  );

  const updateEventType = useCallback(
    (et: EventType) => {
      setEventTypes((prev) => prev.map((item) => (item.id === et.id ? et : item)));
      addToast({ title: 'Event Type Updated', description: et.typeName, variant: 'info' });
    },
    [addToast],
  );

  const deleteEventType = useCallback(
    (id: string) => {
      setEventTypes((prev) => prev.filter((item) => item.id !== id));
      setSelectedEventTypeIds((prev) => prev.filter((eid) => eid !== id));
      addToast({ title: 'Event Type Removed', description: id, variant: 'info' });
    },
    [addToast],
  );

  // Simulation & Maintenance actions
  const activeSession = useMemo(
    () => simulatorSessions.find((s) => s.status === 'active'),
    [simulatorSessions],
  );

  const startSimulationSession = useCallback(
    (sessionName: string) => {
      const nowIso = toLocalIso(seekTimeMs);
      const id = nextId(
        'SES',
        simulatorSessions.map((s) => s.id),
      );
      const trimmed = sessionName.trim() || `Simulation #${id.replace('SES-', '')}`;
      setSimulatorSessions((prev) => [
        {
          id,
          sessionName: trimmed,
          startTime: nowIso,
          endTime: null,
          status: 'active',
        },
        ...prev.map((s) =>
          s.status === 'active' ? { ...s, status: 'stopped' as const, endTime: nowIso } : s,
        ),
      ]);
      addToast({
        title: 'Simulation Session Started',
        description: trimmed,
        variant: 'success',
      });
    },
    [seekTimeMs, simulatorSessions, addToast],
  );

  const stopSimulationSession = useCallback(
    (sessionId: string) => {
      const nowIso = toLocalIso(seekTimeMs);
      setSimulatorSessions((prev) =>
        prev.map((s) =>
          s.id === sessionId ? { ...s, status: 'stopped', endTime: nowIso } : s,
        ),
      );
      addToast({
        title: 'Simulation Session Stopped',
        description: 'Feed generator paused; telemetry log retained.',
        variant: 'warning',
      });
    },
    [seekTimeMs, addToast],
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
    const onlineCams = cameras.filter((c) => c.status === 'online');
    const targetCam = onlineCams[Math.floor(Math.random() * onlineCams.length)] ?? cameras[0];
    if (!targetCam) return;

    const sampleVehicle = vehicles[Math.floor(Math.random() * vehicles.length)];
    const sampleType =
      vehicleTypes.find((vt) => vt.id === sampleVehicle?.vehicleTypeId)?.typeName ?? 'Car';
    const isOverspeed = Math.random() > 0.35;
    const speed = isOverspeed
      ? targetCam.speedLimitKmh + Math.floor(12 + Math.random() * 28)
      : Math.max(25, targetCam.speedLimitKmh - Math.floor(4 + Math.random() * 14));

    const eventTimeMs = Math.min(
      TIMELINE_END_MS - 60_000,
      Math.max(TIMELINE_START_MS + 60_000, seekTimeMs + 15_000),
    );
    const isoTime = toLocalIso(eventTimeMs);
    const detId = nextId(
      'DET',
      vehicleDetections.map((d) => d.id),
    );
    const evId = nextId(
      'EV',
      trafficEvents.map((e) => e.id),
    );

    const plate = sampleVehicle?.simulatedIdentifier ?? 'B 1001 SIM';
    const newDetection: VehicleDetection = {
      id: detId,
      cameraId: targetCam.id,
      licensePlate: plate,
      vehicleType: sampleType,
      brand: sampleVehicle?.brand ?? 'Toyota',
      model: sampleVehicle?.model ?? 'Avanza',
      color: sampleVehicle?.color ?? 'Black',
      detectionTime: isoTime,
      travelDirection: Math.random() > 0.5 ? 'Northbound' : 'Southbound',
      detectedSpeed: speed,
      confidence: 0.94 + Math.random() * 0.055,
      evidenceReference: `EVD_SIM_${detId}_${targetCam.id}.jpg`,
      sessionId: activeSession.id,
    };

    const overspeedType =
      eventTypes.find((et) => et.id === EVENT_TYPE_IDS.speeding) ?? eventTypes[0];
    const normalType =
      eventTypes.find((et) => et.id === EVENT_TYPE_IDS.vehiclePassed) ?? eventTypes[0];
    if (!overspeedType || !normalType) return;
    const chosenType = isOverspeed ? overspeedType : normalType;

    const newEvent: TrafficEvent = {
      id: evId,
      detectionId: detId,
      cameraId: targetCam.id,
      eventTypeId: chosenType.id,
      description: isOverspeed
        ? `(Simulated) ${plate} recorded at ${speed} km/h in a ${targetCam.speedLimitKmh} km/h zone.`
        : `(Simulated) ${plate} passed ${targetCam.cameraName} at ${speed} km/h.`,
      eventTime: isoTime,
    };

    setVehicleDetections((prev) => [newDetection, ...prev]);
    setTrafficEvents((prev) => [newEvent, ...prev]);
    setFocusedCameraId(targetCam.id);
    setSeekTimeMs(eventTimeMs);

    addToast({
      title: isOverspeed ? 'Simulated speeding event added' : 'Simulated vehicle added',
      description: `${plate} • ${speed} km/h @ ${targetCam.cameraName}`,
      variant: isOverspeed ? 'warning' : 'info',
    });
  }, [
    activeSession,
    cameras,
    vehicles,
    vehicleTypes,
    seekTimeMs,
    vehicleDetections,
    trafficEvents,
    eventTypes,
    setSeekTimeMs,
    addToast,
  ]);

  const updateCameraStatus = useCallback(
    (cameraId: string, status: CameraStatus) => {
      const target = cameras.find((c) => c.id === cameraId);
      setCameras((prev) => prev.map((c) => (c.id === cameraId ? { ...c, status } : c)));

      if (status === 'offline' && target) {
        const offlineType = eventTypes.find((et) => et.id === EVENT_TYPE_IDS.cameraOffline);
        if (offlineType) {
          const evId = nextId(
            'EV',
            trafficEvents.map((e) => e.id),
          );
          const isoTime = toLocalIso(seekTimeMs);
          setTrafficEvents((prev) => [
            {
              id: evId,
              detectionId: null,
              cameraId,
              eventTypeId: offlineType.id,
              description: `${target.cameraName} was marked offline by staff.`,
              eventTime: isoTime,
            },
            ...prev,
          ]);
        }
      }

      addToast({
        title: `Camera Status: ${status.toUpperCase()}`,
        description: `${target?.cameraName ?? cameraId} updated across all views.`,
        variant: status === 'online' ? 'success' : status === 'maintenance' ? 'warning' : 'error',
      });
    },
    [cameras, eventTypes, trafficEvents, seekTimeMs, addToast],
  );

  const addMaintenanceRecord = useCallback(
    (record: Omit<CameraMaintenance, 'id'>) => {
      const id = nextId(
        'MNT',
        cameraMaintenance.map((m) => m.id),
      );
      setCameraMaintenance((prev) => [{ ...record, id }, ...prev]);
      if (record.status === 'In Progress') {
        setCameras((prev) =>
          prev.map((c) => (c.id === record.cameraId ? { ...c, status: 'maintenance' } : c)),
        );
      }
      addToast({
        title: 'Maintenance Logged',
        description: `${record.maintenanceType} scheduled for ${record.cameraId}`,
        variant: 'success',
      });
    },
    [cameraMaintenance, addToast],
  );

  const updateMaintenanceStatus = useCallback(
    (id: string, status: MaintenanceStatus) => {
      const target = cameraMaintenance.find((m) => m.id === id);
      setCameraMaintenance((prev) => prev.map((m) => (m.id === id ? { ...m, status } : m)));
      if (target) {
        if (status === 'In Progress') {
          setCameras((prev) =>
            prev.map((c) => (c.id === target.cameraId ? { ...c, status: 'maintenance' } : c)),
          );
        } else if (status === 'Completed') {
          setCameras((prev) =>
            prev.map((c) => (c.id === target.cameraId ? { ...c, status: 'online' } : c)),
          );
        }
      }
      addToast({
        title: 'Maintenance Status Updated',
        description: `${id} -> ${status}`,
        variant: 'info',
      });
    },
    [cameraMaintenance, addToast],
  );

  const value: ArsasContextValue = {
    isAuthenticated,
    currentUser,
    login,
    logout,
    switchRole,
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
    trafficEvents,
    simulatorSessions,
    cameraMaintenance,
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

  return <ArsasContext.Provider value={value}>{children}</ArsasContext.Provider>;
};

export function useArsas(): ArsasContextValue {
  const ctx = useContext(ArsasContext);
  if (!ctx) {
    throw new Error('useArsas must be used inside ArsasProvider');
  }
  return ctx;
}
