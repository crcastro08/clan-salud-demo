import type { Config } from '@netlify/functions';
import { query } from './_lib/db';
import { requireAuth } from './_lib/auth';
import { json, handleError } from './_lib/http';

export default async (req: Request) => {
  try {
    const user = await requireAuth(req);

    if (user.role === 'admin') {
      const { rows: [stats] } = await query(`
        SELECT
          (SELECT COUNT(*)::int FROM patients WHERE status = 'active') AS patients,
          (SELECT COUNT(*)::int FROM users WHERE role = 'caregiver' AND active = TRUE) AS caregivers,
          (SELECT COUNT(*)::int FROM users WHERE role = 'doctor' AND active = TRUE) AS doctors,
          (SELECT COUNT(*)::int FROM users WHERE role = 'kinesiologist' AND active = TRUE) AS kinesiologists,
          (SELECT COUNT(*)::int FROM notifications WHERE is_read = FALSE AND severity IN ('warning','critical')) AS open_alerts,
          (SELECT COUNT(*)::int FROM shifts WHERE status IN ('scheduled','in_progress')) AS active_shifts
      `);

      const { rows: alerts } = await query(`
        SELECT n.*, p.full_name AS patient_name
        FROM notifications n
        LEFT JOIN patients p ON p.id = n.patient_id
        ORDER BY n.created_at DESC
        LIMIT 8
      `);

      const { rows: billingRows } = await query(`
        SELECT
          billing_period AS period,
          COALESCE(SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END), 0)::float AS paid,
          COALESCE(SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END), 0)::float AS pending,
          COALESCE(SUM(CASE WHEN status = 'overdue' THEN amount ELSE 0 END), 0)::float AS overdue
        FROM invoices
        GROUP BY billing_period, MIN(issue_date)
        ORDER BY MIN(issue_date) ASC
      `).catch(async () =>
        query(`
          SELECT
            billing_period AS period,
            COALESCE(SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END), 0)::float AS paid,
            COALESCE(SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END), 0)::float AS pending,
            COALESCE(SUM(CASE WHEN status = 'overdue' THEN amount ELSE 0 END), 0)::float AS overdue
          FROM invoices
          GROUP BY billing_period
          ORDER BY MIN(issue_date) ASC
        `)
      );

      return json({
        role: user.role,
        stats,
        recent_alerts: alerts,
        billing_chart: billingRows,
      });
    }

    const { rows: [counts] } = await query(
      `
      SELECT
        (SELECT COUNT(DISTINCT patient_id)::int FROM patient_assignments WHERE user_id = $1) AS patients,
        (SELECT COUNT(*)::int FROM shifts WHERE professional_id = $1 AND status IN ('scheduled','in_progress')) AS active_shifts,
        (SELECT COUNT(*)::int FROM notifications WHERE is_read = FALSE AND (recipient_user_id = $1 OR (recipient_user_id IS NULL AND recipient_role = $2))) AS unread_notifications
      `,
      [user.id, user.role]
    );

    return json({ role: user.role, stats: counts });
  } catch (err) {
    return handleError(err);
  }
};

export const config: Config = {
  path: '/api/dashboard',
};
