/**
 * All data access goes through these async functions, backed by Supabase (supabase-js,
 * straight from the browser; row level security in db/migrations/004_rls.sql decides
 * what each role may read and write). Records are DB-shaped (see src/types/arsas.ts):
 * snake_case columns become camelCase fields here and nowhere else, and timestamps are
 * returned as ISO strings in WIB (+07:00).
 *
 * Every failure is thrown as a DataError with a message that can be shown to staff.
 */
import type { PostgrestError } from '@supabase/supabase-js';
import { getSupabase } from '../lib/supabase';
import { NETWORK_MESSAGE, isNetworkError } from '../lib/errors';
import { toWibIso } from '../utils/formatters';
import { userRoleToDb, userRoleToUi } from './mappings';
import type {
  AppUser,
  Camera,
  CameraLocation,
  CameraMaintenance,
  CameraStatusLog,
  DbCameraStatus,
  DbMaintenanceStatus,
  DetectionMedia,
  EventType,
  SimulatorSession,
  TrafficEvent,
  UserRole,
  Vehicle,
  VehicleDetection,
  VehicleType,
} from '../types/arsas';

// ---------------------------------------------------------------------------
// Errors
// ---------------------------------------------------------------------------

export type DataErrorKind = 'network' | 'permission' | 'session' | 'conflict' | 'not-found' | 'busy' | 'other';

export class DataError extends Error {
  readonly kind: DataErrorKind;
  constructor(message: string, kind: DataErrorKind = 'other') {
    super(message);
    this.name = 'DataError';
    this.kind = kind;
  }
}

interface ErrorContext {
  /** What was being attempted, e.g. "delete this vehicle". */
  action?: string;
  /** Message for a foreign key violation (the record is still referenced). */
  inUse?: string;
  /** Message for a unique violation. */
  duplicate?: string;
}

const PERMISSION = (ctx: ErrorContext) =>
  new DataError(`You don't have permission to ${ctx.action ?? 'do this'}.`, 'permission');

function toDataError(err: unknown, ctx: ErrorContext = {}): DataError {
  if (err instanceof DataError) return err;
  if (isNetworkError(err)) return new DataError(NETWORK_MESSAGE, 'network');
  const pg = (err ?? {}) as Partial<PostgrestError>;
  const message = pg.message ?? (err instanceof Error ? err.message : 'Something went wrong.');
  if (isNetworkError(message)) return new DataError(NETWORK_MESSAGE, 'network');
  switch (pg.code) {
    case '42501':
      return PERMISSION(ctx);
    case 'PGRST301':
    case 'PGRST303':
      return new DataError('Your session has expired. Sign in again.', 'session');
    case '23503':
      return new DataError(ctx.inUse ?? 'This record is still used by other records.', 'conflict');
    case '23505':
      return new DataError(ctx.duplicate ?? 'A record with the same name already exists.', 'conflict');
    case '23514':
      return new DataError(`A value is not allowed (${message}).`, 'other');
    case 'P0002':
      return new DataError(message, 'not-found');
  }
  if (/row-level security|permission denied/i.test(message)) return PERMISSION(ctx);
  if (/jwt expired/i.test(message)) return new DataError('Your session has expired. Sign in again.', 'session');
  return new DataError(message, 'other');
}

/** Returns the data of a Supabase response, or throws a DataError. */
function check<T = Row>(res: { data: unknown; error: PostgrestError | null }, ctx: ErrorContext = {}): T {
  if (res.error) throw toDataError(res.error, ctx);
  return res.data as T;
}

/** For update/delete with .select(): RLS hides rows it refuses, so 0 rows means "not allowed". */
function checkAffected(res: { data: unknown; error: PostgrestError | null }, ctx: ErrorContext): Row[] {
  const rows = check<Row[] | null>(res, ctx) ?? [];
  if (rows.length === 0) throw PERMISSION(ctx);
  return rows;
}

/** Runs a call and turns anything it throws (network errors included) into a DataError. */
async function guarded<T>(fn: () => Promise<T>, ctx: ErrorContext = {}): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    throw toDataError(err, ctx);
  }
}

// ---------------------------------------------------------------------------
// Row mapping (snake_case <-> camelCase)
// ---------------------------------------------------------------------------

