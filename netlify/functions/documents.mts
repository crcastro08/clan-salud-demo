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
        `SELECT d.*, u.full_name AS uploaded_by_name
         FROM medical_documents d
         LEFT JOIN users u ON u.id = d.uploaded_by
         WHERE d.patient_id = $1
         ORDER BY d.issued_date DESC`,
        [pid]
      );
      return json({ documents: rows });
    }

    if (req.method === 'POST') {
      if (!['doctor', 'admin'].includes(user.role)) {
        return errorJson('Solo médicos o administradores pueden cargar documentación médica.', 403);
      }
      const b = await parseBody(req);
      const patientId = toInt(b.patient_id, 'Paciente');
      const { rows: [doc] } = await query(
        `INSERT INTO medical_documents (patient_id, uploaded_by, doc_type, title, issued_date, summary, content_body)
         VALUES ($1,$2,$3,$4,$5,$6,$7)
         RETURNING *`,
        [
          patientId,
          user.id,
          b.doc_type || 'study',
          b.title,
          b.issued_date || new Date().toISOString().slice(0, 10),
          b.summary || '',
          b.content_body || '',
        ]
      );
      await logAudit(user, 'CREATE_DOCUMENT', 'medical_documents', doc.id, doc.title);
      return json({ document: doc }, 201);
    }

    return errorJson('Método no permitido', 405);
  } catch (err) {
    return handleError(err);
  }
};

export const config: Config = {
  path: '/api/documents',
};
