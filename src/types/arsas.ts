export type UserRole = 'Admin' | 'Operator' | 'Viewer';

export interface UserProfile {
  name: string;
  role: UserRole;
  badgeId: string;
  email: string;
}

export type CameraStatus = 'online' | 'offline' | 'maintenance';
export type EventSeverity = 'low' | 'medium' | 'high' | 'critical';
export type SessionStatus = 'active' | 'stopped';
export type MaintenanceStatus = 'Scheduled' | 'In Progress' | 'Completed';

export type NavView = 'overview' | 'cams' | 'map' | 'events' | 'vehicles' | 'settings';

export type EventsTab = 'log' | 'plates';

export type SettingsTab =
  | 'locations'
  | 'cameras'
  | 'vehicle-types'
  | 'vehicles'
  | 'event-types'
  | 'simulation'
  | 'maintenance';

/** Settings tabs an Operator may open. Admins may open every tab. */
export const OPERATOR_SETTINGS_TABS: SettingsTab[] = ['simulation', 'maintenance'];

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

export interface CameraLocation {
  id: string;
  locationName: string;
  description: string;
  area: JakartaArea;
  locationType: LocationType;
  latitude: number;
  longitude: number;
}

export interface Camera {
  id: string;
  cameraName: string;
  locationId: string;
  status: CameraStatus;
  speedLimitKmh: number;
  installationDate: string;
  /**
   * Optional video stream (HLS .m3u8 or a direct video file URL) set by an Admin.
   * Empty means the camera shows local sample footage.
   */
  streamUrl?: string;
}

export interface VehicleType {
  id: string;
  typeName: string;
  description: string;
}

export interface Vehicle {
  id: string;
  simulatedIdentifier: string;
  vehicleTypeId: string;
  brand: string;
  model: string;
  color: string;
  notes: string;
}

export interface EventType {
  id: string;
  typeName: string;
  description: string;
  severity: EventSeverity;
}

export interface VehicleDetection {
  id: string;
  cameraId: string;
  licensePlate: string;
  vehicleType: string;
  brand: string;
  model: string;
  color: string;
  detectionTime: string;
  travelDirection: string;
  detectedSpeed: number;
  confidence: number;
  evidenceReference: string;
  sessionId: string;
}

export interface TrafficEvent {
  id: string;
  detectionId: string | null;
  cameraId: string;
  eventTypeId: string;
  description: string;
  eventTime: string;
}

export interface SimulatorSession {
  id: string;
  sessionName: string;
  startTime: string;
  endTime: string | null;
  status: SessionStatus;
}

export interface CameraMaintenance {
  id: string;
  cameraId: string;
  maintenanceType: string;
  maintenanceDate: string;
  status: MaintenanceStatus;
  technicianName: string;
  notes: string;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'info' | 'success' | 'warning' | 'error';
}