type Row = Record<string, unknown>;

const TIMESTAMP_FIELDS = new Set([
  'createdAt',
  'statusChangedAt',
  'maintenanceDate',
  'completionDate',
  'detectionTime',
  'capturedAt',
  'eventTime',
  'startTime',
  'endTime',
]);

/** App-only fields that are optional in the types: a NULL column becomes "absent". */
const OPTIONAL_FIELDS = new Set(['area', 'locationType', 'streamUrl', 'isWatchlisted']);

const camel = (k: string) => k.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
const snake = (k: string) => k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

function fromRow<T>(row: Row): T {
  const out: Row = {};
  for (const [key, value] of Object.entries(row)) {
    const field = camel(key);
    if (value === null && OPTIONAL_FIELDS.has(field)) continue;
    out[field] = TIMESTAMP_FIELDS.has(field) && typeof value === 'string' ? toWibIso(Date.parse(value)) : value;
  }
  return out as T;
}

const fromRows = <T>(rows: Row[] | null): T[] => (rows ?? []).map((r) => fromRow<T>(r));

/** camelCase record -> column values. Undefined fields are left out. */
function toRow(obj: object, omit: string[] = []): Row {
  const out: Row = {};
  for (const [field, value] of Object.entries(obj)) {
    if (value === undefined || omit.includes(field)) continue;
    out[snake(field)] = value;
  }
  return out;
}

const db = () => getSupabase();

/** PostgREST returns at most 1000 rows per request; this reads every page. */
async function selectAll(
  page: (from: number, to: number) => PromiseLike<{ data: Row[] | null; error: PostgrestError | null }>,
): Promise<Row[]> {
  const size = 1000;
  const all: Row[] = [];
  for (let from = 0; ; from += size) {
    const rows = check<Row[] | null>(await page(from, from + size - 1)) ?? [];
    all.push(...rows);
    if (rows.length < size) return all;
  }
}

function nowIso(): string {
  return toWibIso(Date.now());
}

// ---------------------------------------------------------------------------
// camera_locations
// ---------------------------------------------------------------------------

export type CameraLocationInput = Omit<CameraLocation, 'locationId' | 'createdAt'>;

export async function getCameraLocations(): Promise<CameraLocation[]> {
  return guarded(async () =>
    fromRows<CameraLocation>(
      await selectAll((a, b) => db().from('camera_locations').select('*').order('location_id').range(a, b)),
    ),
  );
}

export async function createCameraLocation(input: CameraLocationInput): Promise<CameraLocation> {
  const ctx = { action: 'add locations' };
  return guarded(async () => {
    const row = check(await db().from('camera_locations').insert(toRow(input)).select().single(), ctx);
    return fromRow<CameraLocation>(row);
  }, ctx);
}

export async function updateCameraLocation(location: CameraLocation): Promise<CameraLocation> {
  const ctx = { action: 'change locations' };
  return guarded(async () => {
    const values = { area: null, locationType: null, ...location };
    const [row] = checkAffected(
      await db()
        .from('camera_locations')
        .update(toRow(values, ['locationId', 'createdAt']))
        .eq('location_id', location.locationId)
        .select(),
      ctx,
    );
    return fromRow<CameraLocation>(row);
  }, ctx);
}

export async function deleteCameraLocation(locationId: number): Promise<void> {
  const ctx = { action: 'delete locations', inUse: 'Cameras are mounted at this location.' };
  await guarded(async () => {
    checkAffected(await db().from('camera_locations').delete().eq('location_id', locationId).select('location_id'), ctx);
  }, ctx);
}

// ---------------------------------------------------------------------------
// cameras, camera_status_logs
// ---------------------------------------------------------------------------

export type CameraInput = Omit<Camera, 'cameraId' | 'createdAt'>;

export async function getCameras(): Promise<Camera[]> {
  return guarded(async () =>
    fromRows<Camera>(await selectAll((a, b) => db().from('cameras').select('*').order('camera_id').range(a, b))),
  );
}

async function insertStatusLog(cameraId: number, status: DbCameraStatus, at: string, notes: string | null) {
  const row = check(
    await db()
      .from('camera_status_logs')
      .insert({ camera_id: cameraId, camera_status: status, status_changed_at: at, notes })
      .select()
      .single(),
    { action: 'log camera status changes' },
  );
  return fromRow<CameraStatusLog>(row);
}

