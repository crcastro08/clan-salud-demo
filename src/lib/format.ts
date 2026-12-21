import type { UserRole } from '../types';

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Administrador',
  caregiver: 'Cuidador',
  family: 'Familiar',
  doctor: 'Médico',
  kinesiologist: 'Kinesiólogo',
};

export const ROLE_SHORT_LABELS: Record<UserRole, string> = {
  admin: 'Admin',
  caregiver: 'Cuidador',
  family: 'Familiar',
  doctor: 'Médico',
  kinesiologist: 'Kine',
};

export const ROLE_COLORS: Record<UserRole, string> = {
  admin: 'bg-slate-900 text-white',
  caregiver: 'bg-teal-600 text-white',
  family: 'bg-sky-600 text-white',
  doctor: 'bg-indigo-600 text-white',
  kinesiologist: 'bg-emerald-600 text-white',
};

export const ROLE_SOFT_COLORS: Record<UserRole, string> = {
  admin: 'bg-slate-100 text-slate-800 border-slate-200',
  caregiver: 'bg-teal-50 text-teal-800 border-teal-200',
  family: 'bg-sky-50 text-sky-800 border-sky-200',
  doctor: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  kinesiologist: 'bg-emerald-50 text-emerald-800 border-emerald-200',
};

export const SHIFT_TYPE_LABELS: Record<string, string> = {
  caregiver: 'Guardia de cuidado',
  medical_visit: 'Visita médica',
  kinesiology: 'Sesión kinesiología',
};

export const SHIFT_STATUS_LABELS: Record<string, string> = {
  scheduled: 'Programado',
  in_progress: 'En curso',
  completed: 'Completado',
  cancelled: 'Cancelado',
};

export const NOTE_TYPE_LABELS: Record<string, string> = {
  caregiver_daily: 'Evolución diaria',
  medical: 'Evolución médica',
  kinesiology: 'Evolución kinesiológica',
};

export const ORDER_CATEGORY_LABELS: Record<string, string> = {
  medication: 'Medicación',
  care: 'Cuidados',
  diet: 'Alimentación',
  therapy: 'Terapia',
};

export const DOC_TYPE_LABELS: Record<string, string> = {
  study: 'Estudio',
  prescription: 'Receta',
  certificate: 'Certificado',
  epicrisis: 'Epicrisis',
};

export const INVOICE_STATUS_LABELS: Record<string, string> = {
  paid: 'Pagada',
  pending: 'Pendiente',
  overdue: 'Vencida',
};

export function formatCurrency(value: number | string): string {
  const num = typeof value === 'string' ? Number(value) : value;
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(num) ? num : 0);
}

export function formatDate(dateStr?: string | null): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr.length === 10 ? `${dateStr}T12:00:00` : dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('es-AR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatShortDate(dateStr?: string | null): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr.length === 10 ? `${dateStr}T12:00:00` : dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' });
}

export function formatTime(dateStr?: string | null): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
}

export function formatDateTime(dateStr?: string | null): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleString('es-AR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function calcAge(birthDate?: string | null): number {
  if (!birthDate) return 0;
  const dob = new Date(birthDate.length === 10 ? `${birthDate}T12:00:00` : birthDate);
  const diff = Date.now() - dob.getTime();
  return Math.max(0, Math.floor(diff / (365.25 * 24 * 60 * 60 * 1000)));
}

export function getInitials(name?: string | null): string {
  if (!name) return 'CS';
  const cleaned = name.replace(/^(Dr\.|Dra\.|Lic\.)\s+/i, '').trim();
  const parts = cleaned.split(/\s+/);
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || 'CS';
}
