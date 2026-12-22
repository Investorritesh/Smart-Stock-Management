import React, { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

type ToastType = 'success' | 'error' | 'warning' | 'info';

interface Toast {
  id: number;
  type: ToastType;
  title: string;
  message?: string;
}

interface ToastContextValue {
  showToast: (type: ToastType, title: string, message?: string) => void;
  success: (title: string, message?: string) => void;
  error: (title: string, message?: string) => void;
  warning: (title: string, message?: string) => void;
  info: (title: string, message?: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const remove = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (type: ToastType, title: string, message?: string) => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev.slice(-4), { id, type, title, message }]);
      setTimeout(() => remove(id), 4500);
    },
    [remove]
  );

  const value: ToastContextValue = {
    showToast,
    success: (title, msg) => showToast('success', title, msg),
    error: (title, msg) => showToast('error', title, msg),
    warning: (title, msg) => showToast('warning', title, msg),
    info: (title, msg) => showToast('info', title, msg),
  };

  const styles: Record<ToastType, { bg: string; icon: React.ReactNode }> = {
    success: {
      bg: 'border-emerald-200 bg-white text-slate-900',
      icon: <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />,
    },
    error: {
      bg: 'border-red-200 bg-white text-slate-900',
      icon: <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />,
    },
    warning: {
      bg: 'border-amber-200 bg-white text-slate-900',
      icon: <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />,
    },
    info: {
      bg: 'border-indigo-200 bg-white text-slate-900',
      icon: <Info className="h-5 w-5 shrink-0 text-indigo-600" />,
    },
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed bottom-5 right-5 z-[100] flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-4 shadow-elevated transition-all ${styles[toast.type].bg}`}
            role="alert"
          >
            {styles[toast.type].icon}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900">{toast.title}</p>
              {toast.message && <p className="mt-0.5 text-xs text-slate-600">{toast.message}</p>}
            </div>
            <button
              onClick={() => remove(toast.id)}
              className="rounded-md p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
