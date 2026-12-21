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

      const userMap = new Map(db.users.map((u) => [u.id, u.full_name]));
      const documents = db.medical_documents
        .filter((d) => d.patient_id === pid)
        .sort((a, b) => b.issued_date.localeCompare(a.issued_date))
        .map((d) => ({ ...d, uploaded_by_name: userMap.get(d.uploaded_by) || '' }));
      return json({ documents });
    }

    if (req.method === 'POST') {
      const b = await parseBody(req);
      const patientId = toInt(b.patient_id, 'Paciente');
      const doc = await mutateDb((db) => {
        const user = requireAuthInDb(req, db, ['doctor', 'admin']);
        const row = {
          id: nextId(db, 'medical_documents'),
          patient_id: patientId,
          uploaded_by: user.id,
          doc_type: (b.doc_type || 'study') as 'study' | 'prescription' | 'certificate' | 'epicrisis',
          title: b.title,
          issued_date: b.issued_date || new Date().toISOString().slice(0, 10),
          summary: b.summary || '',
          content_body: b.content_body || '',
          created_at: new Date().toISOString(),
        };
        db.medical_documents.unshift(row);
        appendAudit(db, user, 'CREATE_DOCUMENT', 'medical_documents', row.id, row.title);
        return row;
      });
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
