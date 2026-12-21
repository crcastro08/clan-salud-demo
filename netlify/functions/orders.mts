import type { Config } from '@netlify/functions';
import { readDb, mutateDb, nextId } from './_lib/store';
import { requireAuthInDb, assertPatientAccessInDb } from './_lib/auth';
import { appendAudit } from './_lib/audit';
import { json, errorJson, parseBody, handleError, toInt } from './_lib/http';

export default async (req: Request) => {
  try {
    const url = new URL(req.url);

    if (req.method === 'GET') {
      const db = await readDb();
      const user = requireAuthInDb(req, db);
      const pidParam = url.searchParams.get('patient_id');
      if (!pidParam) return errorJson('Indicá patient_id', 400);
      const pid = toInt(pidParam, 'Paciente');
      assertPatientAccessInDb(db, user, pid);

      const userMap = new Map(db.users.map((u) => [u.id, u]));
      const orders = db.medical_orders
        .filter((o) => o.patient_id === pid)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map((o) => {
          const u = userMap.get(o.doctor_id);
          return { ...o, doctor_name: u?.full_name || '', doctor_license: u?.license_number ?? null };
        });
      return json({ orders });
    }

    if (req.method === 'POST') {
      const b = await parseBody(req);
      const patientId = toInt(b.patient_id, 'Paciente');
      if (!b.title || !b.instructions) return errorJson('Título e instrucciones son obligatorios.', 400);

      const order = await mutateDb((db) => {
        const user = requireAuthInDb(req, db, ['doctor', 'admin']);
        assertPatientAccessInDb(db, user, patientId);
        const row = {
          id: nextId(db, 'medical_orders'),
          patient_id: patientId,
          doctor_id: user.id,
          category: (b.category || 'medication') as 'medication' | 'care' | 'diet' | 'therapy',
          title: b.title,
          dosage: b.dosage || null,
          schedule: b.schedule || null,
          instructions: b.instructions,
          status: 'active' as const,
          created_at: new Date().toISOString(),
        };
        db.medical_orders.unshift(row);
        appendAudit(db, user, 'CREATE_ORDER', 'medical_orders', row.id, `Indicación: ${row.title} (pac #${patientId})`);
        return row;
      });
      return json({ order }, 201);
    }

    if (req.method === 'PATCH') {
      const b = await parseBody(req);
      const orderId = toInt(b.id, 'Indicación');
      const order = await mutateDb((db) => {
        const user = requireAuthInDb(req, db, ['doctor', 'admin']);
        const row = db.medical_orders.find((o) => o.id === orderId);
        if (!row) return null;
        row.status = b.status || 'active';
        appendAudit(db, user, 'UPDATE_ORDER', 'medical_orders', orderId, `Estado: ${row.status}`);
        return row;
      });
      if (!order) return errorJson('Indicación no encontrada', 404);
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