export async function createCamera(input: CameraInput): Promise<Camera> {
  const ctx = { action: 'register cameras' };
  return guarded(async () => {
    const camera = fromRow<Camera>(check(await db().from('cameras').insert(toRow(input)).select().single(), ctx));
    await insertStatusLog(camera.cameraId, camera.cameraStatus, camera.createdAt, 'Camera registered');
    return camera;
  }, ctx);
}

export async function updateCamera(camera: Camera): Promise<Camera> {
  const ctx = { action: 'change camera details' };
  return guarded(async () => {
    const before = check<{ camera_status: string } | null>(
      await db().from('cameras').select('camera_status').eq('camera_id', camera.cameraId).maybeSingle(),
      ctx,
    );
    if (!before) throw new DataError('Camera not found.', 'not-found');
    const values = { streamUrl: null, ...camera };
    const [row] = checkAffected(
      await db()
        .from('cameras')
        .update(toRow(values, ['cameraId', 'createdAt']))
        .eq('camera_id', camera.cameraId)
        .select(),
      ctx,
    );
    if (before.camera_status !== camera.cameraStatus) {
      await insertStatusLog(camera.cameraId, camera.cameraStatus, nowIso(), 'Changed in camera settings');
    }
    return fromRow<Camera>(row);
  }, ctx);
}

/** Records that point at a camera. A camera with any of them cannot be deleted. */
export interface CameraUsage {
  detections: number;
  events: number;
  maintenance: number;
}

async function countFor(table: string, cameraId: number): Promise<number> {
  const res = await db().from(table).select('*', { count: 'exact', head: true }).eq('camera_id', cameraId);
  if (res.error) throw toDataError(res.error);
  return res.count ?? 0;
}

export async function getCameraUsage(cameraId: number): Promise<CameraUsage> {
  return guarded(async () => {
    const [detections, events, maintenance] = await Promise.all([
      countFor('vehicle_detections', cameraId),
      countFor('traffic_events', cameraId),
      countFor('camera_maintenance', cameraId),
    ]);
    return { detections, events, maintenance };
  });
}

/**
 * Deletes a camera that has no detections, events or maintenance records (the foreign keys
 * have no ON DELETE CASCADE). Cameras with history should be set INACTIVE instead.
 * Its status log goes with it: it only describes the camera itself.
 */
export async function deleteCamera(cameraId: number): Promise<void> {
  const ctx = {
    action: 'delete cameras',
    inUse: 'This camera has recorded history. Deactivate it instead.',
  };
  await guarded(async () => {
    const usage = await getCameraUsage(cameraId);
    if (usage.detections + usage.events + usage.maintenance > 0) {
      throw new DataError(ctx.inUse, 'conflict');
    }
    check(await db().from('camera_status_logs').delete().eq('camera_id', cameraId), ctx);
    checkAffected(await db().from('cameras').delete().eq('camera_id', cameraId).select('camera_id'), ctx);
  }, ctx);
}

export interface SetCameraStatusResult {
  camera: Camera;
  statusLog: CameraStatusLog;
  /** CAMERA_OFFLINE event created when the camera goes INACTIVE. */
  event: TrafficEvent | null;
}

/**
 * Changes a camera's status, writes camera_status_logs and, for INACTIVE, a CAMERA_OFFLINE
 * event, in one transaction (database function set_camera_status).
 */
export async function setCameraStatus(
  cameraId: number,
  status: DbCameraStatus,
  options: { at?: string; notes?: string } = {},
): Promise<SetCameraStatusResult> {
  const ctx = { action: 'change camera status' };
  return guarded(async () => {
    const data = check(
      await db().rpc('set_camera_status', {
        p_camera_id: cameraId,
        p_status: status,
        p_at: options.at ?? nowIso(),
        p_notes: options.notes ?? null,
      }),
      ctx,
    ) as { camera: Row; status_log: Row; event: Row | null };
    return {
      camera: fromRow<Camera>(data.camera),
      statusLog: fromRow<CameraStatusLog>(data.status_log),
      event: data.event ? fromRow<TrafficEvent>(data.event) : null,
    };
  }, ctx);
}

