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
      const noteType = url.searchParams.get('note_type');
      if (!pidParam) return errorJson('Indicá patient_id', 400);
      const pid = toInt(pidParam, 'Paciente');
      await assertPatientAccess(user, pid);

      const params: any[] = [pid];
      let where = 'WHERE n.patient_id = $1';
      if (noteType) {
        params.push(noteType);
        where += ` AND n.note_type = $${params.length}`;
      }

      const { rows } = await query(
        `SELECT n.*, u.full_name AS author_name, u.role AS author_role
         FROM clinical_notes n
         LEFT JOIN users u ON u.id = n.author_id
         ${where}
         ORDER BY n.created_at DESC
         LIMIT 40`,
        params
      );
      return json({ notes: rows });
    }

    if (req.method === 'POST') {
      if (user.role === 'family') {
        return errorJson('Los familiares no pueden crear evoluciones clínicas.', 403);
      }
      const b = await parseBody(req);
      const patientId = toInt(b.patient_id, 'Paciente');
      await assertPatientAccess(user, patientId);

      const allowedTypes: Record<string, string[]> = {
        caregiver: ['caregiver_daily'],
        doctor: ['medical', 'caregiver_daily'],
        kinesiologist: ['kinesiology'],
        admin: ['caregiver_daily', 'medical', 'kinesiology'],
      };
      const noteType = b.note_type || 'caregiver_daily';
      if (!allowedTypes[user.role]?.includes(noteType)) {
        return errorJson('No tenés permisos para registrar ese tipo de evolución.', 403);
      }
      if (!b.summary || !String(b.summary).trim()) {
        return errorJson('El resumen de la evolución es obligatorio.', 400);
      }

      const { rows: [note] } = await query(
        `INSERT INTO clinical_notes (patient_id, author_id, note_type, title, summary, details)
         VALUES ($1,$2,$3,$4,$5,$6::jsonb)
         RETURNING *`,
        [
          patientId,
          user.id,
          noteType,
          b.title || 'Evolución clínica',
          String(b.summary).trim(),
          JSON.stringify(b.details || {}),
        ]
      );
      await logAudit(user, 'CREATE_NOTE', 'clinical_notes', note.id, `${noteType} en paciente #${patientId}`);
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
