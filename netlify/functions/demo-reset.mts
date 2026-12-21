import type { Config } from '@netlify/functions';
import { readDb, resetDb } from './_lib/store';
import { requireAuthInDb } from './_lib/auth';
import { json, errorJson, handleError } from './_lib/http';

export default async (req: Request) => {
  try {
    if (req.method !== 'POST') return errorJson('Método no permitido', 405);
    const db = await readDb();
    requireAuthInDb(req, db, ['admin']);
    await resetDb();
    return json({ ok: true, message: 'Datos demo restablecidos (40 pacientes y 90 cuidadores).' });
  } catch (err) {
    return handleError(err);
  }
};

export const config: Config = {
  path: '/api/demo/reset',
};
