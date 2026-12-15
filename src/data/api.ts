/**
 * All data access goes through these async functions. Today they read and write an
 * in-memory copy of src/data/mockData.ts; later each one can be replaced by a database
 * query (e.g. Supabase) with the same signature. Records are DB-shaped (see src/types/arsas.ts).
 *
 * Every function returns copies, so callers never mutate the store by accident.
 * Rules the database enforces (foreign keys, CHECK constraints) are enforced here too and
 * reported as a DataError.
 */
import {
  seedCameraLocations,
  seedCameraMaintenance,
  seedCameraStatusLogs,
  seedCameras,
  seedDetectionMedia,
  seedEventTypes,
  seedSimulatorSessions,
  seedTrafficEvents,
  seedVehicleDetections,
  seedVehicleTypes,
  seedVehicles,
} from './mockData';
import {
  EVENT_TYPE_NAMES,
  type Camera,
  type CameraLocation,
  type CameraMaintenance,
  type CameraStatusLog,
  type DbCameraStatus,
  type DbMaintenanceStatus,
  type DetectionMedia,
  type EventType,
  type SimulatorSession,
  type TrafficEvent,
  type Vehicle,
  type VehicleDetection,
  type VehicleType,
} from '../types/arsas';

export class DataError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DataError';
  }
}

// ---------------------------------------------------------------------------
// In-memory store
// ---------------------------------------------------------------------------

const db = {
  cameraLocations: structuredClone(seedCameraLocations),
  cameras: structuredClone(seedCameras),
  cameraStatusLogs: structuredClone(seedCameraStatusLogs),
  cameraMaintenance: structuredClone(seedCameraMaintenance),
  vehicleTypes: structuredClone(seedVehicleTypes),
  vehicles: structuredClone(seedVehicles),
  vehicleDetections: structuredClone(seedVehicleDetections),
  detectionMedia: structuredClone(seedDetectionMedia),
  eventTypes: structuredClone(seedEventTypes),
  trafficEvents: structuredClone(seedTrafficEvents),
  simulatorSessions: structuredClone(seedSimulatorSessions),
};

/** Resolves on the next tick, like a network call would. */
function respond<T>(value: T): Promise<T> {
  return Promise.resolve(structuredClone(value));
}

/** GENERATED ALWAYS AS IDENTITY: next id after the current maximum. */
function nextId<T>(rows: T[], key: keyof T): number {
  return rows.reduce((max, r) => Math.max(max, Number(r[key])), 0) + 1;
}

function nowIso(): string {
  return new Date().toISOString();
}

function byTimeDesc<T>(get: (row: T) => string) {
  return (a: T, b: T) => new Date(get(b)).getTime() - new Date(get(a)).getTime();
}

function requireRow<T>(row: T | undefined, what: string): T {
  if (!row) throw new DataError(`${what} not found.`);
  return row;
}

function findEventTypeByName(typeName: string): EventType | undefined {
  return db.eventTypes.find((t) => t.typeName === typeName);
}

// ---------------------------------------------------------------------------
// camera_locations
// ---------------------------------------------------------------------------

export type CameraLocationInput = Omit<CameraLocation, 'locationId' | 'createdAt'>;

export async function getCameraLocations(): Promise<CameraLocation[]> {
  return respond(db.cameraLocations);
}

export async function createCameraLocation(input: CameraLocationInput): Promise<CameraLocation> {
  const row: CameraLocation = {
    ...input,
    locationId: nextId(db.cameraLocations, 'locationId'),
    createdAt: nowIso(),
  };
  db.cameraLocations.push(row);
  return respond(row);
}

export async function updateCameraLocation(location: CameraLocation): Promise<CameraLocation> {
  const i = db.cameraLocations.findIndex((l) => l.locationId === location.locationId);
  if (i < 0) throw new DataError('Location not found.');
  db.cameraLocations[i] = { ...location };
  return respond(db.cameraLocations[i]);
}

