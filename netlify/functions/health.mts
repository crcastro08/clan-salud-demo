import type { Config } from '@netlify/functions';
import { query, hasDatabaseConnection } from './_lib/db';
import { json, handleError } from './_lib/http';

export default async () => {
  try {
    const connected = hasDatabaseConnection();
    const { rows: [stats] } = await query<{
      patients: string;
      caregivers: string;
      users: string;
    }>(`
      SELECT
        (SELECT COUNT(*) FROM patients)::text AS patients,
        (SELECT COUNT(*) FROM users WHERE role = 'caregiver')::text AS caregivers,
        (SELECT COUNT(*) FROM users)::text AS users
    `);
    return json({
      ok: true,
      service: 'Clan Salud API',
      database_connected: connected,
      counts: {
        patients: Number(stats?.patients || 0),
        caregivers: Number(stats?.caregivers || 0),
        users: Number(stats?.users || 0),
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
