import type { Config } from '@netlify/functions';
import { query } from './_lib/db';
import { SEED_SQL } from './_lib/bootstrap';
import { requireAuth } from './_lib/auth';
import { json, errorJson, handleError } from './_lib/http';

export default async (req: Request) => {
  try {
    if (req.method !== 'POST') return errorJson('Método no permitido', 405);
    await requireAuth(req, ['admin']);

    await query(
      `TRUNCATE TABLE
        audit_logs,
        notifications,
        invoices,
        contracts,
        medical_documents,
        medical_orders,
        clinical_notes,
        vital_signs,
        attendance_logs,
        shifts,
        patient_assignments,
        patients,
        users
      RESTART IDENTITY CASCADE`,
      [],
      { skipBootstrap: true }
    );

    await query(SEED_SQL, [], { skipBootstrap: true });

    return json({ ok: true, message: 'Datos demo restablecidos (40 pacientes y 90 cuidadores).' });
  } catch (err) {
    return handleError(err);
  }
};

export const config: Config = {
  path: '/api/demo/reset',
};