export async function deleteCameraLocation(locationId: number): Promise<void> {
  if (db.cameras.some((c) => c.locationId === locationId)) {
    throw new DataError('Cameras are mounted at this location.');
  }
  db.cameraLocations = db.cameraLocations.filter((l) => l.locationId !== locationId);
}

// ---------------------------------------------------------------------------
// cameras, camera_status_logs
// ---------------------------------------------------------------------------

export type CameraInput = Omit<Camera, 'cameraId' | 'createdAt'>;

export async function getCameras(): Promise<Camera[]> {
  return respond(db.cameras);
}

export async function createCamera(input: CameraInput): Promise<Camera> {
  const row: Camera = { ...input, cameraId: nextId(db.cameras, 'cameraId'), createdAt: nowIso() };
  db.cameras.push(row);
  logCameraStatus(row.cameraId, row.cameraStatus, row.createdAt, 'Camera registered');
  return respond(row);
}

export async function updateCamera(camera: Camera): Promise<Camera> {
  const i = db.cameras.findIndex((c) => c.cameraId === camera.cameraId);
  if (i < 0) throw new DataError('Camera not found.');
  const before = db.cameras[i];
  db.cameras[i] = { ...camera };
  if (before.cameraStatus !== camera.cameraStatus) {
    logCameraStatus(camera.cameraId, camera.cameraStatus, nowIso(), 'Changed in camera settings');
  }
  return respond(db.cameras[i]);
}

/** Records that point at a camera. A camera with any of them cannot be deleted. */
export interface CameraUsage {
  detections: number;
  events: number;
  maintenance: number;
}

export async function getCameraUsage(cameraId: number): Promise<CameraUsage> {
  return respond(cameraUsage(cameraId));
}

function cameraUsage(cameraId: number): CameraUsage {
  return {
    detections: db.vehicleDetections.filter((d) => d.cameraId === cameraId).length,
    events: db.trafficEvents.filter((e) => e.cameraId === cameraId).length,
    maintenance: db.cameraMaintenance.filter((m) => m.cameraId === cameraId).length,
  };
}

/**
 * Deletes a camera that has no detections, events or maintenance records (the foreign keys
 * have no ON DELETE CASCADE). Cameras with history should be set INACTIVE instead.
 * Its status log goes with it: it only describes the camera itself.
 */
export async function deleteCamera(cameraId: number): Promise<void> {
  const usage = cameraUsage(cameraId);
  if (usage.detections + usage.events + usage.maintenance > 0) {
    throw new DataError('This camera has recorded history. Deactivate it instead.');
  }
  db.cameraStatusLogs = db.cameraStatusLogs.filter((l) => l.cameraId !== cameraId);
  db.cameras = db.cameras.filter((c) => c.cameraId !== cameraId);
}

function logCameraStatus(cameraId: number, status: DbCameraStatus, at: string, notes: string | null) {
  const row: CameraStatusLog = {
    statusLogId: nextId(db.cameraStatusLogs, 'statusLogId'),
    cameraId,
    cameraStatus: status,
    statusChangedAt: at,
    notes,
  };
  db.cameraStatusLogs.push(row);
  return row;
}

export interface SetCameraStatusResult {
  camera: Camera;
  statusLog: CameraStatusLog;
  /** CAMERA_OFFLINE event created when the camera goes INACTIVE. */
  event: TrafficEvent | null;
}

