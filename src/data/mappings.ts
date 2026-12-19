/**
 * The single place where DB enum values are converted to and from what the UI shows.
 * Components keep working with the UI values (online, Scheduled, high, ...); records always
 * hold the DB values (ACTIVE, PENDING, HIGH, ...).
 */
import type {
  CameraStatus,
  DbCameraStatus,
  DbMaintenanceStatus,
  DbSessionStatus,
  DbSeverity,
  DbUserRole,
  EventSeverity,
  MaintenanceStatus,
  UserRole,
} from '../types/arsas';

function invert<K extends string, V extends string>(map: Record<K, V>): Record<V, K> {
  return Object.fromEntries(Object.entries(map).map(([k, v]) => [v, k])) as Record<V, K>;
}

// Camera status ---------------------------------------------------------------

const CAMERA_STATUS_TO_UI: Record<DbCameraStatus, CameraStatus> = {
  ACTIVE: 'online',
  INACTIVE: 'offline',
  MAINTENANCE: 'maintenance',
};
const CAMERA_STATUS_TO_DB = invert(CAMERA_STATUS_TO_UI);

export const cameraStatusToUi = (s: DbCameraStatus): CameraStatus => CAMERA_STATUS_TO_UI[s];
export const cameraStatusToDb = (s: CameraStatus): DbCameraStatus => CAMERA_STATUS_TO_DB[s];

// Maintenance status ----------------------------------------------------------

const MAINTENANCE_STATUS_TO_UI: Record<DbMaintenanceStatus, MaintenanceStatus> = {
  PENDING: 'Scheduled',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
};
const MAINTENANCE_STATUS_TO_DB = invert(MAINTENANCE_STATUS_TO_UI);

export const maintenanceStatusToUi = (s: DbMaintenanceStatus): MaintenanceStatus =>
  MAINTENANCE_STATUS_TO_UI[s];
export const maintenanceStatusToDb = (s: MaintenanceStatus): DbMaintenanceStatus =>
  MAINTENANCE_STATUS_TO_DB[s];

// Severity --------------------------------------------------------------------

const SEVERITY_TO_UI: Record<DbSeverity, EventSeverity> = {
  INFO: 'info',
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical',
};
const SEVERITY_TO_DB = invert(SEVERITY_TO_UI);

export const severityToUi = (s: DbSeverity): EventSeverity => SEVERITY_TO_UI[s];
export const severityToDb = (s: EventSeverity): DbSeverity => SEVERITY_TO_DB[s];

// Session status --------------------------------------------------------------

const SESSION_STATUS_LABEL: Record<DbSessionStatus, string> = {
  RUNNING: 'Running',
  STOPPED: 'Stopped',
  COMPLETED: 'Completed',
  FAILED: 'Failed',
};

export const sessionStatusLabel = (s: DbSessionStatus): string => SESSION_STATUS_LABEL[s];
export const isSessionRunning = (s: DbSessionStatus): boolean => s === 'RUNNING';

// Type names (event_types.type_name, vehicle_types.type_name) -----------------

/** Words kept in capitals when a code is turned into a label. */
const ACRONYMS = new Set(['SUV', 'CCTV', 'ANPR']);

/** 'WATCHLIST_MATCH' -> 'Watchlist Match', 'SUV' -> 'SUV'. */
export function typeNameLabel(code: string): string {
  return code
    .split(/[_\s]+/)
    .filter(Boolean)
    .map((w) => (ACRONYMS.has(w.toUpperCase()) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1).toLowerCase()))
    .join(' ');
}

/** 'Watchlist match' -> 'WATCHLIST_MATCH'. Used when staff type a new type name. */
export function typeNameCode(label: string): string {
  return label
    .trim()
    .replace(/[^A-Za-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toUpperCase();
}

// User role (profiles.role) -------------------------------------------------------

const USER_ROLE_TO_UI: Record<DbUserRole, UserRole> = {
  admin: 'Admin',
  operator: 'Operator',
  viewer: 'Viewer',
};
const USER_ROLE_TO_DB = invert(USER_ROLE_TO_UI);

/** null (no role yet) stays null. */
export const userRoleToUi = (r: string | null): UserRole | null =>
  r && r in USER_ROLE_TO_UI ? USER_ROLE_TO_UI[r as DbUserRole] : null;
export const userRoleToDb = (r: UserRole | null): DbUserRole | null => (r ? USER_ROLE_TO_DB[r] : null);
