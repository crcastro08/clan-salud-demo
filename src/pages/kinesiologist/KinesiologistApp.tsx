import { useEffect, useState, useCallback, type FormEvent } from 'react';
import { Activity, CalendarDays, ClipboardCheck, CheckCircle2, AlertTriangle } from 'lucide-react';
import { MobileShell, type MobileNavItem } from '../../components/MobileShell';
import { StatusBadge } from '../../components/StatusBadge';
import { NotificationsSheet } from '../../components/NotificationsSheet';
import { apiFetch } from '../../lib/api';
import { formatDateTime, formatShortDate, formatTime, SHIFT_STATUS_LABELS } from '../../lib/format';
import type { Patient, Shift, ClinicalNote, NotificationItem } from '../../types';

export function KinesiologistApp() {
  const [tab, setTab] = useState('sessions');
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [notes, setNotes] = useState<ClinicalNote[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [showNotifs, setShowNotifs] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Form
  const [therapyType, setTherapyType] = useState('Kinesiología motora');
  const [duration, setDuration] = useState('45');
  const [painEva, setPainEva] = useState('3');
  const [mobility, setMobility] = useState('Mejoría leve');
  const [exercises, setExercises] = useState('Movilidad articular activa, bipedestación asistida y marcha con andador');
  const [summary, setSummary] = useState('');

  const loadAll = useCallback(async () => {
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
      const cRes = await apiFetch<{ notes: ClinicalNote[] }>(
        `/api/notes?patient_id=${pid}&note_type=kinesiology`
      );
      setNotes(cRes.notes);
    }
  }, [selectedId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => setFeedback(null), 4500);
  };

  const handleSaveSession = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedId || !summary.trim()) return;
    setBusy(true);
    try {
      await apiFetch('/api/notes', {
        method: 'POST',
        body: JSON.stringify({
          patient_id: selectedId,
          note_type: 'kinesiology',
          title: `Sesión: ${therapyType}`,
          summary: summary.trim(),
          details: {
            tipo_terapia: therapyType,
            duracion_min: Number(duration),
            dolor_eva: Number(painEva),
            progreso_movilidad: mobility,
            ejercicios: exercises,
          },
        }),
      });
      setSummary('');
      showToast('ok', 'Sesión y evolución kinesiológica guardadas.');
      await loadAll();
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Error guardando sesión');
    } finally {
      setBusy(false);
    }
  };

  const handleCompleteShift = async (shiftId: number) => {
    await apiFetch('/api/shifts', {
      method: 'PATCH',
      body: JSON.stringify({ id: shiftId, status: 'completed' }),
    });
    showToast('ok', 'Sesión marcada como completada.');
    await loadAll();
  };

  const handleMarkRead = async (id: number) => {
    await apiFetch('/api/notifications', {
      method: 'PATCH',
      body: JSON.stringify({ id, is_read: true }),
    });
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
  };

  const activePatient = patients.find((p) => p.id === selectedId);
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const navItems: MobileNavItem[] = [
    { id: 'sessions', label: 'Agenda', icon: CalendarDays },
    { id: 'register', label: 'Registrar', icon: Activity },
    { id: 'history', label: 'Historial', icon: ClipboardCheck },
  ];

  return (
    <MobileShell
      navItems={navItems}
      activeTab={tab}
      onTabChange={setTab}
      title="Clan Salud · Kinesiología"
      subtitle={activePatient ? `Paciente: ${activePatient.full_name}` : 'Sesiones domiciliarias'}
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

      {patients.length > 1 && (
        <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
          {patients.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedId(p.id)}
              className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                selectedId === p.id
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200'
              }`}
            >
              {p.full_name}
            </button>
          ))}
        </div>
      )}

      {tab === 'sessions' && (
        <div className="space-y-2.5">
          <h3 className="px-1 text-xs font-bold uppercase tracking-wider text-slate-500">
            Mis sesiones programadas ({shifts.length})
          </h3>
          {shifts.map((s) => (
            <div key={s.id} className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-slate-900">{s.patient_name}</p>
                <StatusBadge
                  label={SHIFT_STATUS_LABELS[s.status] || s.status}
                  tone={s.status === 'completed' ? 'emerald' : 'teal'}
                />
              </div>
              <p className="mt-1 text-xs font-medium text-emerald-700">
                {formatShortDate(s.start_time)} · {formatTime(s.start_time)} – {formatTime(s.end_time)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">{s.patient_address}</p>
              {s.status !== 'completed' && (
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(s.patient_id);
                      setTab('register');
                    }}
                    className="flex-1 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    Cargar evolución
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCompleteShift(s.id)}
                    className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                  >
                    Finalizar
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'register' && (
        <form
          onSubmit={handleSaveSession}
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
        >
          <h3 className="mb-3 text-sm font-bold text-slate-900">
            Registro de sesión y evolución kinesiológica
          </h3>
          <div className="space-y-3">
            <label className="block text-[11px] font-semibold text-slate-600">
              Tipo de terapia
              <select
                value={therapyType}
                onChange={(e) => setTherapyType(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold outline-none focus:border-emerald-500 focus:bg-white"
              >
                <option>Kinesiología motora</option>
                <option>Kinesiología respiratoria</option>
                <option>Neurorehabilitación</option>
                <option>Reeducación de marcha</option>
              </select>
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="text-[11px] font-semibold text-slate-600">
                Duración (min)
                <input
                  type="number"
                  min={15}
                  max={120}
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold outline-none focus:border-emerald-500 focus:bg-white"
                />
              </label>
              <label className="text-[11px] font-semibold text-slate-600">
                Progreso movilidad
                <select
                  value={mobility}
                  onChange={(e) => setMobility(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 focus:bg-white"
                >
                  <option>Excelente progreso</option>
                  <option>Mejoría leve</option>
                  <option>Estable</option>
                  <option>Fatiga / regresión leve</option>
                </select>
              </label>
            </div>

            <label className="block text-[11px] font-semibold text-slate-600">
              Escala de dolor EVA: <span className="font-extrabold text-emerald-700">{painEva}/10</span>
              <input
                type="range"
                min={0}
                max={10}
                value={painEva}
                onChange={(e) => setPainEva(e.target.value)}
                className="mt-1.5 w-full accent-emerald-600"
              />
            </label>

            <label className="block text-[11px] font-semibold text-slate-600">
              Ejercicios realizados
              <textarea
                rows={2}
                value={exercises}
                onChange={(e) => setExercises(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 focus:bg-white"
              />
            </label>

            <label className="block text-[11px] font-semibold text-slate-600">
              Evolución y observaciones
              <textarea
                rows={3}
                required
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Tolerancia al ejercicio, estabilidad, objetivos para la próxima sesión..."
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 focus:bg-white"
              />
            </label>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="mt-4 w-full rounded-2xl bg-emerald-600 py-3 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {busy ? 'Guardando...' : 'Guardar sesión kinesiológica'}
          </button>
        </form>
      )}

      {tab === 'history' && (
        <div className="space-y-2.5">
          <h3 className="px-1 text-xs font-bold uppercase tracking-wider text-slate-500">
            Evoluciones kinesiológicas ({notes.length})
          </h3>
          {notes.map((n) => (
            <div key={n.id} className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-900">{n.title}</p>
                {n.details?.dolor_eva !== undefined && (
                  <StatusBadge label={`EVA ${n.details.dolor_eva}/10`} tone="emerald" />
                )}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{n.summary}</p>
              {n.details?.progreso_movilidad && (
                <p className="mt-1.5 text-[11px] font-semibold text-emerald-700">
                  {n.details.progreso_movilidad}
                  {n.details.duracion_min ? ` · ${n.details.duracion_min} min` : ''}
                </p>
              )}
              <p className="mt-1.5 text-[10px] text-slate-400">
                {n.author_name} · {formatDateTime(n.created_at)}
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
