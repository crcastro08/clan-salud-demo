import { useEffect, useState, useCallback, type FormEvent } from 'react';
import {
  LayoutDashboard,
  Users,
  UserCog,
  CalendarClock,
  Receipt,
  Bell,
  ShieldCheck,
  RotateCcw,
  Plus,
  Search,
  AlertTriangle,
  CheckCircle2,
  X,
  Send,
  Eye,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { AdminShell, type AdminNavItem } from '../../components/AdminShell';
import { StatusBadge } from '../../components/StatusBadge';
import { PrintableModal } from '../../components/PrintableModal';
import { apiFetch } from '../../lib/api';
import {
  calcAge,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatShortDate,
  formatTime,
  ROLE_LABELS,
  ROLE_SOFT_COLORS,
  SHIFT_TYPE_LABELS,
  SHIFT_STATUS_LABELS,
  INVOICE_STATUS_LABELS,
} from '../../lib/format';
import type {
  DashboardData,
  Patient,
  User,
  UserRole,
  Shift,
  Invoice,
  NotificationItem,
  AuditLog,
} from '../../types';

export function AdminApp() {
  const [tab, setTab] = useState('dashboard');
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [shiftFilter, setShiftFilter] = useState<string>('all');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Modals
  const [showNewPatient, setShowNewPatient] = useState(false);
  const [showNewUser, setShowNewUser] = useState(false);
  const [showNewShift, setShowNewShift] = useState(false);
  const [showNewInvoice, setShowNewInvoice] = useState(false);
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);

  // Form states
  const [pForm, setPForm] = useState({
    full_name: '',
    dni: '',
    birth_date: '1945-06-15',
    address: '',
    neighborhood: 'Palermo',
    health_insurance: 'OSDE',
    plan_name: 'Plan Integral 40h',
    diagnoses: '',
    allergies: 'Sin alergias conocidas',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    mobility_level: 'Asistida parcial',
  });

  const [uForm, setUForm] = useState({
    full_name: '',
    email: '',
    role: 'caregiver' as UserRole,
    phone: '',
    license_number: '',
    specialty: '',
  });

  const [sForm, setSForm] = useState({
    patient_id: '',
    professional_id: '',
    shift_type: 'caregiver' as 'caregiver' | 'medical_visit' | 'kinesiology',
    start_time: new Date(Date.now() + 2 * 3600 * 1000).toISOString().slice(0, 16),
    end_time: new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 16),
    notes: '',
  });

  const [iForm, setIForm] = useState({
    patient_id: '',
    billing_period: 'Enero 2027',
    due_date: '2027-01-10',
    amount: '485000',
    description: 'Servicio mensual de cuidado domiciliario',
  });

  const [notifForm, setNotifForm] = useState({
    recipient_role: 'caregiver',
    severity: 'info',
    title: '',
    message: '',
  });

  const showToast = (type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => setFeedback(null), 5000);
  };

  const loadAll = useCallback(async () => {
    try {
      const [dRes, pRes, uRes, sRes, bRes, nRes, aRes] = await Promise.all([
        apiFetch<DashboardData>('/api/dashboard'),
        apiFetch<{ patients: Patient[] }>('/api/patients'),
        apiFetch<{ users: User[] }>('/api/users'),
        apiFetch<{ shifts: Shift[] }>('/api/shifts'),
        apiFetch<{ invoices: Invoice[] }>('/api/billing'),
        apiFetch<{ notifications: NotificationItem[] }>('/api/notifications'),
        apiFetch<{ logs: AuditLog[] }>('/api/audit'),
      ]);
      setDashboard(dRes);
      setPatients(pRes.patients);
      setUsers(uRes.users);
      setShifts(sRes.shifts);
      setInvoices(bRes.invoices);
      setNotifications(nRes.notifications);
      setAuditLogs(aRes.logs);
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Error cargando panel');
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleResetDemo = async () => {
    if (!window.confirm('¿Restablecer todos los datos simulados de Clan Salud (40 pacientes y 90 cuidadores)?')) {
      return;
    }
    setBusy(true);
    try {
      await apiFetch('/api/demo/reset', { method: 'POST' });
      showToast('ok', 'Base de datos demo restablecida correctamente.');
      await loadAll();
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'No se pudo restablecer la demo');
    } finally {
      setBusy(false);
    }
  };

  const handleCreatePatient = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiFetch('/api/patients', { method: 'POST', body: JSON.stringify(pForm) });
      setShowNewPatient(false);
      setPForm({
        ...pForm,
        full_name: '',
        dni: '',
        address: '',
        diagnoses: '',
        emergency_contact_name: '',
        emergency_contact_phone: '',
      });
      showToast('ok', 'Paciente creado correctamente.');
      await loadAll();
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Error creando paciente');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateUser = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiFetch('/api/users', { method: 'POST', body: JSON.stringify(uForm) });
      setShowNewUser(false);
      setUForm({
        full_name: '',
        email: '',
        role: 'caregiver',
        phone: '',
        license_number: '',
        specialty: '',
      });
      showToast('ok', 'Usuario / profesional creado (clave inicial: demo1234).');
      await loadAll();
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Error creando usuario');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleUser = async (u: User) => {
    await apiFetch('/api/users', {
      method: 'PATCH',
      body: JSON.stringify({ id: u.id, active: !u.active }),
    });
    showToast('ok', `${u.full_name} ${!u.active ? 'activado' : 'desactivado'}.`);
    await loadAll();
  };

  const handleCreateShift = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiFetch('/api/shifts', {
        method: 'POST',
        body: JSON.stringify({
          patient_id: Number(sForm.patient_id),
          professional_id: Number(sForm.professional_id),
          shift_type: sForm.shift_type,
          start_time: new Date(sForm.start_time).toISOString(),
          end_time: new Date(sForm.end_time).toISOString(),
          notes: sForm.notes,
        }),
      });
      setShowNewShift(false);
      showToast('ok', 'Turno asignado correctamente.');
      await loadAll();
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Error creando turno');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateInvoice = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const amountNum = Number(iForm.amount);
      await apiFetch('/api/billing', {
        method: 'POST',
        body: JSON.stringify({
          patient_id: Number(iForm.patient_id),
          billing_period: iForm.billing_period,
          due_date: iForm.due_date,
          amount: amountNum,
          items: [
            {
              description: iForm.description,
              quantity: 1,
              unit_price: amountNum,
              total: amountNum,
            },
          ],
        }),
      });
      setShowNewInvoice(false);
      showToast('ok', 'Factura emitida correctamente.');
      await loadAll();
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Error emitiendo factura');
    } finally {
      setBusy(false);
    }
  };

  const handleMarkPaid = async (inv: Invoice) => {
    await apiFetch('/api/billing', {
      method: 'PATCH',
      body: JSON.stringify({ id: inv.id, status: 'paid', payment_method: 'Transferencia bancaria' }),
    });
    showToast('ok', `Factura ${inv.invoice_number} marcada como pagada.`);
    await loadAll();
  };

  const handleSendNotification = async (e: FormEvent) => {
    e.preventDefault();
    if (!notifForm.title.trim() || !notifForm.message.trim()) return;
    setBusy(true);
    try {
      await apiFetch('/api/notifications', {
        method: 'POST',
        body: JSON.stringify(notifForm),
      });
      setNotifForm({ ...notifForm, title: '', message: '' });
      showToast('ok', 'Notificación enviada al perfil seleccionado.');
      await loadAll();
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Error enviando notificación');
    } finally {
      setBusy(false);
    }
  };

  const unreadAlerts = notifications.filter((n) => !n.is_read && n.severity !== 'info').length;

  const navItems: AdminNavItem[] = [
    { id: 'dashboard', label: 'Resumen', icon: LayoutDashboard },
    { id: 'patients', label: 'Pacientes', icon: Users, badge: patients.length },
    { id: 'users', label: 'Profesionales', icon: UserCog },
    { id: 'shifts', label: 'Turnos', icon: CalendarClock },
    { id: 'billing', label: 'Facturación', icon: Receipt },
    { id: 'notifications', label: 'Alertas y envíos', icon: Bell, badge: unreadAlerts || undefined },
    { id: 'audit', label: 'Auditoría', icon: ShieldCheck },
  ];

  const filteredPatients = patients.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.full_name.toLowerCase().includes(q) ||
      p.dni.toLowerCase().includes(q) ||
      p.neighborhood.toLowerCase().includes(q) ||
      p.health_insurance.toLowerCase().includes(q)
    );
  });

  const filteredUsers = users.filter((u) => {
    const matchRole = roleFilter === 'all' || u.role === roleFilter;
    const q = search.trim().toLowerCase();
    const matchQ =
      !q || u.full_name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    return matchRole && matchQ;
  });

  const filteredShifts = shifts.filter((s) => shiftFilter === 'all' || s.status === shiftFilter);

  const totalPaid = invoices.filter((i) => i.status === 'paid').reduce((s, i) => s + Number(i.amount), 0);
  const totalPending = invoices
    .filter((i) => i.status === 'pending')
    .reduce((s, i) => s + Number(i.amount), 0);
  const totalOverdue = invoices
    .filter((i) => i.status === 'overdue')
    .reduce((s, i) => s + Number(i.amount), 0);

  return (
    <AdminShell
      navItems={navItems}
      activeTab={tab}
      onTabChange={(id) => {
        setTab(id);
        setSearch('');
      }}
      title={navItems.find((n) => n.id === tab)?.label || 'Panel Administrativo'}
      subtitle="Clan Salud · Gestión operativa y sanitaria (PostgreSQL integrado en Netlify)"
      headerActions={
        <button
          type="button"
          disabled={busy}
          onClick={handleResetDemo}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-60"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Restablecer demo
        </button>
      }
    >
      {feedback && (
        <div
          className={`mb-4 flex items-center gap-2 rounded-2xl border px-4 py-3 text-xs font-semibold ${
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

      {tab === 'dashboard' && (
        <div className="space-y-5">
          {/* KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold text-slate-500">Pacientes activos</p>
              <p className="mt-2 text-3xl font-extrabold text-slate-900">
                {dashboard?.stats?.patients ?? patients.length}
              </p>
              <p className="mt-1 text-xs font-medium text-teal-700">Cobertura domiciliaria vigente</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold text-slate-500">Cuidadores activos</p>
              <p className="mt-2 text-3xl font-extrabold text-slate-900">
                {dashboard?.stats?.caregivers ?? users.filter((u) => u.role === 'caregiver').length}
              </p>
              <p className="mt-1 text-xs font-medium text-slate-500">
                +{dashboard?.stats?.doctors ?? 0} médicos · +{dashboard?.stats?.kinesiologists ?? 0} kine
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold text-slate-500">Alertas clínicas abiertas</p>
              <p className="mt-2 text-3xl font-extrabold text-rose-600">
                {dashboard?.stats?.open_alerts ?? unreadAlerts}
              </p>
              <p className="mt-1 text-xs font-medium text-slate-500">Signos vitales fuera de rango</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold text-slate-500">Facturación cobrada</p>
              <p className="mt-2 text-2xl font-extrabold text-emerald-700">
                {formatCurrency(totalPaid)}
              </p>
              <p className="mt-1 text-xs font-medium text-amber-700">
                Pendiente: {formatCurrency(totalPending + totalOverdue)}
              </p>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
            {/* Billing chart */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
              <h3 className="text-sm font-bold text-slate-900">Evolución de facturación (ARS)</h3>
              <p className="mb-4 text-xs text-slate-500">Comparativa cobrada vs pendiente por período</p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dashboard?.billing_chart || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} />
                    <Tooltip
                      formatter={(val: any) => formatCurrency(Number(val))}
                      contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                    />
                    <Bar dataKey="paid" name="Cobrada" fill="#0d9488" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="pending" name="Pendiente" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="overdue" name="Vencida" fill="#e11d48" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Active alerts feed */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">Alertas recientes</h3>
                <button
                  type="button"
                  onClick={() => setTab('notifications')}
                  className="text-xs font-semibold text-teal-600 hover:underline"
                >
                  Ver todas
                </button>
              </div>
              <div className="space-y-2.5">
                {(dashboard?.recent_alerts || notifications.slice(0, 4)).slice(0, 5).map((n) => (
                  <div key={n.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-slate-900">{n.title}</p>
                      <StatusBadge
                        label={n.severity === 'critical' ? 'Crítica' : n.severity === 'warning' ? 'Atención' : 'Info'}
                        tone={n.severity === 'critical' ? 'rose' : n.severity === 'warning' ? 'amber' : 'sky'}
                      />
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{n.message}</p>
                    <p className="mt-1 text-[10px] text-slate-400">{formatDateTime(n.created_at)}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'patients' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full max-w-sm">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por nombre, DNI, barrio u obra social..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-teal-500"
              />
            </div>
            <button
              type="button"
              onClick={() => setShowNewPatient(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700"
            >
              <Plus className="h-4 w-4" />
              Nuevo paciente
            </button>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Paciente</th>
                    <th className="px-4 py-3 font-semibold">Edad / DNI</th>
                    <th className="px-4 py-3 font-semibold">Barrio</th>
                    <th className="px-4 py-3 font-semibold">Cobertura</th>
                    <th className="px-4 py-3 font-semibold">Movilidad</th>
                    <th className="px-4 py-3 font-semibold">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPatients.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900">{p.full_name}</p>
                        <p className="max-w-xs truncate text-[11px] text-slate-500">{p.diagnoses}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {calcAge(p.birth_date)} años · {p.dni}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{p.neighborhood}</td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-800">{p.health_insurance}</p>
                        <p className="text-[11px] text-slate-500">{p.plan_name}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{p.mobility_level}</td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          label={p.status === 'active' ? 'Activo' : 'Pausado'}
                          tone={p.status === 'active' ? 'emerald' : 'amber'}
                          dot
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar usuario..."
                  className="rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-teal-500"
                />
              </div>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-teal-500"
              >
                <option value="all">Todos los roles ({users.length})</option>
                <option value="caregiver">Cuidadores ({users.filter((u) => u.role === 'caregiver').length})</option>
                <option value="doctor">Médicos ({users.filter((u) => u.role === 'doctor').length})</option>
                <option value="kinesiologist">Kinesiólogos ({users.filter((u) => u.role === 'kinesiologist').length})</option>
                <option value="family">Familiares ({users.filter((u) => u.role === 'family').length})</option>
                <option value="admin">Admins ({users.filter((u) => u.role === 'admin').length})</option>
              </select>
            </div>
            <button
              type="button"
              onClick={() => setShowNewUser(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700"
            >
              <Plus className="h-4 w-4" />
              Alta usuario
            </button>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Nombre</th>
                    <th className="px-4 py-3 font-semibold">Rol</th>
                    <th className="px-4 py-3 font-semibold">Especialidad / Matrícula</th>
                    <th className="px-4 py-3 font-semibold">Estado</th>
                    <th className="px-4 py-3 text-right font-semibold">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.slice(0, 60).map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5">
                        <p className="font-bold text-slate-900">{u.full_name}</p>
                        <p className="text-[11px] text-slate-500">{u.email}</p>
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${ROLE_SOFT_COLORS[u.role]}`}
                        >
                          {ROLE_LABELS[u.role]}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">
                        {[u.specialty, u.license_number].filter(Boolean).join(' · ') || '—'}
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusBadge label={u.active ? 'Activo' : 'Inactivo'} tone={u.active ? 'emerald' : 'slate'} />
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleToggleUser(u)}
                          className="text-[11px] font-semibold text-teal-700 hover:underline"
                        >
                          {u.active ? 'Desactivar' : 'Activar'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {filteredUsers.length > 60 && (
              <p className="border-t border-slate-100 bg-slate-50 px-4 py-2 text-[11px] text-slate-500">
                Mostrando 60 de {filteredUsers.length} registros. Usá el buscador para filtrar.
              </p>
            )}
          </div>
        </div>
      )}

      {tab === 'shifts' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <select
              value={shiftFilter}
              onChange={(e) => setShiftFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-teal-500"
            >
              <option value="all">Todos los estados ({shifts.length})</option>
              <option value="scheduled">Programados</option>
              <option value="in_progress">En curso</option>
              <option value="completed">Completados</option>
            </select>
            <button
              type="button"
              onClick={() => {
                setSForm((f) => ({
                  ...f,
                  patient_id: f.patient_id || String(patients[0]?.id || ''),
                  professional_id:
                    f.professional_id ||
                    String(users.find((u) => u.role === 'caregiver')?.id || ''),
                }));
                setShowNewShift(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700"
            >
              <Plus className="h-4 w-4" />
              Asignar turno
            </button>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Fecha / Horario</th>
                    <th className="px-4 py-3 font-semibold">Paciente</th>
                    <th className="px-4 py-3 font-semibold">Profesional</th>
                    <th className="px-4 py-3 font-semibold">Tipo</th>
                    <th className="px-4 py-3 font-semibold">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredShifts.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-semibold text-slate-800">
                        {formatShortDate(s.start_time)} · {formatTime(s.start_time)}–{formatTime(s.end_time)}
                      </td>
                      <td className="px-4 py-3 text-slate-700">{s.patient_name}</td>
                      <td className="px-4 py-3 text-slate-700">{s.professional_name}</td>
                      <td className="px-4 py-3 text-slate-600">
                        {SHIFT_TYPE_LABELS[s.shift_type] || s.shift_type}
                      </td>
                      <td className="px-4 py-3">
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
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'billing' && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
              <p className="text-xs font-semibold text-emerald-800">Total cobrado</p>
              <p className="mt-1 text-2xl font-extrabold text-emerald-900">{formatCurrency(totalPaid)}</p>
            </div>
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
              <p className="text-xs font-semibold text-amber-800">Pendiente</p>
              <p className="mt-1 text-2xl font-extrabold text-amber-900">{formatCurrency(totalPending)}</p>
            </div>
            <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4">
              <p className="text-xs font-semibold text-rose-800">Vencido</p>
              <p className="mt-1 text-2xl font-extrabold text-rose-900">{formatCurrency(totalOverdue)}</p>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setIForm((f) => ({ ...f, patient_id: f.patient_id || String(patients[0]?.id || '') }));
                setShowNewInvoice(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700"
            >
              <Plus className="h-4 w-4" />
              Emitir factura
            </button>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Factura</th>
                    <th className="px-4 py-3 font-semibold">Paciente</th>
                    <th className="px-4 py-3 font-semibold">Período</th>
                    <th className="px-4 py-3 font-semibold">Importe</th>
                    <th className="px-4 py-3 font-semibold">Estado</th>
                    <th className="px-4 py-3 text-right font-semibold">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-bold text-slate-900">{inv.invoice_number}</td>
                      <td className="px-4 py-3 text-slate-700">{inv.patient_name}</td>
                      <td className="px-4 py-3 text-slate-600">{inv.billing_period}</td>
                      <td className="px-4 py-3 font-bold text-slate-900">{formatCurrency(inv.amount)}</td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          label={INVOICE_STATUS_LABELS[inv.status]}
                          tone={
                            inv.status === 'paid' ? 'emerald' : inv.status === 'overdue' ? 'rose' : 'amber'
                          }
                        />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setPreviewInvoice(inv)}
                            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-200"
                          >
                            <Eye className="h-3 w-3" />
                            Ver
                          </button>
                          {inv.status !== 'paid' && (
                            <button
                              type="button"
                              onClick={() => handleMarkPaid(inv)}
                              className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                            >
                              Cobrar
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'notifications' && (
        <div className="grid gap-5 lg:grid-cols-12">
          <form
            onSubmit={handleSendNotification}
            className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5"
          >
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
              <Send className="h-4 w-4 text-teal-600" />
              Enviar comunicado
            </h3>
            <div className="space-y-3">
              <select
                value={notifForm.recipient_role}
                onChange={(e) => setNotifForm({ ...notifForm, recipient_role: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold outline-none focus:border-teal-500"
              >
                <option value="caregiver">A todos los Cuidadores</option>
                <option value="family">A Familiares</option>
                <option value="doctor">A Médicos</option>
                <option value="kinesiologist">A Kinesiólogos</option>
              </select>
              <select
                value={notifForm.severity}
                onChange={(e) => setNotifForm({ ...notifForm, severity: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold outline-none focus:border-teal-500"
              >
                <option value="info">Informativa</option>
                <option value="warning">Atención</option>
                <option value="critical">Urgente / Crítica</option>
              </select>
              <input
                required
                value={notifForm.title}
                onChange={(e) => setNotifForm({ ...notifForm, title: e.target.value })}
                placeholder="Título del comunicado"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-teal-500"
              />
              <textarea
                rows={3}
                required
                value={notifForm.message}
                onChange={(e) => setNotifForm({ ...notifForm, message: e.target.value })}
                placeholder="Mensaje para el equipo o familiares..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-teal-500"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-teal-600 py-2.5 text-xs font-bold text-white hover:bg-teal-700 disabled:opacity-60"
              >
                Enviar notificación
              </button>
            </div>
          </form>

          <div className="space-y-2.5 lg:col-span-7">
            {notifications.map((n) => (
              <div key={n.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-slate-900">{n.title}</p>
                  <StatusBadge
                    label={n.severity === 'critical' ? 'Crítica' : n.severity === 'warning' ? 'Atención' : 'Info'}
                    tone={n.severity === 'critical' ? 'rose' : n.severity === 'warning' ? 'amber' : 'sky'}
                  />
                </div>
                <p className="mt-1 text-xs text-slate-600">{n.message}</p>
                <p className="mt-1.5 text-[10px] text-slate-400">
                  Destino: {n.recipient_role ? ROLE_LABELS[n.recipient_role] : 'Usuario específico'} ·{' '}
                  {formatDateTime(n.created_at)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'audit' && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Fecha / Hora</th>
                  <th className="px-4 py-3 font-semibold">Usuario</th>
                  <th className="px-4 py-3 font-semibold">Acción</th>
                  <th className="px-4 py-3 font-semibold">Detalle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 whitespace-nowrap text-slate-500">
                      {formatDateTime(log.created_at)}
                    </td>
                    <td className="px-4 py-2.5">
                      <p className="font-bold text-slate-900">{log.user_name}</p>
                      <p className="text-[10px] uppercase text-slate-400">{log.user_role}</p>
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge label={log.action} tone="slate" />
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Nuevo Paciente */}
      {showNewPatient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleCreatePatient}
            className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold">Alta de paciente</h3>
              <button type="button" onClick={() => setShowNewPatient(false)}>
                <X className="h-4 w-4 text-slate-500" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <input
                required
                placeholder="Nombre completo"
                value={pForm.full_name}
                onChange={(e) => setPForm({ ...pForm, full_name: e.target.value })}
                className="col-span-2 rounded-xl border border-slate-200 px-3 py-2"
              />
              <input
                required
                placeholder="DNI"
                value={pForm.dni}
                onChange={(e) => setPForm({ ...pForm, dni: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2"
              />
              <input
                required
                type="date"
                value={pForm.birth_date}
                onChange={(e) => setPForm({ ...pForm, birth_date: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2"
              />
              <input
                required
                placeholder="Dirección"
                value={pForm.address}
                onChange={(e) => setPForm({ ...pForm, address: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2"
              />
              <input
                required
                placeholder="Barrio"
                value={pForm.neighborhood}
                onChange={(e) => setPForm({ ...pForm, neighborhood: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2"
              />
              <input
                required
                placeholder="Obra social"
                value={pForm.health_insurance}
                onChange={(e) => setPForm({ ...pForm, health_insurance: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2"
              />
              <input
                required
                placeholder="Plan"
                value={pForm.plan_name}
                onChange={(e) => setPForm({ ...pForm, plan_name: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2"
              />
              <input
                placeholder="Diagnósticos"
                value={pForm.diagnoses}
                onChange={(e) => setPForm({ ...pForm, diagnoses: e.target.value })}
                className="col-span-2 rounded-xl border border-slate-200 px-3 py-2"
              />
              <input
                required
                placeholder="Contacto de emergencia"
                value={pForm.emergency_contact_name}
                onChange={(e) => setPForm({ ...pForm, emergency_contact_name: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2"
              />
              <input
                required
                placeholder="Teléfono emergencia"
                value={pForm.emergency_contact_phone}
                onChange={(e) => setPForm({ ...pForm, emergency_contact_phone: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewPatient(false)}
                className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white"
              >
                Guardar paciente
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Nuevo Usuario */}
      {showNewUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={handleCreateUser} className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold">Alta de usuario / profesional</h3>
              <button type="button" onClick={() => setShowNewUser(false)}>
                <X className="h-4 w-4 text-slate-500" />
              </button>
            </div>
            <div className="space-y-2.5 text-xs">
              <input
                required
                placeholder="Nombre completo"
                value={uForm.full_name}
                onChange={(e) => setUForm({ ...uForm, full_name: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
              <input
                required
                type="email"
                placeholder="Email"
                value={uForm.email}
                onChange={(e) => setUForm({ ...uForm, email: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
              <select
                value={uForm.role}
                onChange={(e) => setUForm({ ...uForm, role: e.target.value as UserRole })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 font-semibold"
              >
                <option value="caregiver">Cuidador</option>
                <option value="doctor">Médico</option>
                <option value="kinesiologist">Kinesiólogo</option>
                <option value="family">Familiar</option>
                <option value="admin">Administrador</option>
              </select>
              <input
                placeholder="Teléfono"
                value={uForm.phone}
                onChange={(e) => setUForm({ ...uForm, phone: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
              <input
                placeholder="Matrícula (si aplica)"
                value={uForm.license_number}
                onChange={(e) => setUForm({ ...uForm, license_number: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
              <input
                placeholder="Especialidad"
                value={uForm.specialty}
                onChange={(e) => setUForm({ ...uForm, specialty: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewUser(false)}
                className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-semibold"
              >
                Cancelar
              </button>
              <button type="submit" disabled={busy} className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white">
                Crear usuario
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Nuevo Turno */}
      {showNewShift && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={handleCreateShift} className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold">Asignar nuevo turno</h3>
              <button type="button" onClick={() => setShowNewShift(false)}>
                <X className="h-4 w-4 text-slate-500" />
              </button>
            </div>
            <div className="space-y-2.5 text-xs">
              <select
                required
                value={sForm.patient_id}
                onChange={(e) => setSForm({ ...sForm, patient_id: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              >
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.full_name}
                  </option>
                ))}
              </select>
              <select
                required
                value={sForm.shift_type}
                onChange={(e) => setSForm({ ...sForm, shift_type: e.target.value as any })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              >
                <option value="caregiver">Guardia de cuidado</option>
                <option value="medical_visit">Visita médica</option>
                <option value="kinesiology">Sesión kinesiología</option>
              </select>
              <select
                required
                value={sForm.professional_id}
                onChange={(e) => setSForm({ ...sForm, professional_id: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              >
                {users
                  .filter((u) => ['caregiver', 'doctor', 'kinesiologist'].includes(u.role))
                  .map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.full_name} ({ROLE_LABELS[u.role]})
                    </option>
                  ))}
              </select>
              <input
                required
                type="datetime-local"
                value={sForm.start_time}
                onChange={(e) => setSForm({ ...sForm, start_time: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
              <input
                required
                type="datetime-local"
                value={sForm.end_time}
                onChange={(e) => setSForm({ ...sForm, end_time: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setShowNewShift(false)} className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-semibold">
                Cancelar
              </button>
              <button type="submit" disabled={busy} className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white">
                Asignar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Nueva Factura */}
      {showNewInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={handleCreateInvoice} className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold">Emitir factura</h3>
              <button type="button" onClick={() => setShowNewInvoice(false)}>
                <X className="h-4 w-4 text-slate-500" />
              </button>
            </div>
            <div className="space-y-2.5 text-xs">
              <select
                required
                value={iForm.patient_id}
                onChange={(e) => setIForm({ ...iForm, patient_id: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              >
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.full_name}
                  </option>
                ))}
              </select>
              <input
                required
                placeholder="Período (ej: Enero 2027)"
                value={iForm.billing_period}
                onChange={(e) => setIForm({ ...iForm, billing_period: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
              <input
                required
                type="date"
                value={iForm.due_date}
                onChange={(e) => setIForm({ ...iForm, due_date: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
              <input
                required
                type="number"
                placeholder="Importe ARS"
                value={iForm.amount}
                onChange={(e) => setIForm({ ...iForm, amount: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
              <input
                required
                placeholder="Concepto"
                value={iForm.description}
                onChange={(e) => setIForm({ ...iForm, description: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setShowNewInvoice(false)} className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-semibold">
                Cancelar
              </button>
              <button type="submit" disabled={busy} className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white">
                Emitir factura
              </button>
            </div>
          </form>
        </div>
      )}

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
                <p className="font-bold text-slate-900">{previewInvoice.patient_name}</p>
                <p className="text-slate-500">Período: {previewInvoice.billing_period}</p>
              </div>
              <div className="text-right">
                <p className="font-semibold">Vence: {formatDate(previewInvoice.due_date)}</p>
                <p className="text-slate-500">Estado: {INVOICE_STATUS_LABELS[previewInvoice.status]}</p>
              </div>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-extrabold text-slate-900">
              <span>Total</span>
              <span>{formatCurrency(previewInvoice.amount)}</span>
            </div>
          </div>
        )}
      </PrintableModal>
    </AdminShell>
  );
}