/** Changes a camera's status, writes camera_status_logs and, for INACTIVE, a CAMERA_OFFLINE event. */
export async function setCameraStatus(
  cameraId: number,
  status: DbCameraStatus,
  options: { at?: string; notes?: string } = {},
): Promise<SetCameraStatusResult> {
  const camera = requireRow(db.cameras.find((c) => c.cameraId === cameraId), 'Camera');
  const at = options.at ?? nowIso();
  camera.cameraStatus = status;
  const statusLog = logCameraStatus(cameraId, status, at, options.notes ?? null);

  let event: TrafficEvent | null = null;
  if (status === 'INACTIVE') {
    const type = findEventTypeByName(EVENT_TYPE_NAMES.cameraOffline);
    if (type) {
      event = insertTrafficEvent({
        detectionId: null,
        cameraId,
        eventType: type.typeName,
        eventTypeId: type.eventTypeId,
        description: `${camera.cameraName} was marked offline by staff.`,
        eventTime: at,
      });
    }
  }
  return respond({ camera, statusLog, event });
}

export async function getCameraStatusLogs(cameraId?: number): Promise<CameraStatusLog[]> {
  const rows = cameraId == null ? db.cameraStatusLogs : db.cameraStatusLogs.filter((l) => l.cameraId === cameraId);
  return respond([...rows].sort(byTimeDesc((l) => l.statusChangedAt)));
}

// ---------------------------------------------------------------------------
// vehicle_types, vehicles
// ---------------------------------------------------------------------------

export type VehicleTypeInput = Omit<VehicleType, 'vehicleTypeId'>;

export async function getVehicleTypes(): Promise<VehicleType[]> {
  return respond(db.vehicleTypes);
}

export async function createVehicleType(input: VehicleTypeInput): Promise<VehicleType> {
  if (db.vehicleTypes.some((t) => t.typeName === input.typeName)) {
    throw new DataError(`Vehicle type ${input.typeName} already exists.`);
  }
  const row: VehicleType = { ...input, vehicleTypeId: nextId(db.vehicleTypes, 'vehicleTypeId') };
  db.vehicleTypes.push(row);
  return respond(row);
}

export async function updateVehicleType(type: VehicleType): Promise<VehicleType> {
  const i = db.vehicleTypes.findIndex((t) => t.vehicleTypeId === type.vehicleTypeId);
  if (i < 0) throw new DataError('Vehicle type not found.');
  if (db.vehicleTypes.some((t) => t.typeName === type.typeName && t.vehicleTypeId !== type.vehicleTypeId)) {
    throw new DataError(`Vehicle type ${type.typeName} already exists.`);
  }
  db.vehicleTypes[i] = { ...type };
  return respond(db.vehicleTypes[i]);
}

export async function deleteVehicleType(vehicleTypeId: number): Promise<void> {
  if (
    db.vehicles.some((v) => v.vehicleTypeId === vehicleTypeId) ||
    db.vehicleDetections.some((d) => d.vehicleTypeId === vehicleTypeId)
  ) {
    throw new DataError('Vehicles or detections use this vehicle type.');
  }
  db.vehicleTypes = db.vehicleTypes.filter((t) => t.vehicleTypeId !== vehicleTypeId);
}

export type VehicleInput = Omit<Vehicle, 'vehicleId' | 'createdAt'>;

export async function getVehicles(): Promise<Vehicle[]> {
  return respond(db.vehicles);
}

export async function createVehicle(input: VehicleInput): Promise<Vehicle> {
  if (db.vehicles.some((v) => v.simulatedIdentifier === input.simulatedIdentifier)) {
    throw new DataError(`Plate ${input.simulatedIdentifier} is already registered.`);
  }
  const row: Vehicle = { ...input, vehicleId: nextId(db.vehicles, 'vehicleId'), createdAt: nowIso() };
  db.vehicles.push(row);
  return respond(row);
}

export async function updateVehicle(vehicle: Vehicle): Promise<Vehicle> {
  const i = db.vehicles.findIndex((v) => v.vehicleId === vehicle.vehicleId);
  if (i < 0) throw new DataError('Vehicle not found.');
  if (db.vehicles.some((v) => v.simulatedIdentifier === vehicle.simulatedIdentifier && v.vehicleId !== vehicle.vehicleId)) {
    throw new DataError(`Plate ${vehicle.simulatedIdentifier} is already registered.`);
  }
  db.vehicles[i] = { ...vehicle };
  return respond(db.vehicles[i]);
}

