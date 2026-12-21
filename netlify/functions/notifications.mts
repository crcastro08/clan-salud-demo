import type { Config } from '@netlify/functions';
import { readDb, mutateDb, nextId } from './_lib/store';
import { requireAuthInDb } from './_lib/auth';
import { appendAudit } from './_lib/audit';
import { json, errorJson, parseBody, handleError, toInt } from './_lib/http';

export default async (req: Request) => {
  try {
    if (req.method === 'GET') {
      const db = await readDb();
      const user = requireAuthInDb(req, db);
      const patientMap = new Map(db.patients.map((p) => [p.id, p.full_name]));
      const list =
        user.role === 'admin'
          ? db.notifications
          : db.notifications.filter(
              (n) =>
                n.recipient_user_id === user.id ||
                (n.recipient_user_id === null && n.recipient_role === user.role)
            );
      const notifications = [...list]
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .slice(0, user.role === 'admin' ? 50 : 30)
        .map((n) => ({ ...n, patient_name: n.patient_id ? patientMap.get(n.patient_id) ?? null : null }));
      return json({ notifications });
    }

    if (req.method === 'POST') {
      const b = await parseBody(req);
      if (!b.title || !b.message) return errorJson('Título y mensaje son obligatorios.', 400);
      const notification = await mutateDb((db) => {
        const user = requireAuthInDb(req, db, ['admin']);
        const row = {
          id: nextId(db, 'notifications'),
          recipient_user_id: b.recipient_user_id ? toInt(b.recipient_user_id) : null,
          recipient_role: b.recipient_role || null,
          patient_id: b.patient_id ? toInt(b.patient_id) : null,
          severity: (b.severity || 'info') as 'info' | 'warning' | 'critical',
          title: b.title,
          message: b.message,
          is_read: false,
          created_by: user.id,
          created_at: new Date().toISOString(),
        };
        db.notifications.unshift(row);
        appendAudit(db, user, 'SEND_NOTIFICATION', 'notifications', row.id, `Enviada a ${b.recipient_role || 'usuario'}`);
        return row;
      });
      return json({ notification }, 201);
    }

    if (req.method === 'PATCH') {
      const b = await parseBody(req);
      const id = toInt(b.id, 'Notificación');
      const notification = await mutateDb((db) => {
        requireAuthInDb(req, db);
        const row = db.notifications.find((n) => n.id === id);
        if (!row) return null;
        row.is_read = b.is_read !== false;
        return row;
      });
      return json({ notification });
    }

    return errorJson('Método no permitido', 405);
  } catch (err) {
    return handleError(err);
  }
};

export const config: Config = {
  path: '/api/notifications',
};
