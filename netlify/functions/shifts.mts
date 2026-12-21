import type { Config } from '@netlify/functions';
import { query } from './_lib/db';
import { requireAuth } from './_lib/auth';
import { logAudit } from './_lib/audit';
import { json, errorJson, parseBody, handleError, toInt } from './_lib/http';

export default async (req: Request) => {
  try {
    const user = await requireAuth(req);

    if (req.method === 'GET') {
      if (user.role === 'admin') {
        const { rows } = await query(`
          SELECT s.*,
                 p.full_name AS patient_name,
                 p.address AS patient_address,
                 p.neighborhood AS patient_neighborhood,
                 u.full_name AS professional_name,
                 u.role AS professional_role
          FROM shifts s
          INNER JOIN patients p ON p.id = s.patient_id
          INNER JOIN users u ON u.id = s.professional_id
          ORDER BY s.start_time DESC
          LIMIT 80
        `);
        return json({ shifts: rows });
      }

      if (user.role === 'family') {
        const { rows } = await query(
          `SELECT s.*,
                  p.full_name AS patient_name,
                  p.address AS patient_address,
                  u.full_name AS professional_name,
                  u.role AS professional_role
           FROM shifts s
           INNER JOIN patients p ON p.id = s.patient_id
           INNER JOIN patient_assignments pa ON pa.patient_id = p.id
           INNER JOIN users u ON u.id = s.professional_id
           WHERE pa.user_id = $1
           ORDER BY s.start_time DESC
           LIMIT 50`,
          [user.id]
        );
        return json({ shifts: rows });
      }

      const { rows } = await query(
        `SELECT s.*,
                p.full_name AS patient_name,
                p.address AS patient_address,
                p.neighborhood AS patient_neighborhood,
                u.full_name AS professional_name,
                u.role AS professional_role
         FROM shifts s
         INNER JOIN patients p ON p.id = s.patient_id
         INNER JOIN users u ON u.id = s.professional_id
         WHERE s.professional_id = $1
         ORDER BY s.start_time DESC
         LIMIT 50`,
        [user.id]
      );
      return json({ shifts: rows });
    }

    if (req.method === 'POST') {
      if (user.role !== 'admin') {
        return errorJson('Solo el administrador puede asignar turnos.', 403);
      }
      const b = await parseBody(req);
      const { rows: [shift] } = await query(
        `INSERT INTO shifts (patient_id, professional_id, shift_type, start_time, end_time, status, notes)
         VALUES ($1,$2,$3,$4,$5,'scheduled',$6)
         RETURNING *`,
        [
          toInt(b.patient_id, 'Paciente'),
          toInt(b.professional_id, 'Profesional'),
          b.shift_type || 'caregiver',
          b.start_time,
          b.end_time,
          b.notes || null,
        ]
      );
      await logAudit(user, 'CREATE_SHIFT', 'shifts', shift.id, `Turno ${shift.shift_type} asignado a paciente #${shift.patient_id}`);
      return json({ shift }, 201);
    }

    if (req.method === 'PATCH') {
      const b = await parseBody(req);
      const shiftId = toInt(b.id, 'Turno');
      const allowedStatus = ['scheduled', 'in_progress', 'completed', 'cancelled'];
      if (!allowedStatus.includes(b.status)) {
        return errorJson('Estado de turno inválido', 400);
      }
      if (user.role === 'family') {
        return errorJson('Sin permisos para modificar turnos.', 403);
      }
      const { rows: [shift] } = await query(
        `UPDATE shifts SET status = $1 WHERE id = $2 RETURNING *`,
        [b.status, shiftId]
      );
      if (!shift) return errorJson('Turno no encontrado', 404);
      await logAudit(user, 'UPDATE_SHIFT', 'shifts', shiftId, `Cambio de estado a ${b.status}`);
      return json({ shift });
    }

    return errorJson('Método no permitido', 405);
  } catch (err) {
    return handleError(err);
  }
};

export const config: Config = {
  path: '/api/shifts',
};
