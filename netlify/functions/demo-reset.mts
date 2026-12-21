import type { Config } from '@netlify/functions';
import fs from 'node:fs/promises';
import path from 'node:path';
import { query } from './_lib/db';
import { requireAuth } from './_lib/auth';
import { json, errorJson, handleError } from './_lib/http';

export default async (req: Request) => {
  try {
    if (req.method !== 'POST') return errorJson('Método no permitido', 405);
    await requireAuth(req, ['admin']);

    await query(`
      TRUNCATE TABLE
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
      RESTART IDENTITY CASCADE
    `);

    const seedPath = path.resolve(process.cwd(), 'netlify/database/migrations/002_seed.sql');
    const seedSql = await fs.readFile(seedPath, 'utf8');
    await query(seedSql);

    return json({ ok: true, message: 'Datos demo restablecidos (40 pacientes y 90 cuidadores).' });
  } catch (err) {
    return handleError(err);
  }
};

export const config: Config = {
  path: '/api/demo/reset',
};
