import React from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useArsas } from '../../context/ArsasContext';
import { ToastMessage } from '../../types/arsas';

function getToastStyle(variant: ToastMessage['variant']) {
  switch (variant) {
    case 'success':
      return {
        border: 'border-emerald-500/40 bg-slate-900/95',
        icon: <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />,
      };
    case 'warning':
      return {
        border: 'border-amber-500/40 bg-slate-900/95',
        icon: <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />,
      };
    case 'error':
      return {
        border: 'border-red-500/40 bg-slate-900/95',
        icon: <XCircle className="h-4 w-4 text-red-400 shrink-0" />,
      };
    default:
      return {
        border: 'border-cyan-500/40 bg-slate-900/95',
        icon: <Info className="h-4 w-4 text-cyan-400 shrink-0" />,
      };
  }
}

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useArsas();

  if (toasts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-80 flex-col gap-2">
      {toasts.map((toast) => {
        const style = getToastStyle(toast.variant);
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-2.5 rounded-lg border p-3 shadow-xl backdrop-blur-md ${style.border}`}
          >
            <div className="mt-0.5">{style.icon}</div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-100">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-[11px] text-slate-400">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="rounded p-0.5 text-slate-500 hover:text-slate-200"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