export async function deleteVehicle(vehicleId: number): Promise<void> {
  if (db.vehicleDetections.some((d) => d.vehicleId === vehicleId)) {
    throw new DataError('This vehicle has recorded detections.');
  }
  db.vehicles = db.vehicles.filter((v) => v.vehicleId !== vehicleId);
}

// ---------------------------------------------------------------------------
// event_types
// ---------------------------------------------------------------------------

export type EventTypeInput = Omit<EventType, 'eventTypeId'>;

export async function getEventTypes(): Promise<EventType[]> {
  return respond(db.eventTypes);
}

export async function getEventTypeByName(typeName: string): Promise<EventType | null> {
  return respond(findEventTypeByName(typeName) ?? null);
}

export async function createEventType(input: EventTypeInput): Promise<EventType> {
  if (findEventTypeByName(input.typeName)) throw new DataError(`Event type ${input.typeName} already exists.`);
  const row: EventType = { ...input, eventTypeId: nextId(db.eventTypes, 'eventTypeId') };
  db.eventTypes.push(row);
  return respond(row);
}

export async function updateEventType(type: EventType): Promise<EventType> {
  const i = db.eventTypes.findIndex((t) => t.eventTypeId === type.eventTypeId);
  if (i < 0) throw new DataError('Event type not found.');
  const clash = findEventTypeByName(type.typeName);
  if (clash && clash.eventTypeId !== type.eventTypeId) {
    throw new DataError(`Event type ${type.typeName} already exists.`);
  }
  const oldName = db.eventTypes[i].typeName;
  db.eventTypes[i] = { ...type };
  // traffic_events.event_type is a text copy of the name; keep it in step.
  if (oldName !== type.typeName) {
    db.trafficEvents.forEach((e) => {
      if (e.eventTypeId === type.eventTypeId) e.eventType = type.typeName;
    });
  }
  return respond(db.eventTypes[i]);
}

export async function deleteEventType(eventTypeId: number): Promise<void> {
  if (db.trafficEvents.some((e) => e.eventTypeId === eventTypeId)) {
    throw new DataError('Recorded events use this event type.');
  }
  db.eventTypes = db.eventTypes.filter((t) => t.eventTypeId !== eventTypeId);
}

// ---------------------------------------------------------------------------
// vehicle_detections, detection_media
// ---------------------------------------------------------------------------

export interface DetectionFilters {
  cameraIds?: number[];
  sessionId?: number;
  vehicleId?: number;
}

export async function getDetections(filters: DetectionFilters = {}): Promise<VehicleDetection[]> {
  const rows = db.vehicleDetections.filter(
    (d) =>
      (!filters.cameraIds || filters.cameraIds.includes(d.cameraId)) &&
      (filters.sessionId == null || d.sessionId === filters.sessionId) &&
      (filters.vehicleId == null || d.vehicleId === filters.vehicleId),
  );
  return respond(rows.sort(byTimeDesc((d) => d.detectionTime)));
}

/** All media, or the media of one detection. */
export async function getDetectionMedia(detectionId?: number): Promise<DetectionMedia[]> {
  const rows = detectionId == null ? db.detectionMedia : db.detectionMedia.filter((m) => m.detectionId === detectionId);
  return respond(rows);
}

export interface SimulatedDetectionInput {
  cameraId: number;
  /** Must exist in vehicles: the plate comes from vehicles.simulated_identifier. */
  vehicleId: number;
  sessionId: number;
  detectionTime: string;
  detectedSpeed: number;
  travelDirection: string;
  recognitionConfidence: number;
  /** Event to record for this detection, looked up by event_types.type_name. */
  eventTypeName: string;
  eventDescription: string;
}

export interface SimulatedDetectionResult {
  detection: VehicleDetection;
  media: DetectionMedia[];
  event: TrafficEvent;
}

