import { query } from './db';
import type { AuthUser } from './auth';

export async function logAudit(
  user: AuthUser | null,
  action: string,
  entityType: string,
  entityId?: string | number | null,
  details?: string | null
): Promise<void> {
  try {
    await query(
      `INSERT INTO audit_logs (user_id, user_name, user_role, action, entity_type, entity_id, details)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        user?.id ?? null,
        user?.full_name ?? 'Sistema',
        user?.role ?? 'system',
        action,
        entityType,
        entityId != null ? String(entityId) : null,
        details ?? null,
      ]
    );
  } catch (err) {
    console.warn('[AUDIT WARN]', err);
  }
}

export async function notifyPatientTeamAlert(
  patientId: number,
  patientName: string,
  severity: 'warning' | 'critical',
  title: string,
  message: string,
  createdBy: number
): Promise<void> {
  // Notificar a administradores
  await query(
    `INSERT INTO notifications (recipient_role, patient_id, severity, title, message, created_by)
     VALUES ('admin', $1, $2, $3, $4, $5)`,
    [patientId, severity, title, message, createdBy]
  );

  // Notificar al médico asignado
  const { rows: doctors } = await query<{ user_id: number }>(
    `SELECT user_id FROM patient_assignments WHERE patient_id = $1 AND assignment_role = 'doctor'`,
    [patientId]
  );
  for (const doc of doctors) {
    await query(
      `INSERT INTO notifications (recipient_user_id, recipient_role, patient_id, severity, title, message, created_by)
       VALUES ($1, 'doctor', $2, $3, $4, $5, $6)`,
      [doc.user_id, patientId, severity, title, `${patientName}: ${message}`, createdBy]
    );
  }
}