export async function getCameraStatusLogs(cameraId?: number): Promise<CameraStatusLog[]> {
  return guarded(async () =>
    fromRows<CameraStatusLog>(
      await selectAll((a, b) => {
        let q = db().from('camera_status_logs').select('*');
        if (cameraId != null) q = q.eq('camera_id', cameraId);
        return q.order('status_changed_at', { ascending: false }).range(a, b);
      }),
    ),
  );
}

// ---------------------------------------------------------------------------
// vehicle_types, vehicles
// ---------------------------------------------------------------------------

export type VehicleTypeInput = Omit<VehicleType, 'vehicleTypeId'>;

export async function getVehicleTypes(): Promise<VehicleType[]> {
  return guarded(async () =>
    fromRows<VehicleType>(
      await selectAll((a, b) => db().from('vehicle_types').select('*').order('vehicle_type_id').range(a, b)),
    ),
  );
}

export async function createVehicleType(input: VehicleTypeInput): Promise<VehicleType> {
  const ctx = { action: 'add vehicle types', duplicate: `Vehicle type ${input.typeName} already exists.` };
  return guarded(
    async () => fromRow<VehicleType>(check(await db().from('vehicle_types').insert(toRow(input)).select().single(), ctx)),
    ctx,
  );
}

export async function updateVehicleType(type: VehicleType): Promise<VehicleType> {
  const ctx = { action: 'change vehicle types', duplicate: `Vehicle type ${type.typeName} already exists.` };
  return guarded(async () => {
    const [row] = checkAffected(
      await db()
        .from('vehicle_types')
        .update(toRow(type, ['vehicleTypeId']))
        .eq('vehicle_type_id', type.vehicleTypeId)
        .select(),
      ctx,
    );
    return fromRow<VehicleType>(row);
  }, ctx);
}

export async function deleteVehicleType(vehicleTypeId: number): Promise<void> {
  const ctx = { action: 'delete vehicle types', inUse: 'Vehicles or detections use this vehicle type.' };
  await guarded(async () => {
    checkAffected(
      await db().from('vehicle_types').delete().eq('vehicle_type_id', vehicleTypeId).select('vehicle_type_id'),
      ctx,
    );
  }, ctx);
}

export type VehicleInput = Omit<Vehicle, 'vehicleId' | 'createdAt'>;

export async function getVehicles(): Promise<Vehicle[]> {
  return guarded(async () =>
    fromRows<Vehicle>(await selectAll((a, b) => db().from('vehicles').select('*').order('vehicle_id').range(a, b))),
  );
}

export async function createVehicle(input: VehicleInput): Promise<Vehicle> {
  const ctx = { action: 'register vehicles', duplicate: `Plate ${input.simulatedIdentifier} is already registered.` };
  return guarded(
    async () => fromRow<Vehicle>(check(await db().from('vehicles').insert(toRow(input)).select().single(), ctx)),
    ctx,
  );
}

export async function updateVehicle(vehicle: Vehicle): Promise<Vehicle> {
  const ctx = { action: 'change vehicles', duplicate: `Plate ${vehicle.simulatedIdentifier} is already registered.` };
  return guarded(async () => {
    const values = { isWatchlisted: null, ...vehicle };
    const [row] = checkAffected(
      await db()
        .from('vehicles')
        .update(toRow(values, ['vehicleId', 'createdAt']))
        .eq('vehicle_id', vehicle.vehicleId)
        .select(),
      ctx,
    );
    return fromRow<Vehicle>(row);
  }, ctx);
}

export async function deleteVehicle(vehicleId: number): Promise<void> {
  const ctx = { action: 'delete vehicles', inUse: 'This vehicle has recorded detections.' };
  await guarded(async () => {
    checkAffected(await db().from('vehicles').delete().eq('vehicle_id', vehicleId).select('vehicle_id'), ctx);
  }, ctx);
}

// ---------------------------------------------------------------------------
// event_types
// ---------------------------------------------------------------------------

export type EventTypeInput = Omit<EventType, 'eventTypeId'>;

export async function getEventTypes(): Promise<EventType[]> {
  return guarded(async () =>
    fromRows<EventType>(
      await selectAll((a, b) => db().from('event_types').select('*').order('event_type_id').range(a, b)),
    ),
  );
}

