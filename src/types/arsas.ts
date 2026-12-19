/**
 * Data types mirror the tables in db/test_db_localhost-2026_12_10_17_00_44-dump.sql:
 * one interface per table, camelCase names of the same columns, bigint ids as numbers,
 * timestamptz as ISO strings with +07:00, date as 'YYYY-MM-DD', numeric as number.
 *
 * Fields marked "EXTRA (not in DB)" exist only in the app and are always optional.
 * See src/data/mappings.ts for converting DB enum values to what the UI shows.
 */

// ---------------------------------------------------------------------------
// DB enums (CHECK constraints)
// ---------------------------------------------------------------------------

/** cameras.camera_status, camera_status_logs.camera_status */
export type DbCameraStatus = 'ACTIVE' | 'INACTIVE' | 'MAINTENANCE';
/** camera_maintenance.maintenance_status */
export type DbMaintenanceStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
/** event_types.severity */
export type DbSeverity = 'INFO' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
/** simulator_sessions.session_status */
export type DbSessionStatus = 'RUNNING' | 'STOPPED' | 'COMPLETED' | 'FAILED';
/** detection_media.media_type */
export type DbMediaType = 'IMAGE' | 'VIDEO';

/**
 * event_types.type_name values the app relies on. The first five are seeded in the DB;
 * the rest are added by the app (see db/proposed_changes.sql).
 */
export const EVENT_TYPE_NAMES = {
  speeding: 'SPEEDING',
  vehicleDetected: 'VEHICLE_DETECTED',
  cameraOffline: 'CAMERA_OFFLINE',
  unusualActivity: 'UNUSUAL_ACTIVITY',
  other: 'OTHER',
  watchlistMatch: 'WATCHLIST_MATCH',
  wrongWay: 'WRONG_WAY',
  redLight: 'RED_LIGHT',
  movementDetected: 'MOVEMENT_DETECTED',
} as const;
export type KnownEventTypeName = (typeof EVENT_TYPE_NAMES)[keyof typeof EVENT_TYPE_NAMES];

// ---------------------------------------------------------------------------
// UI enums (what the screens show; converted in src/data/mappings.ts)
// ---------------------------------------------------------------------------

export type CameraStatus = 'online' | 'offline' | 'maintenance';
export type EventSeverity = 'info' | 'low' | 'medium' | 'high' | 'critical';
export type MaintenanceStatus = 'Scheduled' | 'In Progress' | 'Completed';

// ---------------------------------------------------------------------------
// Tables
// ---------------------------------------------------------------------------

/** The five administrative cities (areas) of Jakarta. */
export const JAKARTA_AREAS = [
  'Central Jakarta',
  'North Jakarta',
  'West Jakarta',
  'South Jakarta',
  'East Jakarta',
] as const;
export type JakartaArea = (typeof JAKARTA_AREAS)[number];

export const LOCATION_TYPES = ['Main road', 'Toll gate', 'Toll road', 'Port', 'School zone'] as const;
export type LocationType = (typeof LOCATION_TYPES)[number];

/** camera_locations */
export interface CameraLocation {
  locationId: number;
  locationName: string;
  locationDescription: string | null;
  latitude: number | null;
  longitude: number | null;
  createdAt: string;
  /** EXTRA (not in DB): Jakarta area, used by the area filter. */
  area?: JakartaArea;
  /** EXTRA (not in DB): road type, picks the simulated camera scene. */
  locationType?: LocationType;
}

/** cameras */
export interface Camera {
  cameraId: number;
  /** Display name everywhere in the UI. */
  cameraName: string;
  locationDescription: string;
  latitude: number | null;
  longitude: number | null;
  installationDate: string | null;
  cameraStatus: DbCameraStatus;
  createdAt: string;
  locationId: number | null;
  speedLimitKmh: number | null;
  /**
   * EXTRA (not in DB): optional video stream (HLS .m3u8 or a direct video file URL).
   * Empty means the camera shows the simulated scene.
   */
  streamUrl?: string;
}

/** camera_status_logs */
export interface CameraStatusLog {
  statusLogId: number;
  cameraId: number;
  cameraStatus: DbCameraStatus;
  statusChangedAt: string;
  notes: string | null;
}

