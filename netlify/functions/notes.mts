import type { Config } from '@netlify/functions';
import { readDb, mutateDb, nextId } from './_lib/store';
import { requireAuthInDb, assertPatientAccessInDb } from './_lib/auth';
import { appendAudit } from './_lib/audit';
import { json, errorJson, parseBody, handleError, toInt, HttpError } from './_lib/http';

export default async (req: Request) => {
  try {
    const url = new URL(req.url);

    if (req.method === 'GET') {
      const db = await readDb();
      const user = requireAuthInDb(req, db);
      const pidParam = url.searchParams.get('patient_id');
      const noteType = url.searchParams.get('note_type');
      if (!pidParam) return errorJson('Indicá patient_id', 400);
      const pid = toInt(pidParam, 'Paciente');
      assertPatientAccessInDb(db, user, pid);

      const userMap = new Map(db.users.map((u) => [u.id, u]));
      const notes = db.clinical_notes
        .filter((n) => n.patient_id === pid && (!noteType || n.note_type === noteType))
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .slice(0, 40)
        .map((n) => {
          const u = userMap.get(n.author_id);
          return { ...n, author_name: u?.full_name || '', author_role: u?.role };
        });
      return json({ notes });
    }

    if (req.method === 'POST') {
      const b = await parseBody(req);
      const patientId = toInt(b.patient_id, 'Paciente');
      if (!b.summary || !String(b.summary).trim()) {
        return errorJson('El resumen de la evolución es obligatorio.', 400);
      }

      const note = await mutateDb((db) => {
        const user = requireAuthInDb(req, db);
        if (user.role === 'family') {
          throw new HttpError('Los familiares no pueden crear evoluciones clínicas.', 403);
        }
        assertPatientAccessInDb(db, user, patientId);

        const allowedTypes: Record<string, string[]> = {
          caregiver: ['caregiver_daily'],
          doctor: ['medical', 'caregiver_daily'],
          kinesiologist: ['kinesiology'],
          admin: ['caregiver_daily', 'medical', 'kinesiology'],
        };
        const noteType = (b.note_type || 'caregiver_daily') as 'caregiver_daily' | 'medical' | 'kinesiology';
        if (!allowedTypes[user.role]?.includes(noteType)) {
          throw new HttpError('No tenés permisos para registrar ese tipo de evolución.', 403);
        }

        const row = {
          id: nextId(db, 'clinical_notes'),
          patient_id: patientId,
          author_id: user.id,
          note_type: noteType,
          title: b.title || 'Evolución clínica',
          summary: String(b.summary).trim(),
          details: b.details || {},
          created_at: new Date().toISOString(),
        };
        db.clinical_notes.unshift(row);
        appendAudit(db, user, 'CREATE_NOTE', 'clinical_notes', row.id, `${noteType} en paciente #${patientId}`);
        return row;
      });
      return json({ note }, 201);
    }

    return errorJson('Método no permitido', 405);
  } catch (err) {
    return handleError(err);
  }
};

export const config: Config = {
  path: '/api/notes',
};
