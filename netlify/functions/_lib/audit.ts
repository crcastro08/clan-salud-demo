import { nextId, type ClanSaludDB } from './store';
import type { AuthUser } from './auth';

export function appendAudit(
  db: ClanSaludDB,
  user: AuthUser | null,
  action: string,
  entityType: string,
  entityId?: string | number | null,
  details?: string | null
): void {
  db.audit_logs.unshift({
    id: nextId(db, 'audit_logs'),
    user_id: user?.id ?? null,
    user_name: user?.full_name ?? 'Sistema',
    user_role: user?.role ?? 'system',
    action,
    entity_type: entityType,
    entity_id: entityId != null ? String(entityId) : null,
    details: details ?? null,
    created_at: new Date().toISOString(),
  });
  if (db.audit_logs.length > 200) db.audit_logs.length = 200;
}

export function appendPatientTeamAlert(
  db: ClanSaludDB,
  patientId: number,
  patientName: string,
  severity: 'warning' | 'critical',
  title: string,
  message: string,
  createdBy: number
): void {
  const now = new Date().toISOString();
  db.notifications.unshift({
    id: nextId(db, 'notifications'),
    recipient_user_id: null,
    recipient_role: 'admin',
    patient_id: patientId,
    severity,
    title,
    message,
    is_read: false,
    created_by: createdBy,
    created_at: now,
  });

  const doctorIds = db.patient_assignments
    .filter((a) => a.patient_id === patientId && a.assignment_role === 'doctor')
    .map((a) => a.user_id);

  for (const docId of doctorIds) {
    db.notifications.unshift({
      id: nextId(db, 'notifications'),
      recipient_user_id: docId,
      recipient_role: 'doctor',
      patient_id: patientId,
      severity,
      title,
      message: `${patientName}: ${message}`,
      is_read: false,
      created_by: createdBy,
      created_at: now,
    });
  }
}