export async function getEventTypeByName(typeName: string): Promise<EventType | null> {
  return guarded(async () => {
    const row = check<Row | null>(await db().from('event_types').select('*').eq('type_name', typeName).maybeSingle());
    return row ? fromRow<EventType>(row) : null;
  });
}

export async function createEventType(input: EventTypeInput): Promise<EventType> {
  const ctx = { action: 'add event types', duplicate: `Event type ${input.typeName} already exists.` };
  return guarded(
    async () => fromRow<EventType>(check(await db().from('event_types').insert(toRow(input)).select().single(), ctx)),
    ctx,
  );
}

export async function updateEventType(type: EventType): Promise<EventType> {
  const ctx = { action: 'change event types', duplicate: `Event type ${type.typeName} already exists.` };
  return guarded(async () => {
    const [row] = checkAffected(
      await db()
        .from('event_types')
        .update(toRow(type, ['eventTypeId']))
        .eq('event_type_id', type.eventTypeId)
        .select(),
      ctx,
    );
    // traffic_events.event_type is a text copy of the name; keep it in step.
    check(
      await db()
        .from('traffic_events')
        .update({ event_type: type.typeName })
        .eq('event_type_id', type.eventTypeId)
        .neq('event_type', type.typeName),
      ctx,
    );
    return fromRow<EventType>(row);
  }, ctx);
}

export async function deleteEventType(eventTypeId: number): Promise<void> {
  const ctx = { action: 'delete event types', inUse: 'Recorded events use this event type.' };
  await guarded(async () => {
    checkAffected(
      await db().from('event_types').delete().eq('event_type_id', eventTypeId).select('event_type_id'),
      ctx,
    );
  }, ctx);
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
  return guarded(async () =>
    fromRows<VehicleDetection>(
      await selectAll((a, b) => {
        // license_plate_encrypted is never read: the plate comes from vehicles.
        let q = db()
          .from('vehicle_detections')
          .select(
            'detection_id, camera_id, vehicle_type, vehicle_brand, vehicle_model, vehicle_color, detection_time, ' +
              'travel_direction, detected_speed, recognition_confidence, additional_data, vehicle_id, ' +
              'vehicle_type_id, session_id',
          );
        if (filters.cameraIds) q = q.in('camera_id', filters.cameraIds);
        if (filters.sessionId != null) q = q.eq('session_id', filters.sessionId);
        if (filters.vehicleId != null) q = q.eq('vehicle_id', filters.vehicleId);
        return q
          .order('detection_time', { ascending: false })
          .order('detection_id', { ascending: false })
          .range(a, b) as unknown as PromiseLike<{ data: Row[] | null; error: PostgrestError | null }>;
      }),
    ),
  );
}

