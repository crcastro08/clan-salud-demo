import { useEffect, useState, useCallback, type FormEvent } from 'react';
import {
  CalendarClock,
  HeartPulse,
  ClipboardList,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Pill,
  LogIn,
  LogOut,
  Plus,
} from 'lucide-react';
import { MobileShell, type MobileNavItem } from '../../components/MobileShell';
import { StatusBadge } from '../../components/StatusBadge';
import { NotificationsSheet } from '../../components/NotificationsSheet';
import { apiFetch } from '../../lib/api';
import {
  formatDateTime,
  formatTime,
  formatShortDate,
  SHIFT_STATUS_LABELS,
  ORDER_CATEGORY_LABELS,
} from '../../lib/format';
import type {
  Patient,
  Shift,
  VitalSign,
  ClinicalNote,
  MedicalOrder,
  NotificationItem,
} from '../../types';

export function CaregiverApp() {
  const [tab, setTab] = useState('today');
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<number | null>(null);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [vitals, setVitals] = useState<VitalSign[]>([]);
  const [notes, setNotes] = useState<ClinicalNote[]>([]);
  const [orders, setOrders] = useState<MedicalOrder[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [showNotifs, setShowNotifs] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'warn' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Vitals form
  const [systolic, setSystolic] = useState('125');
  const [diastolic, setDiastolic] = useState('78');
  const [heartRate, setHeartRate] = useState('74');
  const [temperature, setTemperature] = useState('36.5');
  const [oxygenSat, setOxygenSat] = useState('97');
  const [glucose, setGlucose] = useState('108');
  const [vitalNotes, setVitalNotes] = useState('');

  // Daily note form
  const [mood, setMood] = useState('Tranquila y animada');
  const [feeding, setFeeding] = useState('Completa (desayuno y almuerzo)');
  const [hydration, setHydration] = useState('Buena (1.5 L)');
  const [hygiene, setHygiene] = useState('Realizada sin inconvenientes');
  const [medsGiven, setMedsGiven] = useState(true);
  const [noteSummary, setNoteSummary] = useState('');

  const loadAll = useCallback(async () => {
    try {
      const [pRes, sRes, nRes] = await Promise.all([
        apiFetch<{ patients: Patient[] }>('/api/patients'),
        apiFetch<{ shifts: Shift[] }>('/api/shifts'),
        apiFetch<{ notifications: NotificationItem[] }>('/api/notifications'),
      ]);
      setPatients(pRes.patients);
      setShifts(sRes.shifts);
      setNotifications(nRes.notifications);
      const pid = selectedPatientId || pRes.patients[0]?.id || null;
      if (pid) {
        setSelectedPatientId(pid);
        const [vRes, cRes, oRes] = await Promise.all([
          apiFetch<{ vitals: VitalSign[] }>(`/api/vitals?patient_id=${pid}`),
          apiFetch<{ notes: ClinicalNote[] }>(`/api/notes?patient_id=${pid}`),
          apiFetch<{ orders: MedicalOrder[] }>(`/api/orders?patient_id=${pid}`),
        ]);
        setVitals(vRes.vitals);
        setNotes(cRes.notes);
        setOrders(oRes.orders);
      }
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Error cargando datos' });
    }
  }, [selectedPatientId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const showToast = (type: 'ok' | 'warn' | 'err', text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => setFeedback(null), 5000);
  };

  const activeShift =
    shifts.find((s) => s.status === 'in_progress') ||
    shifts.find((s) => s.status === 'scheduled') ||
    shifts[0];

  const handleAttendance = async (action: 'check_in' | 'check_out', shift: Shift) => {
    setBusy(true);
    try {
      await apiFetch('/api/attendance', {
        method: 'POST',
        body: JSON.stringify({
          action,
          shift_id: shift.id,
          patient_id: shift.patient_id,
          address: shift.patient_address || 'Domicilio verificado (GPS simulado)',
          lat: -34.5889,
          lng: -58.4105,
        }),
      });
      showToast(
        'ok',
        action === 'check_in'
          ? 'Asistencia iniciada (Check-in registrado)'
          : 'Turno finalizado (Check-out registrado)'
      );
      await loadAll();
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'No se pudo registrar asistencia');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveVital = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedPatientId) return;
    setBusy(true);
    try {
      const res = await apiFetch<{ vital: VitalSign; alert_triggered: boolean }>('/api/vitals', {
        method: 'POST',
        body: JSON.stringify({
          patient_id: selectedPatientId,
          systolic: Number(systolic),
          diastolic: Number(diastolic),
          heart_rate: Number(heartRate),
          temperature: Number(temperature),
          oxygen_sat: Number(oxygenSat),
          glucose: glucose ? Number(glucose) : null,
          notes: vitalNotes,
        }),
      });
      setVitalNotes('');
      if (res.alert_triggered) {
        showToast(
          'warn',
          `Signo vital guardado con ALERTA: ${res.vital.alert_reason}. Se notificó al Médico y Admin.`
        );
      } else {
        showToast('ok', 'Signos vitales registrados correctamente.');
      }
      await loadAll();
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Error guardando signos vitales');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveNote = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedPatientId || !noteSummary.trim()) return;
    setBusy(true);
    try {
      await apiFetch('/api/notes', {
        method: 'POST',
        body: JSON.stringify({
          patient_id: selectedPatientId,
          note_type: 'caregiver_daily',
          title: 'Evolución diaria de cuidado',
          summary: noteSummary.trim(),
          details: {
            estado_animo: mood,
            alimentacion: feeding,
            hidratacion: hydration,
            higiene: hygiene,
            medicacion_administrada: medsGiven ? 'Sí' : 'Pendiente',
          },
        }),
      });
      setNoteSummary('');
      showToast('ok', 'Evolución diaria guardada y visible para Familia y Médico.');
      await loadAll();
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Error guardando evolución');
    } finally {
      setBusy(false);
    }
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
    { id: 'today', label: 'Inicio', icon: Clock },
    { id: 'vitals', label: 'Vitales', icon: HeartPulse },
    { id: 'notes', label: 'Evolución', icon: ClipboardList },
    { id: 'shifts', label: 'Turnos', icon: CalendarClock },
  ];

  const activePatient = patients.find((p) => p.id === selectedPatientId);

  return (
    <MobileShell
      navItems={navItems}
      activeTab={tab}
      onTabChange={setTab}
      title="Clan Salud · Cuidador"
      subtitle={activePatient ? `Paciente: ${activePatient.full_name}` : 'Mis guardias'}
      unreadCount={unreadCount}
      onBellClick={() => setShowNotifs(true)}
    >
      {feedback && (
        <div
          className={`mb-3 flex items-start gap-2 rounded-2xl border p-3 text-xs font-semibold ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : feedback.type === 'warn'
              ? 'border-amber-200 bg-amber-50 text-amber-900'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Patient selector */}
      {patients.length > 1 && (
        <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
          {patients.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedPatientId(p.id)}
              className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                selectedPatientId === p.id
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
              }`}
            >
              {p.full_name}
            </button>
          ))}
        </div>
      )}

      {tab === 'today' && (
        <div className="space-y-3.5">
          {/* Active shift check-in card */}
          {activeShift ? (
            <div className="rounded-3xl bg-gradient-to-br from-teal-600 to-teal-800 p-4 text-white shadow-lg shadow-teal-700/20">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                  {SHIFT_STATUS_LABELS[activeShift.status] || activeShift.status}
                </span>
                <span className="text-xs font-semibold text-teal-100">
                  {formatShortDate(activeShift.start_time)} · {formatTime(activeShift.start_time)}–
                  {formatTime(activeShift.end_time)}
                </span>
              </div>
              <h2 className="mt-2.5 text-lg font-extrabold">{activeShift.patient_name}</h2>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-teal-100">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                {activeShift.patient_address}
              </p>

              <div className="mt-4 flex gap-2">
                {activeShift.status !== 'in_progress' && activeShift.status !== 'completed' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleAttendance('check_in', activeShift)}
                    className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm font-extrabold text-teal-800 shadow-sm transition hover:bg-teal-50 disabled:opacity-60"
                  >
                    <LogIn className="h-4 w-4" />
                    Registrar Check-in
                  </button>
                )}
                {activeShift.status === 'in_progress' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleAttendance('check_out', activeShift)}
                    className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-amber-400 px-4 py-3 text-sm font-extrabold text-slate-900 shadow-sm transition hover:bg-amber-300 disabled:opacity-60"
                  >
                    <LogOut className="h-4 w-4" />
                    Registrar Check-out
                  </button>
                )}
                {activeShift.status === 'completed' && (
                  <div className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-white/15 px-4 py-2.5 text-xs font-semibold">
                    <CheckCircle2 className="h-4 w-4" />
                    Asistencia completada
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 text-center text-sm text-slate-500">
              No tenés turnos programados por ahora.
            </div>
          )}

          {/* Quick Actions */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setTab('vitals')}
              className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 text-left shadow-xs transition hover:border-teal-300"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                <HeartPulse className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900">Signos vitales</p>
                <p className="text-[10px] text-slate-500">Cargar control</p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setTab('notes')}
              className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 text-left shadow-xs transition hover:border-teal-300"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                <Plus className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900">Evolución</p>
                <p className="text-[10px] text-slate-500">Parte diario</p>
              </div>
            </button>
          </div>

          {/* Active medical orders */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <Pill className="h-4 w-4 text-indigo-600" />
                Indicaciones médicas activas
              </h3>
              <span className="text-[11px] font-semibold text-slate-500">
                {orders.filter((o) => o.status === 'active').length} vigentes
              </span>
            </div>
            <div className="space-y-2.5">
              {orders
                .filter((o) => o.status === 'active')
                .map((o) => (
                  <div key={o.id} className="rounded-xl bg-slate-50 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-slate-900">{o.title}</p>
                      <StatusBadge
                        label={ORDER_CATEGORY_LABELS[o.category] || o.category}
                        tone={o.category === 'medication' ? 'indigo' : 'teal'}
                      />
                    </div>
                    {(o.dosage || o.schedule) && (
                      <p className="mt-1 text-[11px] font-semibold text-teal-700">
                        {[o.dosage, o.schedule].filter(Boolean).join(' · ')}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-slate-600">{o.instructions}</p>
                  </div>
                ))}
              {orders.filter((o) => o.status === 'active').length === 0 && (
                <p className="text-xs text-slate-500">Sin indicaciones activas registradas.</p>
              )}
            </div>
          </section>
        </div>
      )}

      {tab === 'vitals' && (
        <div className="space-y-4">
          <form
            onSubmit={handleSaveVital}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
          >
            <h3 className="text-sm font-bold text-slate-900">Registrar signos vitales</h3>
            <p className="mb-3 text-[11px] text-slate-500">
              Si los valores superan rangos seguros, se enviará una alerta automática.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="text-[11px] font-semibold text-slate-600">
                Sistólica (mmHg)
                <input
                  type="number"
                  required
                  value={systolic}
                  onChange={(e) => setSystolic(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900 outline-none focus:border-teal-500 focus:bg-white"
                />
              </label>
              <label className="text-[11px] font-semibold text-slate-600">
                Diastólica (mmHg)
                <input
                  type="number"
                  required
                  value={diastolic}
                  onChange={(e) => setDiastolic(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900 outline-none focus:border-teal-500 focus:bg-white"
                />
              </label>
              <label className="text-[11px] font-semibold text-slate-600">
                Frec. cardíaca (lpm)
                <input
                  type="number"
                  required
                  value={heartRate}
                  onChange={(e) => setHeartRate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900 outline-none focus:border-teal-500 focus:bg-white"
                />
              </label>
              <label className="text-[11px] font-semibold text-slate-600">
                Temperatura (°C)
                <input
                  type="number"
                  step="0.1"
                  required
                  value={temperature}
                  onChange={(e) => setTemperature(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900 outline-none focus:border-teal-500 focus:bg-white"
                />
              </label>
              <label className="text-[11px] font-semibold text-slate-600">
                Saturación SpO₂ (%)
                <input
                  type="number"
                  required
                  value={oxygenSat}
                  onChange={(e) => setOxygenSat(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900 outline-none focus:border-teal-500 focus:bg-white"
                />
              </label>
              <label className="text-[11px] font-semibold text-slate-600">
                Glucemia (mg/dL)
                <input
                  type="number"
                  value={glucose}
                  onChange={(e) => setGlucose(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900 outline-none focus:border-teal-500 focus:bg-white"
                />
              </label>
            </div>
            <textarea
              rows={2}
              value={vitalNotes}
              onChange={(e) => setVitalNotes(e.target.value)}
              placeholder="Observaciones (opcional, ej: tomada luego del desayuno)"
              className="mt-2.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 outline-none focus:border-teal-500 focus:bg-white"
            />
            <button
              type="submit"
              disabled={busy}
              className="mt-3 w-full rounded-2xl bg-teal-600 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-teal-700 disabled:opacity-60"
            >
              {busy ? 'Guardando...' : 'Guardar signos vitales'}
            </button>
          </form>

          <section className="space-y-2">
            <h4 className="px-1 text-xs font-bold uppercase tracking-wider text-slate-500">
              Últimos registros
            </h4>
            {vitals.slice(0, 8).map((v) => (
              <div
                key={v.id}
                className={`rounded-2xl border p-3.5 ${
                  v.is_alert ? 'border-rose-200 bg-rose-50/60' : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900">
                    PA {v.systolic}/{v.diastolic} · FC {v.heart_rate} · {v.oxygen_sat}%
                  </span>
                  {v.is_alert ? (
                    <StatusBadge label="Alerta" tone="rose" dot />
                  ) : (
                    <StatusBadge label="Normal" tone="emerald" />
                  )}
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  Temp {v.temperature}°C{v.glucose ? ` · Gluc ${v.glucose}` : ''} ·{' '}
                  {formatDateTime(v.recorded_at)}
                </p>
                {v.alert_reason && (
                  <p className="mt-1 text-[11px] font-semibold text-rose-700">{v.alert_reason}</p>
                )}
              </div>
            ))}
          </section>
        </div>
      )}

      {tab === 'notes' && (
        <div className="space-y-4">
          <form
            onSubmit={handleSaveNote}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
          >
            <h3 className="mb-3 text-sm font-bold text-slate-900">Nueva evolución diaria</h3>
            <div className="space-y-2.5">
              <label className="block text-[11px] font-semibold text-slate-600">
                Estado de ánimo
                <input
                  value={mood}
                  onChange={(e) => setMood(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-teal-500 focus:bg-white"
                />
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <label className="text-[11px] font-semibold text-slate-600">
                  Alimentación
                  <input
                    value={feeding}
                    onChange={(e) => setFeeding(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-teal-500 focus:bg-white"
                  />
                </label>
                <label className="text-[11px] font-semibold text-slate-600">
                  Hidratación
                  <input
                    value={hydration}
                    onChange={(e) => setHydration(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-teal-500 focus:bg-white"
                  />
                </label>
              </div>
              <label className="block text-[11px] font-semibold text-slate-600">
                Higiene y confort
                <input
                  value={hygiene}
                  onChange={(e) => setHygiene(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-teal-500 focus:bg-white"
                />
              </label>
              <label className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={medsGiven}
                  onChange={(e) => setMedsGiven(e.target.checked)}
                  className="h-4 w-4 accent-teal-600"
                />
                Medicación indicada administrada en horario
              </label>
              <textarea
                rows={3}
                required
                value={noteSummary}
                onChange={(e) => setNoteSummary(e.target.value)}
                placeholder="Resumen de la jornada, actividades realizadas u observaciones..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-teal-500 focus:bg-white"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="mt-3 w-full rounded-2xl bg-teal-600 py-3 text-sm font-bold text-white transition hover:bg-teal-700 disabled:opacity-60"
            >
              {busy ? 'Guardando...' : 'Publicar evolución diaria'}
            </button>
          </form>

          <section className="space-y-2.5">
            <h4 className="px-1 text-xs font-bold uppercase tracking-wider text-slate-500">
              Historial reciente
            </h4>
            {notes.slice(0, 10).map((n) => (
              <div key={n.id} className="rounded-2xl border border-slate-200 bg-white p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900">{n.title}</span>
                  <StatusBadge
                    label={
                      n.note_type === 'medical'
                        ? 'Médica'
                        : n.note_type === 'kinesiology'
                        ? 'Kine'
                        : 'Diaria'
                    }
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
                <p className="mt-2 text-[10px] font-medium text-slate-400">
                  {n.author_name} · {formatDateTime(n.created_at)}
                </p>
              </div>
            ))}
          </section>
        </div>
      )}

      {tab === 'shifts' && (
        <div className="space-y-2.5">
          <h3 className="px-1 text-xs font-bold uppercase tracking-wider text-slate-500">
            Mis turnos asignados ({shifts.length})
          </h3>
          {shifts.map((s) => (
            <div key={s.id} className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-slate-900">{s.patient_name}</p>
                <StatusBadge
                  label={SHIFT_STATUS_LABELS[s.status] || s.status}
                  tone={
                    s.status === 'completed'
                      ? 'emerald'
                      : s.status === 'in_progress'
                      ? 'teal'
                      : s.status === 'cancelled'
                      ? 'rose'
                      : 'sky'
                  }
                  dot
                />
              </div>
              <p className="mt-1 text-xs font-medium text-slate-600">
                {formatShortDate(s.start_time)} · {formatTime(s.start_time)} a {formatTime(s.end_time)}
              </p>
              <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                <MapPin className="h-3 w-3" />
                {s.patient_address}
              </p>
            </div>
          ))}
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
