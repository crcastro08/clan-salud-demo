import { Printer, X, HeartPulse } from 'lucide-react';
import type { ReactNode } from 'react';

interface PrintableModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
}

export function PrintableModal({ open, onClose, title, subtitle, children }: PrintableModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="no-print flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div>
            <h3 className="text-base font-bold text-slate-900">{title}</h3>
            {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-teal-700"
            >
              <Printer className="h-3.5 w-3.5" />
              Imprimir / PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
              aria-label="Cerrar"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div id="printable-area" className="overflow-y-auto p-6">
          <div className="mb-5 flex items-center justify-between border-b border-slate-200 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white">
                <HeartPulse className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-extrabold tracking-tight text-slate-900">Clan Salud</p>
                <p className="text-[11px] text-slate-500">Cuidado Domiciliario Integral · Demo</p>
              </div>
            </div>
            <div className="text-right text-[11px] text-slate-500">
              <p className="font-semibold text-slate-700">CUIT 30-71684920-4</p>
              <p>Av. Santa Fe 2840, CABA</p>
            </div>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