/** All media, or the media of one detection. */
export async function getDetectionMedia(detectionId?: number): Promise<DetectionMedia[]> {
  return guarded(async () =>
    fromRows<DetectionMedia>(
      await selectAll((a, b) => {
        let q = db().from('detection_media').select('*');
        if (detectionId != null) q = q.eq('detection_id', detectionId);
        return q.order('media_id').range(a, b);
      }),
    ),
  );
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

/** At most one simulated vehicle (detection + image + event) is written per this interval. */
export const SIMULATOR_MIN_INTERVAL_MS = 3000;
/** Simulated vehicles that may wait for their turn; more are refused. */
const SIMULATOR_MAX_QUEUE = 5;

let simulatorChain: Promise<unknown> = Promise.resolve();
let simulatorLastWrite = 0;
let simulatorPending = 0;

/** Simulated vehicles waiting to be written (including the one being written). */
export function pendingSimulatedWrites(): number {
  return simulatorPending;
}

const sleep = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

/**
 * Records a simulated detection with its evidence image and its traffic event, in one
 * transaction (database function record_simulated_detection). Writes are queued so that
 * at most one simulated vehicle is stored every 3 seconds, to keep the free tier small.
 */
export async function recordSimulatedDetection(input: SimulatedDetectionInput): Promise<SimulatedDetectionResult> {
  if (input.recognitionConfidence < 0 || input.recognitionConfidence > 100) {
    throw new DataError('Recognition confidence must be between 0 and 100.');
  }
  if (simulatorPending >= SIMULATOR_MAX_QUEUE) {
    throw new DataError(
      `The simulator is busy: ${simulatorPending} vehicles are waiting to be saved. Try again in a few seconds.`,
      'busy',
    );
  }
  simulatorPending += 1;
  const turn = simulatorChain.then(async () => {
    const wait = simulatorLastWrite + SIMULATOR_MIN_INTERVAL_MS - Date.now();
    if (wait > 0) await sleep(wait);
    try {
      return await writeSimulatedDetection(input);
    } finally {
      simulatorLastWrite = Date.now();
    }
  });
  simulatorChain = turn.catch(() => undefined);
  try {
    return await turn;
  } finally {
    simulatorPending -= 1;
  }
}

async function writeSimulatedDetection(input: SimulatedDetectionInput): Promise<SimulatedDetectionResult> {
  const ctx = { action: 'record simulated detections' };
  return guarded(async () => {
    const data = check(
      await db().rpc('record_simulated_detection', {
        p_camera_id: input.cameraId,
        p_vehicle_id: input.vehicleId,
        p_session_id: input.sessionId,
        p_detection_time: input.detectionTime,
        p_detected_speed: input.detectedSpeed,
        p_travel_direction: input.travelDirection,
        p_recognition_confidence: input.recognitionConfidence,
        p_event_type_name: input.eventTypeName,
        p_event_description: input.eventDescription,
      }),
      ctx,
    ) as { detection: Row; media: Row[]; event: Row };
    return {
      detection: fromRow<VehicleDetection>(data.detection),
      media: fromRows<DetectionMedia>(data.media),
      event: fromRow<TrafficEvent>(data.event),
    };
  }, ctx);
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
  return guarded(async () =>
    fromRows<TrafficEvent>(
      await selectAll((a, b) => {
        let q = db().from('traffic_events').select('*');
        if (filters.cameraIds) q = q.in('camera_id', filters.cameraIds);
        if (filters.eventTypeIds) q = q.in('event_type_id', filters.eventTypeIds);
        if (filters.eventTypeNames) q = q.in('event_type', filters.eventTypeNames);
        if (filters.detectionId != null) q = q.eq('detection_id', filters.detectionId);
        if (filters.from) q = q.gte('event_time', filters.from);
        if (filters.to) q = q.lte('event_time', filters.to);
        return q
          .order('event_time', { ascending: false })
          .order('event_id', { ascending: false })
          .range(a, b);
      }),
    ),
  );
}

// ---------------------------------------------------------------------------
// simulator_sessions
// ---------------------------------------------------------------------------

export async function getSessions(): Promise<SimulatorSession[]> {
  return guarded(async () =>
    fromRows<SimulatorSession>(
      await selectAll((a, b) =>
        db().from('simulator_sessions').select('*').order('start_time', { ascending: false }).range(a, b),
      ),
    ),
  );
}

/** Starts a RUNNING session; any running session is STOPPED first (only one runs at a time). */
export async function startSession(sessionName: string, startTime: string = nowIso()): Promise<SimulatorSession> {
  const ctx = { action: 'start simulations' };
  return guarded(async () => {
    check(
      await db()
        .from('simulator_sessions')
        .update({ session_status: 'STOPPED', end_time: startTime })
        .eq('session_status', 'RUNNING'),
      ctx,
    );
    const name = sessionName.trim();
    let row = check(
      await db()
        .from('simulator_sessions')
        .insert({ session_name: name || 'Simulation', start_time: startTime, session_status: 'RUNNING' })
        .select()
        .single(),
      ctx,
    ) as Row;
    if (!name) {
      // Unnamed sessions are called after their id, which is only known now.
      [row] = checkAffected(
        await db()
          .from('simulator_sessions')
          .update({ session_name: `Simulation #${row.session_id}` })
          .eq('session_id', row.session_id as number)
          .select(),
        ctx,
      );
    }
    return fromRow<SimulatorSession>(row);
  }, ctx);
}

/** Stops a session and sets its end_time. */
export async function stopSession(sessionId: number, endTime: string = nowIso()): Promise<SimulatorSession> {
  const ctx = { action: 'stop simulations' };
  return guarded(async () => {
    const [row] = checkAffected(
      await db()
        .from('simulator_sessions')
        .update({ session_status: 'STOPPED', end_time: endTime })
        .eq('session_id', sessionId)
        .select(),
      ctx,
    );
    return fromRow<SimulatorSession>(row);
  }, ctx);
}

// ---------------------------------------------------------------------------
// camera_maintenance
// ---------------------------------------------------------------------------

export type MaintenanceInput = Omit<CameraMaintenance, 'maintenanceId' | 'completionDate'>;

export async function getMaintenance(): Promise<CameraMaintenance[]> {
  return guarded(async () =>
    fromRows<CameraMaintenance>(
      await selectAll((a, b) =>
        db()
          .from('camera_maintenance')
          .select('*')
          .order('maintenance_date', { ascending: false })
          .order('maintenance_id', { ascending: false })
          .range(a, b),
      ),
    ),
  );
}

/** Camera status that follows a maintenance status (IN_PROGRESS -> MAINTENANCE, COMPLETED -> ACTIVE). */
function cameraStatusForMaintenance(status: DbMaintenanceStatus): DbCameraStatus | null {
  if (status === 'IN_PROGRESS') return 'MAINTENANCE';
  if (status === 'COMPLETED') return 'ACTIVE';
  return null;
}

export async function addMaintenance(input: MaintenanceInput, at: string = nowIso()): Promise<CameraMaintenance> {
  const ctx = { action: 'record maintenance' };
  return guarded(async () => {
    const row = check(
      await db()
        .from('camera_maintenance')
        .insert(toRow({ ...input, completionDate: input.maintenanceStatus === 'COMPLETED' ? at : null }))
        .select()
        .single(),
      ctx,
    );
    if (input.maintenanceStatus === 'IN_PROGRESS') {
      await setCameraStatus(input.cameraId, 'MAINTENANCE', { at, notes: `Maintenance: ${input.maintenanceType}` });
    }
    return fromRow<CameraMaintenance>(row);
  }, ctx);
}

/** Updates the status, sets completion_date, and moves the camera's status along with it. */
export async function updateMaintenanceStatus(
  maintenanceId: number,
  status: DbMaintenanceStatus,
  at: string = nowIso(),
): Promise<CameraMaintenance> {
  const ctx = { action: 'update maintenance' };
  return guarded(async () => {
    const [row] = checkAffected(
      await db()
        .from('camera_maintenance')
        .update({ maintenance_status: status, completion_date: status === 'COMPLETED' ? at : null })
        .eq('maintenance_id', maintenanceId)
        .select(),
      ctx,
    );
    const record = fromRow<CameraMaintenance>(row);
    const cameraStatus = cameraStatusForMaintenance(status);
    if (cameraStatus) {
      await setCameraStatus(record.cameraId, cameraStatus, { at, notes: `Maintenance ${status.toLowerCase()}` });
    }
    return record;
  }, ctx);
}

// ---------------------------------------------------------------------------
// profiles (Settings → Users, Admin only)
// ---------------------------------------------------------------------------

/** Every account, waiting-for-access ones first, then newest first. Admins see all rows. */
export async function getUsers(): Promise<AppUser[]> {
  return guarded(async () => {
    const rows = await selectAll((a, b) =>
      db()
        .from('profiles')
        .select('id, full_name, email, badge_id, role, created_at')
        .order('created_at', { ascending: false })
        .range(a, b),
    );
    return rows
      .map(
        (r): AppUser => ({
          id: r.id as string,
          fullName: (r.full_name as string | null) ?? null,
          email: (r.email as string | null) ?? null,
          badgeId: (r.badge_id as string | null) ?? null,
          role: userRoleToUi((r.role as string | null) ?? null),
          createdAt: toWibIso(Date.parse(r.created_at as string)),
        }),
      )
      .sort((a, b) => Number(a.role !== null) - Number(b.role !== null));
  });
}

/** Gives a user a role, or removes it (null). Admins cannot change their own role. */
export async function setUserRole(userId: string, role: UserRole | null): Promise<void> {
  const ctx = { action: "change this user's role (admins only, and not your own)" };
  await guarded(async () => {
    checkAffected(
      await db().from('profiles').update({ role: userRoleToDb(role) }).eq('id', userId).select('id'),
      ctx,
    );
  }, ctx);
}
