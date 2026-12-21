import type { Config } from '@netlify/functions';
import { query } from './_lib/db';
import { requireAuth, assertPatientAccess } from './_lib/auth';
import { logAudit } from './_lib/audit';
import { json, errorJson, parseBody, handleError, toInt } from './_lib/http';

export default async (req: Request) => {
  try {
    const user = await requireAuth(req);

    if (req.method === 'GET') {
      if (user.role === 'admin') {
        const { rows } = await query(`
          SELECT a.*, p.full_name AS patient_name, u.full_name AS caregiver_name
          FROM attendance_logs a
          INNER JOIN patients p ON p.id = a.patient_id
          INNER JOIN users u ON u.id = a.caregiver_id
          ORDER BY a.check_in_at DESC
          LIMIT 50
        `);
        return json({ logs: rows });
      }
      const { rows } = await query(
        `SELECT a.*, p.full_name AS patient_name
         FROM attendance_logs a
         INNER JOIN patients p ON p.id = a.patient_id
         WHERE a.caregiver_id = $1
         ORDER BY a.check_in_at DESC
         LIMIT 30`,
        [user.id]
      );
      return json({ logs: rows });
    }

    if (req.method === 'POST') {
      if (user.role !== 'caregiver' && user.role !== 'admin') {
        return errorJson('Solo los cuidadores pueden registrar asistencia.', 403);
      }
      const b = await parseBody(req);
      const patientId = toInt(b.patient_id, 'Paciente');
      const shiftId = b.shift_id ? toInt(b.shift_id, 'Turno') : null;
      await assertPatientAccess(user, patientId);

      if (b.action === 'check_in') {
        const { rows: [log] } = await query(
          `INSERT INTO attendance_logs (shift_id, caregiver_id, patient_id, check_in_lat, check_in_lng, check_in_address, status, notes)
           VALUES ($1,$2,$3,$4,$5,$6,'checked_in',$7)
           RETURNING *`,
          [
            shiftId,
            user.id,
            patientId,
            b.lat ?? -34.5889,
            b.lng ?? -58.4105,
            b.address || 'Domicilio verificado (GPS simulado)',
            b.notes || null,
          ]
        );
        if (shiftId) {
          await query(`UPDATE shifts SET status = 'in_progress' WHERE id = $1`, [shiftId]);
        }
        await logAudit(user, 'CHECK_IN', 'attendance_logs', log.id, `Check-in en domicilio paciente #${patientId}`);
        return json({ log }, 201);
      }

      if (b.action === 'check_out') {
        const { rows: [log] } = await query(
          `UPDATE attendance_logs
           SET check_out_at = NOW(), status = 'checked_out'
           WHERE id = (
             SELECT id FROM attendance_logs
             WHERE caregiver_id = $1 AND patient_id = $2 AND status = 'checked_in'
             ORDER BY check_in_at DESC LIMIT 1
           )
           RETURNING *`,
          [user.id, patientId]
        );
        if (shiftId) {
          await query(`UPDATE shifts SET status = 'completed' WHERE id = $1`, [shiftId]);
        }
        await logAudit(user, 'CHECK_OUT', 'attendance_logs', log?.id ?? shiftId, `Check-out paciente #${patientId}`);
        return json({ log: log || null });
      }

      return errorJson('Acción inválida (use check_in o check_out)', 400);
    }

    return errorJson('Método no permitido', 405);
  } catch (err) {
    return handleError(err);
  }
};

export const config: Config = {
  path: '/api/attendance',
};
