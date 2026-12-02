import React from 'react';
import { useBookmarks } from '../../contexts/BookmarkContext';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useBookmarks();

  if (toasts.length === 0) return null;

  return (
    <div
      id="toast-notifications-container"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm pointer-events-none"
    >
      {toasts.map(toast => {
        const isSuccess = toast.type === 'success';
        const isError = toast.type === 'error';

        return (
          <div
            key={toast.id}
            id={`toast-${toast.id}`}
            className={`pointer-events-auto flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-xs shadow-lg backdrop-blur-md transition-all duration-200 animate-in slide-in-from-bottom-3 ${
              isSuccess
                ? 'bg-white border-emerald-300 text-emerald-900 shadow-slate-300/40 dark:bg-slate-900/95 dark:border-emerald-500/40 dark:text-emerald-300 dark:shadow-emerald-950/20'
                : isError
                ? 'bg-white border-rose-300 text-rose-900 shadow-slate-300/40 dark:bg-slate-900/95 dark:border-rose-500/40 dark:text-rose-300 dark:shadow-rose-950/20'
                : 'bg-white border-blue-300 text-slate-900 shadow-slate-300/40 dark:bg-slate-900/95 dark:border-blue-500/40 dark:text-blue-300 dark:shadow-blue-950/20'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {isSuccess && (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              )}
              {isError && (
                <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              )}
              {!isSuccess && !isError && (
                <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              )}
              <span className="font-medium">{toast.message}</span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {toast.action && (
                <button
                  type="button"
                  onClick={() => {
                    toast.action?.onClick();
                    removeToast(toast.id);
                  }}
                  className="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 dark:bg-white/10 dark:hover:bg-white/20 dark:text-white transition-colors"
                >
                  {toast.action.label}
                </button>
              )}
              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                className="p-1 rounded text-slate-400 hover:text-slate-800 dark:hover:text-white transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
};
