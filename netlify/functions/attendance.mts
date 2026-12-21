import type { Config } from '@netlify/functions';
import { readDb, mutateDb, nextId } from './_lib/store';
import { requireAuthInDb, assertPatientAccessInDb } from './_lib/auth';
import { appendAudit } from './_lib/audit';
import { json, errorJson, parseBody, handleError, toInt } from './_lib/http';

export default async (req: Request) => {
  try {
    if (req.method === 'GET') {
      const db = await readDb();
      const user = requireAuthInDb(req, db);
      const patientMap = new Map(db.patients.map((p) => [p.id, p.full_name]));
      const userMap = new Map(db.users.map((u) => [u.id, u.full_name]));
      const list = user.role === 'admin'
        ? db.attendance_logs
        : db.attendance_logs.filter((a) => a.caregiver_id === user.id);
      const logs = [...list]
        .sort((a, b) => b.check_in_at.localeCompare(a.check_in_at))
        .slice(0, 50)
        .map((a) => ({
          ...a,
          patient_name: patientMap.get(a.patient_id) || '',
          caregiver_name: userMap.get(a.caregiver_id) || '',
        }));
      return json({ logs });
    }

    if (req.method === 'POST') {
      const b = await parseBody(req);
      const patientId = toInt(b.patient_id, 'Paciente');
      const shiftId = b.shift_id ? toInt(b.shift_id, 'Turno') : null;

      if (b.action !== 'check_in' && b.action !== 'check_out') {
        return errorJson('Acción inválida (use check_in o check_out)', 400);
      }

      const log = await mutateDb((db) => {
        const user = requireAuthInDb(req, db, ['caregiver', 'admin']);
        assertPatientAccessInDb(db, user, patientId);

        if (b.action === 'check_in') {
          const row = {
            id: nextId(db, 'attendance_logs'),
            shift_id: shiftId,
            caregiver_id: user.id,
            patient_id: patientId,
            check_in_at: new Date().toISOString(),
            check_out_at: null,
            check_in_lat: b.lat ?? -34.5889,
            check_in_lng: b.lng ?? -58.4105,
            check_in_address: b.address || 'Domicilio verificado (GPS simulado)',
            status: 'checked_in' as const,
            notes: b.notes || null,
          };
          db.attendance_logs.unshift(row);
          if (shiftId) {
            const s = db.shifts.find((sh) => sh.id === shiftId);
            if (s) s.status = 'in_progress';
          }
          appendAudit(db, user, 'CHECK_IN', 'attendance_logs', row.id, `Check-in en domicilio paciente #${patientId}`);
          return row;
        }

        const existing = db.attendance_logs.find(
          (a) => a.caregiver_id === user.id && a.patient_id === patientId && a.status === 'checked_in'
        );
        if (existing) {
          existing.check_out_at = new Date().toISOString();
          existing.status = 'checked_out';
        }
        if (shiftId) {
          const s = db.shifts.find((sh) => sh.id === shiftId);
          if (s) s.status = 'completed';
        }
        appendAudit(db, user, 'CHECK_OUT', 'attendance_logs', existing?.id ?? shiftId, `Check-out paciente #${patientId}`);
        return existing || null;
      });

      return json({ log }, b.action === 'check_in' ? 201 : 200);
    }

    return errorJson('Método no permitido', 405);
  } catch (err) {
    return handleError(err);
  }
};

export const config: Config = {
  path: '/api/attendance',
};
