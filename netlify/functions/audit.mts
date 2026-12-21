import type { Config } from '@netlify/functions';
import { query } from './_lib/db';
import { requireAuth } from './_lib/auth';
import { json, handleError } from './_lib/http';

export default async (req: Request) => {
  try {
    await requireAuth(req, ['admin']);
    const { rows } = await query(`
      SELECT * FROM audit_logs
      ORDER BY created_at DESC
      LIMIT 80
    `);
    return json({ logs: rows });
  } catch (err) {
    return handleError(err);
  }
};

export const config: Config = {
  path: '/api/audit',
};
