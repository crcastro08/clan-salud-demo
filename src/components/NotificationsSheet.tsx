import { X, Bell, AlertTriangle, Info, CheckCircle2 } from 'lucide-react';
import type { NotificationItem } from '../types';
import { formatDateTime } from '../lib/format';

interface NotificationsSheetProps {
  open: boolean;
  onClose: () => void;
  items: NotificationItem[];
  onMarkRead: (id: number) => void;
}

export function NotificationsSheet({ open, onClose, items, onMarkRead }: NotificationsSheetProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4">
      <div className="flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Bell className="h-4.5 w-4.5 text-teal-600" />
            <h3 className="text-sm font-bold text-slate-900">Notificaciones y alertas</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 divide-y divide-slate-100 overflow-y-auto p-3">
          {items.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              No tenés notificaciones pendientes.
            </div>
          ) : (
            items.map((n) => (
              <div
                key={n.id}
                className={`flex gap-3 rounded-xl p-3 transition ${
                  n.is_read ? 'bg-white opacity-75' : 'bg-slate-50'
                }`}
              >
                <div
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                    n.severity === 'critical'
                      ? 'bg-rose-100 text-rose-600'
                      : n.severity === 'warning'
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-sky-100 text-sky-600'
                  }`}
                >
                  {n.severity === 'info' ? (
                    <Info className="h-4 w-4" />
                  ) : (
                    <AlertTriangle className="h-4 w-4" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-bold text-slate-900">{n.title}</p>
                    {!n.is_read && (
                      <button
                        type="button"
                        onClick={() => onMarkRead(n.id)}
                        className="shrink-0 text-[10px] font-semibold text-teal-600 hover:underline"
                      >
                        <span className="inline-flex items-center gap-0.5">
                          <CheckCircle2 className="h-3 w-3" />
                          Leída
                        </span>
                      </button>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">{n.message}</p>
                  <p className="mt-1 text-[10px] text-slate-400">
                    {n.patient_name ? `${n.patient_name} · ` : ''}
                    {formatDateTime(n.created_at)}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
