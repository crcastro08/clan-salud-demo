import type { Config } from '@netlify/functions';
import { readDb } from './_lib/store';
import { json, handleError } from './_lib/http';

export default async () => {
  try {
    const db = await readDb();
    return json({
      ok: true,
      service: 'Clan Salud API',
      storage: 'netlify-blobs',
      database_connected: true,
      counts: {
        patients: db.patients.length,
        caregivers: db.users.filter((u) => u.role === 'caregiver').length,
        users: db.users.length,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return handleError(err);
  }
};

export const config: Config = {
  path: '/api/health',
};
