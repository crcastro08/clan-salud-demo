import { useEffect, useState, useCallback, type FormEvent } from 'react';
import {
  Stethoscope,
  Users,
  Pill,
  FilePlus2,
  AlertTriangle,
  CheckCircle2,
  HeartPulse,
  PauseCircle,
  PlayCircle,
} from 'lucide-react';
import { MobileShell, type MobileNavItem } from '../../components/MobileShell';
import { StatusBadge } from '../../components/StatusBadge';
import { VitalChart } from '../../components/VitalChart';
import { NotificationsSheet } from '../../components/NotificationsSheet';
import { apiFetch } from '../../lib/api';
import {
  calcAge,
  formatDateTime,
  formatShortDate,
  formatTime,
  ORDER_CATEGORY_LABELS,
  SHIFT_STATUS_LABELS,
} from '../../lib/format';
import type {
  Patient,
  PatientDetailResponse,
  Shift,
  NotificationItem,
} from '../../types';

export function DoctorApp() {
  const [tab, setTab] = useState('visits');
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<PatientDetailResponse | null>(null);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [showNotifs, setShowNotifs] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Medical visit form
  const [visitReason, setVisitReason] = useState('Control clínico programado');
  const [exam, setExam] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [plan, setPlan] = useState('');

  // Medical order form
  const [orderCat, setOrderCat] = useState<'medication' | 'care' | 'diet' | 'therapy'>('medication');
  const [orderTitle, setOrderTitle] = useState('');
  const [orderDosage, setOrderDosage] = useState('');
  const [orderSchedule, setOrderSchedule] = useState('');
  const [orderInstructions, setOrderInstructions] = useState('');

  const loadBase = useCallback(async () => {
    const [pRes, sRes, nRes] = await Promise.all([
      apiFetch<{ patients: Patient[] }>('/api/patients'),
      apiFetch<{ shifts: Shift[] }>('/api/shifts'),
      apiFetch<{ notifications: NotificationItem[] }>('/api/notifications'),
    ]);
    setPatients(pRes.patients);
    setShifts(sRes.shifts);
    setNotifications(nRes.notifications);
    const pid = selectedId || pRes.patients[0]?.id || null;
    if (pid) {
      setSelectedId(pid);
      const dRes = await apiFetch<PatientDetailResponse>(`/api/patients/${pid}`);
      setDetail(dRes);
    }
  }, [selectedId]);

  useEffect(() => {
    loadBase();
  }, [loadBase]);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => setFeedback(null), 4500);
  };

  const handleSelectPatient = async (id: number) => {
    setSelectedId(id);
    const dRes = await apiFetch<PatientDetailResponse>(`/api/patients/${id}`);
    setDetail(dRes);
    setTab('evolution');
  };

  const handleSaveVisit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedId || !plan.trim()) return;
    setBusy(true);
    try {
      await apiFetch('/api/notes', {
        method: 'POST',
        body: JSON.stringify({
          patient_id: selectedId,
          note_type: 'medical',
          title: `Visita médica: ${visitReason}`,
          summary: plan.trim(),
          details: {
            motivo: visitReason,
            examen_fisico: exam,
            diagnostico: diagnosis,
            conducta: plan.trim(),
          },
        }),
      });
      setExam('');
      setDiagnosis('');
      setPlan('');
      showToast('ok', 'Evolución médica registrada correctamente.');
      await loadBase();
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Error guardando visita');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateOrder = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedId || !orderTitle.trim() || !orderInstructions.trim()) return;
    setBusy(true);
    try {
      await apiFetch('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          patient_id: selectedId,
          category: orderCat,
          title: orderTitle.trim(),
          dosage: orderDosage.trim() || null,
          schedule: orderSchedule.trim() || null,
          instructions: orderInstructions.trim(),
        }),
      });
      setOrderTitle('');
      setOrderDosage('');
      setOrderSchedule('');
      setOrderInstructions('');
      showToast('ok', 'Indicación médica publicada (visible para Cuidador y Familiar).');
      await loadBase();
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Error creando indicación');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleOrder = async (id: number, currentStatus: string) => {
    const next = currentStatus === 'active' ? 'suspended' : 'active';
    await apiFetch('/api/orders', {
      method: 'PATCH',
      body: JSON.stringify({ id, status: next }),
    });
    showToast('ok', next === 'active' ? 'Indicación reactivada.' : 'Indicación suspendida.');
    await loadBase();
  };

  const handleMarkRead = async (id: number) => {
    await apiFetch('/api/notifications', {
      method: 'PATCH',
      body: JSON.stringify({ id, is_read: true }),
    });
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const navItems: MobileNavItem[] = [
    { id: 'visits', label: 'Visitas', icon: Stethoscope, badge: unreadCount || undefined },
    { id: 'patients', label: 'Pacientes', icon: Users },
    { id: 'evolution', label: 'Evolución', icon: FilePlus2 },
    { id: 'orders', label: 'Indicaciones', icon: Pill },
  ];

  return (
    <MobileShell
      navItems={navItems}
      activeTab={tab}
      onTabChange={setTab}
      title="Clan Salud · Médico"
      subtitle={detail ? `Paciente: ${detail.patient.full_name}` : 'Agenda médica'}
      unreadCount={unreadCount}
      onBellClick={() => setShowNotifs(true)}
    >
      {feedback && (
        <div
          className={`mb-3 flex items-center gap-2 rounded-2xl border p-3 text-xs font-semibold ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          )}
          {feedback.text}
        </div>
      )}

      {tab === 'visits' && (
        <div className="space-y-4">
          {/* Active alerts */}
          {notifications.filter((n) => !n.is_read && n.severity !== 'info').length > 0 && (
            <section className="space-y-2">
              <h3 className="px-1 text-xs font-bold uppercase tracking-wider text-rose-600">
                Alertas clínicas activas
              </h3>
              {notifications
                .filter((n) => !n.is_read && n.severity !== 'info')
                .slice(0, 3)
                .map((n) => (
                  <div key={n.id} className="rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-bold text-rose-900">{n.title}</p>
                      <button
                        type="button"
                        onClick={() => handleMarkRead(n.id)}
                        className="text-[10px] font-bold text-rose-700 underline"
                      >
                        Atendida
                      </button>
                    </div>
                    <p className="mt-1 text-rose-800">{n.message}</p>
                    <p className="mt-1 text-[10px] text-rose-600">{formatDateTime(n.created_at)}</p>
                  </div>
                ))}
            </section>
          )}

          <section className="space-y-2.5">
            <h3 className="px-1 text-xs font-bold uppercase tracking-wider text-slate-500">
              Agenda de visitas ({shifts.length})
            </h3>
            {shifts.map((s) => (
              <div
                key={s.id}
                onClick={() => handleSelectPatient(s.patient_id)}
                className="cursor-pointer rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs transition hover:border-indigo-300"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-slate-900">{s.patient_name}</p>
                  <StatusBadge
                    label={SHIFT_STATUS_LABELS[s.status] || s.status}
                    tone={s.status === 'completed' ? 'emerald' : 'indigo'}
                  />
                </div>
                <p className="mt-1 text-xs font-medium text-indigo-700">
                  {formatShortDate(s.start_time)} · {formatTime(s.start_time)} – {formatTime(s.end_time)}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">{s.patient_address}</p>
              </div>
            ))}
          </section>
        </div>
      )}

      {tab === 'patients' && (
        <div className="space-y-2.5">
          <h3 className="px-1 text-xs font-bold uppercase tracking-wider text-slate-500">
            Mis pacientes asignados ({patients.length})
          </h3>
          {patients.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => handleSelectPatient(p.id)}
              className={`w-full rounded-2xl border p-3.5 text-left shadow-xs transition ${
                selectedId === p.id
                  ? 'border-indigo-400 bg-indigo-50/40'
                  : 'border-slate-200 bg-white hover:border-indigo-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-slate-900">{p.full_name}</p>
                <span className="text-[11px] font-semibold text-slate-500">
                  {calcAge(p.birth_date)} años
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-600">{p.diagnoses}</p>
              <p className="mt-1 text-[11px] font-medium text-indigo-700">
                {p.health_insurance} · Alergias: {p.allergies}
              </p>
            </button>
          ))}
        </div>
      )}

      {tab === 'evolution' && detail && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-3.5">
            <p className="text-xs font-bold text-indigo-900">{detail.patient.full_name}</p>
            <p className="text-[11px] text-indigo-700">
              {detail.patient.diagnoses} · Alergias: {detail.patient.allergies}
            </p>
          </div>

          <section className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
            <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-900">
              <HeartPulse className="h-4 w-4 text-rose-500" />
              Curva de presión arterial
            </h4>
            <VitalChart vitals={detail.vitals} metric="bp" height={160} />
          </section>

          <form
            onSubmit={handleSaveVisit}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
          >
            <h3 className="mb-3 text-sm font-bold text-slate-900">Registrar visita y evolución médica</h3>
            <div className="space-y-2.5">
              <input
                required
                value={visitReason}
                onChange={(e) => setVisitReason(e.target.value)}
                placeholder="Motivo de consulta"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
              />
              <textarea
                rows={2}
                value={exam}
                onChange={(e) => setExam(e.target.value)}
                placeholder="Examen físico / hallazgos"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
              />
              <input
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                placeholder="Diagnóstico / impresión clínica"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
              />
              <textarea
                rows={3}
                required
                value={plan}
                onChange={(e) => setPlan(e.target.value)}
                placeholder="Conducta médica y evolución..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="mt-3 w-full rounded-2xl bg-indigo-600 py-3 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {busy ? 'Guardando...' : 'Guardar evolución médica'}
            </button>
          </form>
        </div>
      )}

      {tab === 'orders' && detail && (
        <div className="space-y-4">
          <form
            onSubmit={handleCreateOrder}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
          >
            <h3 className="mb-3 text-sm font-bold text-slate-900">
              Nueva indicación para {detail.patient.full_name}
            </h3>
            <div className="space-y-2.5">
              <select
                value={orderCat}
                onChange={(e) => setOrderCat(e.target.value as any)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold outline-none focus:border-indigo-500 focus:bg-white"
              >
                <option value="medication">Medicación</option>
                <option value="care">Pauta de cuidado</option>
                <option value="diet">Alimentación</option>
                <option value="therapy">Terapia / rehabilitación</option>
              </select>
              <input
                required
                value={orderTitle}
                onChange={(e) => setOrderTitle(e.target.value)}
                placeholder="Ej: Losartán 50 mg"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={orderDosage}
                  onChange={(e) => setOrderDosage(e.target.value)}
                  placeholder="Dosis (ej: 1 comp.)"
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                />
                <input
                  value={orderSchedule}
                  onChange={(e) => setOrderSchedule(e.target.value)}
                  placeholder="Horario (ej: 08:00 hs)"
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>
              <textarea
                rows={2}
                required
                value={orderInstructions}
                onChange={(e) => setOrderInstructions(e.target.value)}
                placeholder="Indicaciones detalladas para el cuidador y la familia..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="mt-3 w-full rounded-2xl bg-indigo-600 py-3 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {busy ? 'Publicando...' : 'Publicar indicación médica'}
            </button>
          </form>

          <section className="space-y-2.5">
            {detail.orders.map((o) => (
              <div key={o.id} className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <StatusBadge label={ORDER_CATEGORY_LABELS[o.category] || o.category} tone="indigo" />
                      <StatusBadge
                        label={o.status === 'active' ? 'Activa' : 'Suspendida'}
                        tone={o.status === 'active' ? 'emerald' : 'slate'}
                      />
                    </div>
                    <h4 className="mt-1.5 text-sm font-bold text-slate-900">{o.title}</h4>
                    <p className="text-[11px] font-semibold text-indigo-700">
                      {[o.dosage, o.schedule].filter(Boolean).join(' · ')}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">{o.instructions}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleOrder(o.id, o.status)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                    title={o.status === 'active' ? 'Suspender' : 'Reactivar'}
                  >
                    {o.status === 'active' ? (
                      <PauseCircle className="h-5 w-5 text-amber-600" />
                    ) : (
                      <PlayCircle className="h-5 w-5 text-emerald-600" />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </section>
        </div>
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