/** Records a simulated detection with its evidence image and its traffic event. */
export async function recordSimulatedDetection(input: SimulatedDetectionInput): Promise<SimulatedDetectionResult> {
  const camera = requireRow(db.cameras.find((c) => c.cameraId === input.cameraId), 'Camera');
  const vehicle = requireRow(db.vehicles.find((v) => v.vehicleId === input.vehicleId), 'Vehicle');
  requireRow(db.simulatorSessions.find((s) => s.sessionId === input.sessionId), 'Simulator session');
  const eventType = requireRow(findEventTypeByName(input.eventTypeName), `Event type ${input.eventTypeName}`);
  if (input.recognitionConfidence < 0 || input.recognitionConfidence > 100) {
    throw new DataError('Recognition confidence must be between 0 and 100.');
  }
  const vehicleType = db.vehicleTypes.find((t) => t.vehicleTypeId === vehicle.vehicleTypeId);
  const cameraCode = camera.cameraName.trim().split(/\s+/)[0] || 'CAM';

  const detection: VehicleDetection = {
    detectionId: nextId(db.vehicleDetections, 'detectionId'),
    cameraId: camera.cameraId,
    vehicleType: vehicleType?.typeName ?? null,
    vehicleBrand: vehicle.vehicleBrand,
    vehicleModel: vehicle.vehicleModel,
    vehicleColor: vehicle.vehicleColor,
    detectionTime: input.detectionTime,
    travelDirection: input.travelDirection.slice(0, 20),
    detectedSpeed: input.detectedSpeed,
    recognitionConfidence: input.recognitionConfidence,
    additionalData: { simulated: true },
    vehicleId: vehicle.vehicleId,
    vehicleTypeId: vehicle.vehicleTypeId,
    sessionId: input.sessionId,
  };
  db.vehicleDetections.push(detection);

  const media: DetectionMedia = {
    mediaId: nextId(db.detectionMedia, 'mediaId'),
    detectionId: detection.detectionId,
    mediaType: 'IMAGE',
    mediaReference: `EVD_SIM_${detection.detectionId}_${cameraCode}.jpg`,
    capturedAt: input.detectionTime,
    description: 'Plate capture (simulated)',
  };
  db.detectionMedia.push(media);

  const event = insertTrafficEvent({
    detectionId: detection.detectionId,
    cameraId: camera.cameraId,
    eventType: eventType.typeName,
    eventTypeId: eventType.eventTypeId,
    description: input.eventDescription,
    eventTime: input.detectionTime,
  });

  return respond({ detection, media: [media], event });
}

// ---------------------------------------------------------------------------
// traffic_events
// ---------------------------------------------------------------------------

export interface EventFilters {
  cameraIds?: number[];
  eventTypeIds?: number[];
  /** event_types.type_name values. */
  eventTypeNames?: string[];
  detectionId?: number;
  /** Inclusive ISO bounds on event_time. */
  from?: string;
  to?: string;
}

/** Events newest first. */
export async function getEvents(filters: EventFilters = {}): Promise<TrafficEvent[]> {
  const fromMs = filters.from ? new Date(filters.from).getTime() : -Infinity;
  const toMs = filters.to ? new Date(filters.to).getTime() : Infinity;
  const rows = db.trafficEvents.filter((e) => {
    const t = new Date(e.eventTime).getTime();
    return (
      (!filters.cameraIds || filters.cameraIds.includes(e.cameraId)) &&
      (!filters.eventTypeIds || (e.eventTypeId != null && filters.eventTypeIds.includes(e.eventTypeId))) &&
      (!filters.eventTypeNames || filters.eventTypeNames.includes(e.eventType)) &&
      (filters.detectionId == null || e.detectionId === filters.detectionId) &&
      t >= fromMs &&
      t <= toMs
    );
  });
  return respond(rows.sort(byTimeDesc((e) => e.eventTime)));
}

