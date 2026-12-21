import type { Config } from '@netlify/functions';
import { query } from './_lib/db';
import { requireAuth, assertPatientAccess } from './_lib/auth';
import { logAudit } from './_lib/audit';
import { json, errorJson, parseBody, handleError, toInt } from './_lib/http';

export default async (req: Request) => {
  try {
    const user = await requireAuth(req);
    const url = new URL(req.url);

    if (req.method === 'GET') {
      const pidParam = url.searchParams.get('patient_id');
      if (!pidParam) return errorJson('Indicá patient_id', 400);
      const pid = toInt(pidParam, 'Paciente');
      await assertPatientAccess(user, pid);

      const { rows } = await query(
        `SELECT o.*, u.full_name AS doctor_name, u.license_number AS doctor_license
         FROM medical_orders o
         LEFT JOIN users u ON u.id = o.doctor_id
         WHERE o.patient_id = $1
         ORDER BY o.created_at DESC`,
        [pid]
      );
      return json({ orders: rows });
    }

    if (req.method === 'POST') {
      if (user.role !== 'doctor' && user.role !== 'admin') {
        return errorJson('Solo el médico o administrador puede emitir indicaciones médicas.', 403);
      }
      const b = await parseBody(req);
      const patientId = toInt(b.patient_id, 'Paciente');
      await assertPatientAccess(user, patientId);

      if (!b.title || !b.instructions) {
        return errorJson('Título e instrucciones son obligatorios.', 400);
      }

      const { rows: [order] } = await query(
        `INSERT INTO medical_orders (patient_id, doctor_id, category, title, dosage, schedule, instructions, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,'active')
         RETURNING *`,
        [
          patientId,
          user.id,
          b.category || 'medication',
          b.title,
          b.dosage || null,
          b.schedule || null,
          b.instructions,
        ]
      );
      await logAudit(user, 'CREATE_ORDER', 'medical_orders', order.id, `Indicación: ${order.title} (pac #${patientId})`);
      return json({ order }, 201);
    }

    if (req.method === 'PATCH') {
      if (user.role !== 'doctor' && user.role !== 'admin') {
        return errorJson('Solo el médico o administrador puede modificar indicaciones.', 403);
      }
      const b = await parseBody(req);
      const orderId = toInt(b.id, 'Indicación');
      const { rows: [order] } = await query(
        `UPDATE medical_orders SET status = $1 WHERE id = $2 RETURNING *`,
        [b.status || 'active', orderId]
      );
      if (!order) return errorJson('Indicación no encontrada', 404);
      await logAudit(user, 'UPDATE_ORDER', 'medical_orders', orderId, `Estado: ${order.status}`);
      return json({ order });
    }

    return errorJson('Método no permitido', 405);
  } catch (err) {
    return handleError(err);
  }
};

export const config: Config = {
  path: '/api/orders',
};
