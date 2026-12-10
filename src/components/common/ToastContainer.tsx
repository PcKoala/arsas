import React from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useArsas } from '../../context/ArsasContext';
import { ToastMessage } from '../../types/arsas';

function getToastStyle(variant: ToastMessage['variant']) {
  switch (variant) {
    case 'success':
      return { bar: 'bg-green-600', icon: <CheckCircle2 className="h-5 w-5 shrink-0 text-green-700" /> };
    case 'warning':
      return { bar: 'bg-amber-500', icon: <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" /> };
    case 'error':
      return { bar: 'bg-red-600', icon: <XCircle className="h-5 w-5 shrink-0 text-red-700" /> };
    default:
      return { bar: 'bg-navy-700', icon: <Info className="h-5 w-5 shrink-0 text-navy-700" /> };
  }
}

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useArsas();
  if (toasts.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed right-4 bottom-4 z-[60] flex w-[22rem] max-w-[calc(100vw-2rem)] flex-col gap-2"
      role="status"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const style = getToastStyle(toast.variant);
        return (
          <div
            key={toast.id}
            className="pointer-events-auto flex overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg"
          >
            <div className={`w-1 shrink-0 ${style.bar}`} />
            <div className="flex flex-1 items-start gap-3 p-3">
              {style.icon}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900">{toast.title}</p>
                {toast.description && (
                  <p className="mt-0.5 text-sm text-slate-600">{toast.description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="rounded p-0.5 text-slate-500 hover:text-slate-900"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
};
