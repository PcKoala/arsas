import { CameraStatus, EventSeverity } from '../types/arsas';

export function formatTimeHms(isoOrMs: string | number): string {
  const date = typeof isoOrMs === 'number' ? new Date(isoOrMs) : new Date(isoOrMs);
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export function formatDateTime(isoOrMs: string | number): string {
  const date = typeof isoOrMs === 'number' ? new Date(isoOrMs) : new Date(isoOrMs);
  const yyyy = date.getFullYear();
  const mon = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mon}-${dd} ${formatTimeHms(date.getTime())}`;
}

export function getStatusStyles(status: CameraStatus): {
  label: string;
  dotClass: string;
  badgeClass: string;
} {
  switch (status) {
    case 'online':
      return {
        label: 'Online',
        dotClass: 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.75)]',
        badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
      };
    case 'maintenance':
      return {
        label: 'Maintenance',
        dotClass: 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.75)]',
        badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
      };
    case 'offline':
      return {
        label: 'Offline',
        dotClass: 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]',
        badgeClass: 'bg-red-500/15 text-red-300 border-red-500/30',
      };
  }
}

export function getSeverityStyles(severity: EventSeverity): {
  label: string;
  dotClass: string;
  badgeClass: string;
  markerBg: string;
} {
  switch (severity) {
    case 'low':
      return {
        label: 'Low',
        dotClass: 'bg-sky-400',
        badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
        markerBg: '#38bdf8',
      };
    case 'medium':
      return {
        label: 'Medium',
        dotClass: 'bg-amber-400',
        badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
        markerBg: '#fbbf24',
      };
    case 'high':
      return {
        label: 'High',
        dotClass: 'bg-orange-500',
        badgeClass: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
        markerBg: '#f97316',
      };
    case 'critical':
      return {
        label: 'Critical',
        dotClass: 'bg-red-500',
        badgeClass: 'bg-red-500/20 text-red-300 border-red-500/40',
        markerBg: '#ef4444',
      };
  }
}

export function getColorHex(colorName: string): string {
  const lower = colorName.toLowerCase();
  if (lower.includes('black') || lower.includes('charcoal')) return '#1e293b';
  if (lower.includes('white')) return '#f8fafc';
  if (lower.includes('silver') || lower.includes('gray') || lower.includes('slate')) return '#94a3b8';
  if (lower.includes('red')) return '#dc2626';
  if (lower.includes('navy') || lower.includes('blue')) return '#2563eb';
  if (lower.includes('green')) return '#15803d';
  return '#38bdf8';
}
