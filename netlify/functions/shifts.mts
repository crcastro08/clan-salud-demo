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
      const patientMap = new Map(db.patients.map((p) => [p.id, p]));
      const userMap = new Map(db.users.map((u) => [u.id, u]));

      let list = db.shifts;
      if (user.role === 'family') {
        const assigned = new Set(
          db.patient_assignments.filter((a) => a.user_id === user.id).map((a) => a.patient_id)
        );
        list = list.filter((s) => assigned.has(s.patient_id));
      } else if (user.role !== 'admin') {
        list = list.filter((s) => s.professional_id === user.id);
      }

      const shifts = [...list]
        .sort((a, b) => b.start_time.localeCompare(a.start_time))
        .slice(0, user.role === 'admin' ? 80 : 50)
        .map((s) => {
          const p = patientMap.get(s.patient_id);
          const u = userMap.get(s.professional_id);
          return {
            ...s,
            patient_name: p?.full_name || '',
            patient_address: p?.address || '',
            patient_neighborhood: p?.neighborhood || '',
            professional_name: u?.full_name || '',
            professional_role: u?.role,
          };
        });
      return json({ shifts });
    }

    if (req.method === 'POST') {
      const b = await parseBody(req);
      const shift = await mutateDb((db) => {
        const user = requireAuthInDb(req, db, ['admin']);
        const row = {
          id: nextId(db, 'shifts'),
          patient_id: toInt(b.patient_id, 'Paciente'),
          professional_id: toInt(b.professional_id, 'Profesional'),
          shift_type: (b.shift_type || 'caregiver') as 'caregiver' | 'medical_visit' | 'kinesiology',
          start_time: b.start_time,
          end_time: b.end_time,
          status: 'scheduled' as const,
          notes: b.notes || null,
          created_at: new Date().toISOString(),
        };
        db.shifts.push(row);
        appendAudit(db, user, 'CREATE_SHIFT', 'shifts', row.id, `Turno ${row.shift_type} asignado a paciente #${row.patient_id}`);
        return row;
      });
      return json({ shift }, 201);
    }

    if (req.method === 'PATCH') {
      const b = await parseBody(req);
      const shiftId = toInt(b.id, 'Turno');
      const allowedStatus = ['scheduled', 'in_progress', 'completed', 'cancelled'];
      if (!allowedStatus.includes(b.status)) return errorJson('Estado de turno inválido', 400);

      const shift = await mutateDb((db) => {
        const user = requireAuthInDb(req, db);
        if (user.role === 'family') {
          throw new Error('FORBIDDEN_FAMILY');
        }
        const row = db.shifts.find((s) => s.id === shiftId);
        if (!row) return null;
        row.status = b.status;
        appendAudit(db, user, 'UPDATE_SHIFT', 'shifts', shiftId, `Cambio de estado a ${b.status}`);
        return row;
      }).catch((e) => {
        if (e?.message === 'FORBIDDEN_FAMILY') return 'FORBIDDEN' as const;
        throw e;
      });
      if (shift === 'FORBIDDEN') return errorJson('Sin permisos para modificar turnos.', 403);
      if (!shift) return errorJson('Turno no encontrado', 404);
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
