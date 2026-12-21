import type { Config } from '@netlify/functions';
import { readDb } from './_lib/store';
import { requireAuthInDb } from './_lib/auth';
import { json, handleError } from './_lib/http';

export default async (req: Request) => {
  try {
    const db = await readDb();
    const user = requireAuthInDb(req, db);

    if (user.role === 'admin') {
      const stats = {
        patients: db.patients.filter((p) => p.status === 'active').length,
        caregivers: db.users.filter((u) => u.role === 'caregiver' && u.active).length,
        doctors: db.users.filter((u) => u.role === 'doctor' && u.active).length,
        kinesiologists: db.users.filter((u) => u.role === 'kinesiologist' && u.active).length,
        open_alerts: db.notifications.filter(
          (n) => !n.is_read && (n.severity === 'warning' || n.severity === 'critical')
        ).length,
        active_shifts: db.shifts.filter((s) => s.status === 'scheduled' || s.status === 'in_progress').length,
      };

      const patientMap = new Map(db.patients.map((p) => [p.id, p.full_name]));
      const alerts = [...db.notifications]
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .slice(0, 8)
        .map((n) => ({ ...n, patient_name: n.patient_id ? patientMap.get(n.patient_id) ?? null : null }));

      const periodMap = new Map<string, { period: string; paid: number; pending: number; overdue: number; minDate: string }>();
      for (const inv of db.invoices) {
        const entry = periodMap.get(inv.billing_period) || {
          period: inv.billing_period,
          paid: 0,
          pending: 0,
          overdue: 0,
          minDate: inv.issue_date,
        };
        if (inv.issue_date < entry.minDate) entry.minDate = inv.issue_date;
        if (inv.status === 'paid') entry.paid += Number(inv.amount);
        else if (inv.status === 'pending') entry.pending += Number(inv.amount);
        else if (inv.status === 'overdue') entry.overdue += Number(inv.amount);
        periodMap.set(inv.billing_period, entry);
      }
      const billing_chart = [...periodMap.values()]
        .sort((a, b) => a.minDate.localeCompare(b.minDate))
        .map(({ period, paid, pending, overdue }) => ({ period, paid, pending, overdue }));

      return json({ role: user.role, stats, recent_alerts: alerts, billing_chart });
    }

    const assignedIds = new Set(
      db.patient_assignments.filter((a) => a.user_id === user.id).map((a) => a.patient_id)
    );
    const counts = {
      patients: assignedIds.size,
      active_shifts: db.shifts.filter(
        (s) => s.professional_id === user.id && (s.status === 'scheduled' || s.status === 'in_progress')
      ).length,
      unread_notifications: db.notifications.filter(
        (n) =>
          !n.is_read &&
          (n.recipient_user_id === user.id || (n.recipient_user_id === null && n.recipient_role === user.role))
      ).length,
    };

    return json({ role: user.role, stats: counts });
  } catch (err) {
    return handleError(err);
  }
};

export const config: Config = {
  path: '/api/dashboard',
};