/** camera_maintenance */
export interface CameraMaintenance {
  maintenanceId: number;
  cameraId: number;
  maintenanceType: string;
  description: string | null;
  maintenanceDate: string;
  completionDate: string | null;
  maintenanceStatus: DbMaintenanceStatus;
  technicianName: string | null;
  notes: string | null;
}

/** vehicle_types */
export interface VehicleType {
  vehicleTypeId: number;
  typeName: string;
  description: string | null;
}

/** vehicles. simulatedIdentifier is the plate shown in the UI. */
export interface Vehicle {
  vehicleId: number;
  simulatedIdentifier: string;
  vehicleTypeId: number | null;
  vehicleBrand: string | null;
  vehicleModel: string | null;
  vehicleColor: string | null;
  createdAt: string;
  notes: string | null;
  /** EXTRA (not in DB): vehicle is on the watchlist. */
  isWatchlisted?: boolean;
}

/**
 * vehicle_detections. The plate is not stored here: it comes from
 * vehicles.simulated_identifier via vehicleId. license_plate_encrypted is never read or
 * written by the app, and evidence_reference is replaced by detection_media.
 */
export interface VehicleDetection {
  detectionId: number;
  cameraId: number;
  /** Legacy text copy of vehicle_types.type_name. */
  vehicleType: string | null;
  vehicleBrand: string | null;
  vehicleModel: string | null;
  vehicleColor: string | null;
  detectionTime: string;
  /** varchar(20) */
  travelDirection: string | null;
  detectedSpeed: number | null;
  /** 0-100 */
  recognitionConfidence: number | null;
  /** jsonb. The app sets { wrongWay: true } for wrong-way detections. */
  additionalData: Record<string, unknown>;
  vehicleId: number | null;
  vehicleTypeId: number | null;
  sessionId: number | null;
}

/** detection_media */
export interface DetectionMedia {
  mediaId: number;
  detectionId: number;
  mediaType: DbMediaType;
  mediaReference: string;
  capturedAt: string;
  description: string | null;
}

/** event_types */
export interface EventType {
  eventTypeId: number;
  /** UPPER_SNAKE code, unique. Look event types up by this, not by id. */
  typeName: string;
  description: string | null;
  severity: DbSeverity;
}

/**
 * traffic_events. cameraId and a nullable detectionId are proposed DB changes
 * (db/proposed_changes.sql): camera-offline events have no detection.
 */
export interface TrafficEvent {
  eventId: number;
  detectionId: number | null;
  /** PROPOSED (not yet in DB). */
  cameraId: number;
  /** Text copy of event_types.type_name. */
  eventType: string;
  description: string | null;
  eventTime: string;
  eventTypeId: number | null;
}

/** simulator_sessions */
export interface SimulatorSession {
  sessionId: number;
  sessionName: string;
  sessionDescription: string | null;
  startTime: string;
  endTime: string | null;
  sessionStatus: DbSessionStatus;
  simulationConfig: Record<string, unknown>;
  notes: string | null;
}

// ---------------------------------------------------------------------------
// App-only types
// ---------------------------------------------------------------------------

export type UserRole = 'Admin' | 'Operator' | 'Viewer';

/** profiles.role */
export type DbUserRole = 'admin' | 'operator' | 'viewer';

/** The signed-in user, from profiles (role is never taken from user_metadata). */
export interface UserProfile {
  /** auth.users.id / profiles.id */
  id: string;
  name: string;
  role: UserRole;
  email: string;
  /** profiles.badge_id: staff badge shown in the top bar. */
  badgeId?: string;
}

/** profiles, as listed in Settings → Users. role null means "waiting for access". */
export interface AppUser {
  id: string;
  fullName: string | null;
  email: string | null;
  badgeId: string | null;
  role: UserRole | null;
  createdAt: string;
}

export type NavView = 'overview' | 'cams' | 'map' | 'events' | 'vehicles' | 'settings';

export type EventsTab = 'log' | 'plates';

export type SettingsTab =
  | 'locations'
  | 'cameras'
  | 'vehicle-types'
  | 'vehicles'
  | 'event-types'
  | 'simulation'
  | 'maintenance'
  | 'users';

/** Settings tabs an Operator may open. Admins may open every tab. */
export const OPERATOR_SETTINGS_TABS: SettingsTab[] = ['simulation', 'maintenance'];

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'info' | 'success' | 'warning' | 'error';
}
