import React, { useEffect, useId } from 'react';
import { X } from 'lucide-react';
import { CameraStatus, EventSeverity } from '../../types/arsas';
import { getSeverityStyles, getStatusStyles } from '../../utils/formatters';

/* ------------------------------------------------------------------ */
/* Shared class strings                                                */
/* ------------------------------------------------------------------ */

export const inputClass =
  'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-navy-600 focus:outline-none focus:ring-2 focus:ring-navy-100 disabled:bg-slate-100 disabled:text-slate-500';

export const thClass =
  'px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600';
export const tdClass = 'px-4 py-3 align-top text-sm text-slate-800';

/* ------------------------------------------------------------------ */
/* Buttons                                                             */
/* ------------------------------------------------------------------ */

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-navy-700 text-white hover:bg-navy-800 border border-navy-700',
  secondary: 'bg-white text-slate-800 hover:bg-slate-50 border border-slate-300',
  danger: 'bg-white text-red-700 hover:bg-red-50 border border-red-300',
  ghost: 'bg-transparent text-slate-700 hover:bg-slate-100 border border-transparent',
};

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'sm' | 'md';
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'secondary',
  size = 'md',
  icon,
  className = '',
  children,
  type = 'button',
  ...rest
}) => (
  <button
    type={type}
    className={`inline-flex items-center justify-center gap-2 rounded-md font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
      size === 'sm' ? 'px-2.5 py-1.5 text-sm' : 'px-4 py-2 text-sm'
    } ${BUTTON_VARIANTS[variant]} ${className}`}
    {...rest}
  >
    {icon}
    {children}
  </button>
);

/** Square icon-only button. Always pass an aria-label. */
export const IconButton: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { 'aria-label': string }
> = ({ className = '', children, type = 'button', ...rest }) => (
  <button
    type={type}
    title={rest['aria-label']}
    className={`inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-700 transition hover:bg-slate-50 ${className}`}
    {...rest}
  >
    {children}
  </button>
);

/* ------------------------------------------------------------------ */
/* Badges                                                              */
/* ------------------------------------------------------------------ */

export const Badge: React.FC<{ className?: string; children: React.ReactNode }> = ({
  className = 'bg-slate-100 text-slate-700 border-slate-200',
  children,
}) => (
  <span
    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium ${className}`}
  >
    {children}
  </span>
);

export const StatusBadge: React.FC<{ status: CameraStatus }> = ({ status }) => {
  const s = getStatusStyles(status);
  return (
    <Badge className={s.badgeClass}>
      <span className={`h-2 w-2 rounded-full ${s.dotClass}`} aria-hidden />
      {s.label}
    </Badge>
  );
};

export const SeverityBadge: React.FC<{ severity: EventSeverity }> = ({ severity }) => {
  const s = getSeverityStyles(severity);
  return <Badge className={s.badgeClass}>{s.label}</Badge>;
};

/** License plate: the only place monospace type is used. */
export const Plate: React.FC<{ plate: string; size?: 'md' | 'lg' }> = ({ plate, size = 'md' }) => (
  <span
    className={`inline-block whitespace-nowrap rounded border border-slate-400 bg-white font-mono font-semibold tracking-wide text-slate-900 ${
      size === 'lg' ? 'px-3 py-1 text-xl' : 'px-2 py-0.5 text-sm'
    }`}
  >
    {plate}
  </span>
);

export const SimulatedLabel: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span
    className={`inline-flex items-center rounded border border-slate-300 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 ${className}`}
    title="All cameras, vehicles and events in this system are simulated for demonstration."
  >
    Simulated data
  </span>
);

/* ------------------------------------------------------------------ */
/* Layout                                                              */
/* ------------------------------------------------------------------ */

export const Card: React.FC<{ className?: string; children: React.ReactNode }> = ({
  className = '',
  children,
}) => (
  <div className={`rounded-lg border border-slate-200 bg-white shadow-sm ${className}`}>
    {children}
  </div>
);

export const PageHeader: React.FC<{
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}> = ({ title, description, actions }) => (
  <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 bg-white px-6 py-5">
    <div>
      <h1 className="text-xl font-semibold text-slate-900">{title}</h1>
      {description && <p className="mt-1 text-sm text-slate-600">{description}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
);

export const EmptyState: React.FC<{ title: string; description?: string; action?: React.ReactNode }> = ({
  title,
  description,
  action,
}) => (
  <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
    <p className="text-base font-medium text-slate-800">{title}</p>
    {description && <p className="mt-1 text-sm text-slate-600">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

/** Horizontal scroll wrapper so wide tables never get clipped on small screens. */
export const TableWrap: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Card className="overflow-x-auto">
    <table className="w-full min-w-[640px] border-collapse">{children}</table>
  </Card>
);

export function Tabs<T extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: Array<{ id: T; label: string; count?: number }>;
  active: T;
  onChange: (id: T) => void;
}) {
  return (
    <div className="border-b border-slate-200 bg-white">
      {/* overflow-y-hidden stops the browser adding a vertical scrollbar next to the tabs */}
      <div role="tablist" className="-mb-px flex gap-1 overflow-x-auto overflow-y-hidden px-6">
      {tabs.map((tab) => {
        const isActive = tab.id === active;
        return (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={`shrink-0 border-b-2 px-3 py-3 text-sm font-medium transition ${
              isActive
                ? 'border-navy-700 text-navy-700'
                : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900'
            }`}
          >
            {tab.label}
            {tab.count !== undefined && (
              <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
      </div>
    </div>
  );
}

export const Field: React.FC<{
  label: string;
  hint?: string;
  className?: string;
  children: (id: string) => React.ReactNode;
}> = ({ label, hint, className = '', children }) => {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700">
        {label}
      </label>
      {children(id)}
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Overlays                                                            */
/* ------------------------------------------------------------------ */

function useEscape(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);
}

/** Panel that slides in from the side of the screen. */
export const SlideOver: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: React.ReactNode;
  side?: 'left' | 'right';
  widthClass?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}> = ({ open, onClose, title, subtitle, side = 'right', widthClass = 'max-w-md', children, footer }) => {
  useEscape(open, onClose);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-slate-900/30" onClick={onClose} />
      <div
        className={`absolute top-0 bottom-0 flex w-full ${widthClass} flex-col bg-white shadow-xl ${
          side === 'right' ? 'right-0 border-l' : 'left-0 border-r'
        } border-slate-200`}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
            {subtitle && <div className="mt-0.5 text-sm text-slate-600">{subtitle}</div>}
          </div>
          <IconButton aria-label="Close panel" onClick={onClose}>
            <X className="h-4 w-4" />
          </IconButton>
        </div>
        <div className="flex-1 overflow-y-auto">{children}</div>
        {footer && <div className="border-t border-slate-200 px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
};

/** Centered dialog. */
export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: React.ReactNode;
  widthClass?: string;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, widthClass = 'max-w-3xl', headerActions, children }) => {
  useEscape(open, onClose);
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="absolute inset-0" onClick={onClose} />
      <div
        className={`relative flex max-h-[92vh] w-full ${widthClass} flex-col overflow-hidden rounded-lg bg-white shadow-xl`}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
            {subtitle && <div className="mt-0.5 text-sm text-slate-600">{subtitle}</div>}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {headerActions}
            <IconButton aria-label="Close" onClick={onClose}>
              <X className="h-4 w-4" />
            </IconButton>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};
