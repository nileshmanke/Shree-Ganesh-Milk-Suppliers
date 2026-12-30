import { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

let toastIdCounter = 1;

const TOAST_STYLES = {
  success: {
    container: 'bg-white border-dairy-200 text-slate-900',
    icon: CheckCircle2,
    iconColor: 'text-dairy-600',
    bar: 'bg-dairy-600',
  },
  error: {
    container: 'bg-white border-rose-200 text-slate-900',
    icon: AlertCircle,
    iconColor: 'text-rose-600',
    bar: 'bg-rose-600',
  },
  warning: {
    container: 'bg-white border-amber-200 text-slate-900',
    icon: AlertTriangle,
    iconColor: 'text-amber-600',
    bar: 'bg-amber-500',
  },
  info: {
    container: 'bg-white border-sky-200 text-slate-900',
    icon: Info,
    iconColor: 'text-sky-600',
    bar: 'bg-sky-600',
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = 'success', duration = 3500) => {
      const id = toastIdCounter++;
      setToasts((prev) => [...prev.slice(-4), { id, message, type }]);
      if (duration > 0) {
        setTimeout(() => {
          dismissToast(id);
        }, duration);
      }
    },
    [dismissToast]
  );

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      <div
        className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
        aria-live="polite"
      >
        {toasts.map((toast) => {
          const style = TOAST_STYLES[toast.type] || TOAST_STYLES.info;
          const Icon = style.icon;
          return (
            <div
              key={toast.id}
              className={`pointer-events-auto animate-toast relative overflow-hidden flex items-start gap-3 rounded-xl border p-3.5 shadow-lg ${style.container}`}
              role="status"
            >
              <span className={`absolute left-0 top-0 bottom-0 w-1 ${style.bar}`} />
              <Icon className={`h-5 w-5 shrink-0 mt-0.5 ${style.iconColor}`} />
              <p className="text-sm font-medium leading-snug flex-1">{toast.message}</p>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="text-slate-400 hover:text-slate-600 transition-colors p-0.5 -mr-1 -mt-0.5"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