function insertTrafficEvent(input: Omit<TrafficEvent, 'eventId'>): TrafficEvent {
  const row: TrafficEvent = { ...input, eventId: nextId(db.trafficEvents, 'eventId') };
  db.trafficEvents.push(row);
  return row;
}

// ---------------------------------------------------------------------------
// simulator_sessions
// ---------------------------------------------------------------------------

export async function getSessions(): Promise<SimulatorSession[]> {
  return respond([...db.simulatorSessions].sort(byTimeDesc((s) => s.startTime)));
}

/** Starts a RUNNING session; any running session is STOPPED first (only one runs at a time). */
export async function startSession(sessionName: string, startTime: string = nowIso()): Promise<SimulatorSession> {
  db.simulatorSessions.forEach((s) => {
    if (s.sessionStatus === 'RUNNING') {
      s.sessionStatus = 'STOPPED';
      s.endTime = startTime;
    }
  });
  const sessionId = nextId(db.simulatorSessions, 'sessionId');
  const row: SimulatorSession = {
    sessionId,
    sessionName: sessionName.trim() || `Simulation #${sessionId}`,
    sessionDescription: null,
    startTime,
    endTime: null,
    sessionStatus: 'RUNNING',
    simulationConfig: {},
    notes: null,
  };
  db.simulatorSessions.push(row);
  return respond(row);
}

export async function stopSession(sessionId: number, endTime: string = nowIso()): Promise<SimulatorSession> {
  const session = requireRow(db.simulatorSessions.find((s) => s.sessionId === sessionId), 'Simulator session');
  session.sessionStatus = 'STOPPED';
  session.endTime = endTime;
  return respond(session);
}

// ---------------------------------------------------------------------------
// camera_maintenance
// ---------------------------------------------------------------------------

export type MaintenanceInput = Omit<CameraMaintenance, 'maintenanceId' | 'completionDate'>;

export async function getMaintenance(): Promise<CameraMaintenance[]> {
  return respond([...db.cameraMaintenance].sort(byTimeDesc((m) => m.maintenanceDate)));
}

/** Camera status that follows a maintenance status (IN_PROGRESS -> MAINTENANCE, COMPLETED -> ACTIVE). */
function cameraStatusForMaintenance(status: DbMaintenanceStatus): DbCameraStatus | null {
  if (status === 'IN_PROGRESS') return 'MAINTENANCE';
  if (status === 'COMPLETED') return 'ACTIVE';
  return null;
}

export async function addMaintenance(input: MaintenanceInput, at: string = nowIso()): Promise<CameraMaintenance> {
  requireRow(db.cameras.find((c) => c.cameraId === input.cameraId), 'Camera');
  const row: CameraMaintenance = {
    ...input,
    maintenanceId: nextId(db.cameraMaintenance, 'maintenanceId'),
    completionDate: input.maintenanceStatus === 'COMPLETED' ? at : null,
  };
  db.cameraMaintenance.push(row);
  if (input.maintenanceStatus === 'IN_PROGRESS') {
    await setCameraStatus(input.cameraId, 'MAINTENANCE', { at, notes: `Maintenance: ${input.maintenanceType}` });
  }
  return respond(row);
}

/** Updates the status, sets completion_date, and moves the camera's status along with it. */
export async function updateMaintenanceStatus(
  maintenanceId: number,
  status: DbMaintenanceStatus,
  at: string = nowIso(),
): Promise<CameraMaintenance> {
  const row = requireRow(db.cameraMaintenance.find((m) => m.maintenanceId === maintenanceId), 'Maintenance record');
  row.maintenanceStatus = status;
  row.completionDate = status === 'COMPLETED' ? at : null;
  const cameraStatus = cameraStatusForMaintenance(status);
  if (cameraStatus) {
    await setCameraStatus(row.cameraId, cameraStatus, { at, notes: `Maintenance ${status.toLowerCase()}` });
  }
  return respond(row);
}
