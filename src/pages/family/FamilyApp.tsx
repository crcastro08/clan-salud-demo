import { useEffect, useState, useCallback } from 'react';
import {
  HeartPulse,
  CalendarDays,
  FileText,
  Receipt,
  AlertTriangle,
  Eye,
  ShieldCheck,
} from 'lucide-react';
import { MobileShell, type MobileNavItem } from '../../components/MobileShell';
import { StatusBadge } from '../../components/StatusBadge';
import { VitalChart } from '../../components/VitalChart';
import { PrintableModal } from '../../components/PrintableModal';
import { NotificationsSheet } from '../../components/NotificationsSheet';
import { apiFetch } from '../../lib/api';
import {
  calcAge,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatShortDate,
  formatTime,
  SHIFT_TYPE_LABELS,
  SHIFT_STATUS_LABELS,
  NOTE_TYPE_LABELS,
  DOC_TYPE_LABELS,
  INVOICE_STATUS_LABELS,
} from '../../lib/format';
import type {
  Patient,
  PatientDetailResponse,
  NotificationItem,
  MedicalDocument,
  Invoice,
  Contract,
} from '../../types';

export function FamilyApp() {
  const [tab, setTab] = useState('history');
  const [detail, setDetail] = useState<PatientDetailResponse | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [showNotifs, setShowNotifs] = useState(false);
  const [metric, setMetric] = useState<'bp' | 'hr' | 'spo2'>('bp');
  const [previewDoc, setPreviewDoc] = useState<MedicalDocument | null>(null);
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);
  const [previewContract, setPreviewContract] = useState<Contract | null>(null);

  const loadData = useCallback(async () => {
    const [pRes, nRes] = await Promise.all([
      apiFetch<{ patients: Patient[] }>('/api/patients'),
      apiFetch<{ notifications: NotificationItem[] }>('/api/notifications'),
    ]);
    setNotifications(nRes.notifications);
    const first = pRes.patients[0];
    if (first) {
      const dRes = await apiFetch<PatientDetailResponse>(`/api/patients/${first.id}`);
      setDetail(dRes);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleMarkRead = async (id: number) => {
    await apiFetch('/api/notifications', {
      method: 'PATCH',
      body: JSON.stringify({ id, is_read: true }),
    });
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const navItems: MobileNavItem[] = [
    { id: 'history', label: 'Historial', icon: HeartPulse },
    { id: 'calendar', label: 'Agenda', icon: CalendarDays },
    { id: 'docs', label: 'Documentos', icon: FileText },
    { id: 'billing', label: 'Facturas', icon: Receipt },
  ];

  const patient = detail?.patient;
  const lastVital = detail?.vitals?.[0];
  const pendingInvoices = detail?.invoices.filter((i) => i.status !== 'paid') || [];

  return (
    <MobileShell
      navItems={navItems}
      activeTab={tab}
      onTabChange={setTab}
      title={patient ? patient.full_name : 'Clan Salud · Familia'}
      subtitle={patient ? `${calcAge(patient.birth_date)} años · ${patient.health_insurance}` : 'Portal familiar'}
      unreadCount={unreadCount}
      onBellClick={() => setShowNotifs(true)}
    >
      {!detail ? (
        <div className="py-12 text-center text-sm text-slate-500">Cargando información familiar...</div>
      ) : (
        <>
          {tab === 'history' && (
            <div className="space-y-4">
              {/* Patient Header Card */}
              <div className="rounded-3xl bg-gradient-to-br from-sky-600 to-sky-800 p-4 text-white shadow-lg shadow-sky-700/20">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-100">
                      Familiar a cargo
                    </p>
                    <h2 className="mt-1 text-xl font-extrabold">{detail.patient.full_name}</h2>
                    <p className="mt-0.5 text-xs text-sky-100">
                      {detail.patient.diagnoses || 'Seguimiento domiciliario integral'}
                    </p>
                  </div>
                  <StatusBadge label="Activa" tone="emerald" />
                </div>

                {lastVital && (
                  <div className="mt-4 grid grid-cols-3 gap-2">
                    <div className="rounded-2xl bg-white/15 p-2.5 backdrop-blur-xs">
                      <p className="text-[10px] text-sky-100">Presión</p>
                      <p className="text-sm font-extrabold">
                        {lastVital.systolic}/{lastVital.diastolic}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-white/15 p-2.5 backdrop-blur-xs">
                      <p className="text-[10px] text-sky-100">FC</p>
                      <p className="text-sm font-extrabold">{lastVital.heart_rate} lpm</p>
                    </div>
                    <div className="rounded-2xl bg-white/15 p-2.5 backdrop-blur-xs">
                      <p className="text-[10px] text-sky-100">SpO₂</p>
                      <p className="text-sm font-extrabold">{lastVital.oxygen_sat}%</p>
                    </div>
                  </div>
                )}
              </div>

              {lastVital?.is_alert && (
                <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <div>
                    <p className="font-bold">Alerta reciente detectada</p>
                    <p className="mt-0.5">{lastVital.alert_reason} — El equipo médico ya fue notificado.</p>
                  </div>
                </div>
              )}

              {/* Vital Signs Chart */}
              <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900">Tendencia de vitales</h3>
                  <div className="flex gap-1 rounded-lg bg-slate-100 p-0.5 text-[10px] font-semibold">
                    {([
                      ['bp', 'Presión'],
                      ['hr', 'FC'],
                      ['spo2', 'SpO₂'],
                    ] as const).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setMetric(key)}
                        className={`rounded-md px-2 py-1 transition ${
                          metric === key ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <VitalChart vitals={detail.vitals} metric={metric} height={190} />
              </section>

              {/* Clinical timeline */}
              <section className="space-y-2.5">
                <h3 className="px-1 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Últimas evoluciones del equipo
                </h3>
                {detail.notes.slice(0, 8).map((n) => (
                  <div key={n.id} className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">{n.title}</span>
                      <StatusBadge
                        label={NOTE_TYPE_LABELS[n.note_type] || n.note_type}
                        tone={
                          n.note_type === 'medical'
                            ? 'indigo'
                            : n.note_type === 'kinesiology'
                            ? 'emerald'
                            : 'teal'
                        }
                      />
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{n.summary}</p>
                    <p className="mt-2 text-[10px] text-slate-400">
                      {n.author_name} · {formatDateTime(n.created_at)}
                    </p>
                  </div>
                ))}
              </section>
            </div>
          )}

          {tab === 'calendar' && (
            <div className="space-y-2.5">
              <h3 className="px-1 text-xs font-bold uppercase tracking-wider text-slate-500">
                Calendario de prestaciones
              </h3>
              {detail.shifts.map((s) => (
                <div key={s.id} className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-slate-900">
                      {SHIFT_TYPE_LABELS[s.shift_type] || s.shift_type}
                    </p>
                    <StatusBadge
                      label={SHIFT_STATUS_LABELS[s.status] || s.status}
                      tone={
                        s.status === 'completed'
                          ? 'emerald'
                          : s.status === 'in_progress'
                          ? 'teal'
                          : 'sky'
                      }
                    />
                  </div>
                  <p className="mt-1 text-xs font-semibold text-teal-700">{s.professional_name}</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {formatShortDate(s.start_time)} · {formatTime(s.start_time)} – {formatTime(s.end_time)}
                  </p>
                </div>
              ))}
            </div>
          )}

          {tab === 'docs' && (
            <div className="space-y-2.5">
              <h3 className="px-1 text-xs font-bold uppercase tracking-wider text-slate-500">
                Documentación médica ({detail.documents.length})
              </h3>
              {detail.documents.map((doc) => (
                <div key={doc.id} className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <StatusBadge label={DOC_TYPE_LABELS[doc.doc_type] || doc.doc_type} tone="indigo" />
                      <h4 className="mt-1.5 text-sm font-bold text-slate-900">{doc.title}</h4>
                      <p className="mt-0.5 text-xs text-slate-600">{doc.summary}</p>
                      <p className="mt-1.5 text-[10px] text-slate-400">
                        Emitido: {formatDate(doc.issued_date)} · {doc.uploaded_by_name}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewDoc(doc)}
                    className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-100 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-200"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Ver / Imprimir documento
                  </button>
                </div>
              ))}
            </div>
          )}

          {tab === 'billing' && (
            <div className="space-y-4">
              {/* Contract Card */}
              {detail.contracts.map((c) => (
                <div key={c.id} className="rounded-2xl border border-teal-200 bg-teal-50/60 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-800">
                      <ShieldCheck className="h-4 w-4" />
                      Contrato {c.contract_number}
                    </span>
                    <StatusBadge label="Vigente" tone="emerald" />
                  </div>
                  <p className="mt-2 text-sm font-extrabold text-slate-900">{c.plan_name}</p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {c.hours_per_week} hs semanales · {formatCurrency(c.monthly_fee)} / mes
                  </p>
                  <button
                    type="button"
                    onClick={() => setPreviewContract(c)}
                    className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-white py-2 text-xs font-semibold text-teal-700 ring-1 ring-teal-200 transition hover:bg-teal-600 hover:text-white"
                  >
                    Ver condiciones e imprimir
                  </button>
                </div>
              ))}

              {/* Summary */}
              {pendingInvoices.length > 0 && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                  Tenés <strong>{pendingInvoices.length}</strong> factura(s) pendiente(s) o vencida(s).
                </div>
              )}

              {/* Invoices */}
              <div className="space-y-2.5">
                <h3 className="px-1 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Historial de facturación
                </h3>
                {detail.invoices.map((inv) => (
                  <div key={inv.id} className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-slate-900">{inv.billing_period}</p>
                        <p className="text-[11px] text-slate-500">{inv.invoice_number}</p>
                      </div>
                      <StatusBadge
                        label={INVOICE_STATUS_LABELS[inv.status] || inv.status}
                        tone={
                          inv.status === 'paid'
                            ? 'emerald'
                            : inv.status === 'overdue'
                            ? 'rose'
                            : 'amber'
                        }
                      />
                    </div>
                    <div className="mt-2.5 flex items-center justify-between">
                      <span className="text-base font-extrabold text-slate-900">
                        {formatCurrency(inv.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setPreviewInvoice(inv)}
                        className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-200"
                      >
                        Comprobante
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Modals */}
          <PrintableModal
            open={Boolean(previewDoc)}
            onClose={() => setPreviewDoc(null)}
            title={previewDoc?.title || 'Documento'}
            subtitle={previewDoc ? `Emitido el ${formatDate(previewDoc.issued_date)}` : undefined}
          >
            {previewDoc && (
              <div className="space-y-4 text-sm text-slate-700">
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-400">Paciente</p>
                  <p className="font-bold text-slate-900">
                    {detail.patient.full_name} · DNI {detail.patient.dni}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4 whitespace-pre-line leading-relaxed">
                  {previewDoc.content_body}
                </div>
                <p className="text-xs text-slate-500">
                  Profesional emisor: {previewDoc.uploaded_by_name}
                </p>
              </div>
            )}
          </PrintableModal>

          <PrintableModal
            open={Boolean(previewInvoice)}
            onClose={() => setPreviewInvoice(null)}
            title={`Factura ${previewInvoice?.invoice_number || ''}`}
            subtitle={previewInvoice?.billing_period}
          >
            {previewInvoice && (
              <div className="space-y-4 text-sm">
                <div className="flex justify-between rounded-xl bg-slate-50 p-3.5 text-xs">
                  <div>
                    <p className="font-bold text-slate-900">{detail.patient.full_name}</p>
                    <p className="text-slate-500">{detail.patient.address}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">Vence: {formatDate(previewInvoice.due_date)}</p>
                    <p className="text-slate-500">
                      Estado: {INVOICE_STATUS_LABELS[previewInvoice.status]}
                    </p>
                  </div>
                </div>
                <table className="w-full text-xs">
                  <thead className="border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="py-2 text-left">Concepto</th>
                      <th className="py-2 text-right">Importe</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(previewInvoice.items?.length
                      ? previewInvoice.items
                      : [{ description: `Servicio de cuidado - ${previewInvoice.billing_period}`, quantity: 1, unit_price: previewInvoice.amount, total: previewInvoice.amount }]
                    ).map((it, idx) => (
                      <tr key={idx}>
                        <td className="py-2.5">{it.description}</td>
                        <td className="py-2.5 text-right font-semibold">{formatCurrency(it.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-extrabold text-slate-900">
                  <span>Total</span>
                  <span>{formatCurrency(previewInvoice.amount)}</span>
                </div>
              </div>
            )}
          </PrintableModal>

          <PrintableModal
            open={Boolean(previewContract)}
            onClose={() => setPreviewContract(null)}
            title={`Contrato ${previewContract?.contract_number || ''}`}
            subtitle={previewContract?.plan_name}
          >
            {previewContract && (
              <div className="space-y-4 text-sm text-slate-700">
                <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3.5 text-xs">
                  <div>
                    <p className="text-slate-400">Paciente</p>
                    <p className="font-bold text-slate-900">{detail.patient.full_name}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Cuota mensual</p>
                    <p className="font-bold text-slate-900">{formatCurrency(previewContract.monthly_fee)}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Vigencia</p>
                    <p className="font-semibold">
                      {formatDate(previewContract.start_date)} – {formatDate(previewContract.end_date)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Cobertura</p>
                    <p className="font-semibold">{previewContract.hours_per_week} hs semanales</p>
                  </div>
                </div>
                <p className="leading-relaxed">{previewContract.terms_summary}</p>
              </div>
            )}
          </PrintableModal>
        </>
      )}

      <NotificationsSheet
        open={showNotifs}
        onClose={() => setShowNotifs(false)}
        items={notifications}
        onMarkRead={handleMarkRead}
      />
    </MobileShell>
  );
}
