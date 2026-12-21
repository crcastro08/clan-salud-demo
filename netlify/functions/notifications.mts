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
          SELECT n.*, p.full_name AS patient_name
          FROM notifications n
          LEFT JOIN patients p ON p.id = n.patient_id
          ORDER BY n.created_at DESC
          LIMIT 50
        `);
        return json({ notifications: rows });
      }
      const { rows } = await query(
        `SELECT n.*, p.full_name AS patient_name
         FROM notifications n
         LEFT JOIN patients p ON p.id = n.patient_id
         WHERE n.recipient_user_id = $1
            OR (n.recipient_user_id IS NULL AND n.recipient_role = $2)
         ORDER BY n.created_at DESC
         LIMIT 30`,
        [user.id, user.role]
      );
      return json({ notifications: rows });
    }

    if (req.method === 'POST') {
      if (user.role !== 'admin') {
        return errorJson('Solo el administrador puede enviar comunicados.', 403);
      }
      const b = await parseBody(req);
      if (!b.title || !b.message) {
        return errorJson('Título y mensaje son obligatorios.', 400);
      }
      const { rows: [notification] } = await query(
        `INSERT INTO notifications (recipient_user_id, recipient_role, patient_id, severity, title, message, created_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7)
         RETURNING *`,
        [
          b.recipient_user_id ? toInt(b.recipient_user_id) : null,
          b.recipient_role || null,
          b.patient_id ? toInt(b.patient_id) : null,
          b.severity || 'info',
          b.title,
          b.message,
          user.id,
        ]
      );
      await logAudit(user, 'SEND_NOTIFICATION', 'notifications', notification.id, `Enviada a ${b.recipient_role || 'usuario'}`);
      return json({ notification }, 201);
    }

    if (req.method === 'PATCH') {
      const b = await parseBody(req);
      const id = toInt(b.id, 'Notificación');
      const { rows: [notification] } = await query(
        `UPDATE notifications SET is_read = $1 WHERE id = $2 RETURNING *`,
        [b.is_read !== false, id]
      );
      return json({ notification: notification || null });
    }

    return errorJson('Método no permitido', 405);
  } catch (err) {
    return handleError(err);
  }
};

export const config: Config = {
  path: '/api/notifications',
};
