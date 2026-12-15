import { CameraStatus, EventSeverity } from '../types/arsas';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** All times are shown in WIB (UTC+7), whatever the browser's time zone. */
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

/** A Date whose UTC fields read as WIB wall-clock time. Use the getUTC* methods on it. */
function toDate(isoOrMs: string | number): Date {
  return new Date(new Date(isoOrMs).getTime() + WIB_OFFSET_MS);
}

const pad = (n: number) => String(n).padStart(2, '0');

/** 08:04:18 */
export function formatTimeHms(isoOrMs: string | number): string {
  const d = toDate(isoOrMs);
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
}

/** 10 Dec 2026 */
export function formatDate(isoOrMs: string | number): string {
  const d = toDate(isoOrMs);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** 10 Dec 2026, 08:04:18 */
export function formatDateTime(isoOrMs: string | number): string {
  return `${formatDate(isoOrMs)}, ${formatTimeHms(isoOrMs)}`;
}

/**
 * WIB timestamp with offset ("2026-12-10T08:04:18+07:00"), the format of the seed data and
 * of timestamptz values. Do not use toISOString() for this: it gives UTC.
 */
export function toWibIso(ms: number): string {
  const d = toDate(ms);
  return (
    `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}` +
    `T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}+07:00`
  );
}

/** Travel direction as shown in the UI, e.g. "Northbound (wrong way)". */
export function formatTravelDirection(det: {
  travelDirection: string | null;
  additionalData: Record<string, unknown>;
}): string {
  const dir = det.travelDirection ?? '—';
  return det.additionalData.wrongWay === true ? `${dir} (wrong way)` : dir;
}

/**
 * Short code from camera_name, for map labels and file names:
 * "CAM-01 JORR Pondok Pinang" -> "CAM-01".
 */
export function cameraShortName(cameraName: string): string {
  return cameraName.trim().split(/\s+/)[0] || cameraName;
}

/** Same calendar day in WIB. */
export function isSameDay(a: string | number, b: string | number): boolean {
  const da = toDate(a);
  const db = toDate(b);
  return (
    da.getUTCFullYear() === db.getUTCFullYear() &&
    da.getUTCMonth() === db.getUTCMonth() &&
    da.getUTCDate() === db.getUTCDate()
  );
}

/** Nearest item to the playback time, by a timestamp accessor. */
export function nearestTo<T>(items: T[], timeMs: number, getTime: (item: T) => string): T | undefined {
  let best: T | undefined;
  let bestDelta = Infinity;
  for (const item of items) {
    const delta = Math.abs(new Date(getTime(item)).getTime() - timeMs);
    if (delta < bestDelta) {
      best = item;
      bestDelta = delta;
    }
  }
  return best;
}

export interface StatusStyle {
  label: string;
  dotClass: string;
  badgeClass: string;
  hex: string;
}

/** Camera status: green = online, amber = maintenance, red = offline. */
export function getStatusStyles(status: CameraStatus): StatusStyle {
  switch (status) {
    case 'online':
      return {
        label: 'Online',
        dotClass: 'bg-green-600',
        badgeClass: 'bg-green-50 text-green-800 border-green-200',
        hex: '#16a34a',
      };
    case 'maintenance':
      return {
        label: 'Under maintenance',
        dotClass: 'bg-amber-500',
        badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
        hex: '#d97706',
      };
    case 'offline':
      return {
        label: 'Offline',
        dotClass: 'bg-red-600',
        badgeClass: 'bg-red-50 text-red-800 border-red-200',
        hex: '#dc2626',
      };
  }
}

export interface SeverityStyle {
  label: string;
  dotClass: string;
  badgeClass: string;
  markerBg: string;
  needsAction: boolean;
}

/** Event severity: red for critical/high, amber for medium, neutral grey for low and info. */
export function getSeverityStyles(severity: EventSeverity): SeverityStyle {
  switch (severity) {
    case 'info':
      return {
        label: 'Info',
        dotClass: 'bg-slate-400',
        badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
        markerBg: '#94a3b8',
        needsAction: false,
      };
    case 'low':
      return {
        label: 'Low',
        dotClass: 'bg-slate-400',
        badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
        markerBg: '#94a3b8',
        needsAction: false,
      };
    case 'medium':
      return {
        label: 'Medium',
        dotClass: 'bg-amber-500',
        badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
        markerBg: '#d97706',
        needsAction: false,
      };
    case 'high':
      return {
        label: 'High',
        dotClass: 'bg-red-500',
        badgeClass: 'bg-red-50 text-red-700 border-red-200',
        markerBg: '#ef4444',
        needsAction: true,
      };
    case 'critical':
      return {
        label: 'Critical',
        dotClass: 'bg-red-700',
        badgeClass: 'bg-red-700 text-white border-red-700',
        markerBg: '#b91c1c',
        needsAction: true,
      };
  }
}

/** Swatch colour for a vehicle colour name (used for the small colour dot only). */
export function getColorHex(colorName: string | null): string {
  const lower = (colorName ?? '').toLowerCase();
  if (lower.includes('black') || lower.includes('charcoal')) return '#1e293b';
  if (lower.includes('white')) return '#ffffff';
  if (lower.includes('silver') || lower.includes('gray') || lower.includes('grey') || lower.includes('slate'))
    return '#94a3b8';
  if (lower.includes('red')) return '#dc2626';
  if (lower.includes('navy') || lower.includes('blue')) return '#1e40af';
  if (lower.includes('green')) return '#15803d';
  return '#64748b';
}
