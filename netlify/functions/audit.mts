import type { Config } from '@netlify/functions';
import { readDb } from './_lib/store';
import { requireAuthInDb } from './_lib/auth';
import { json, handleError } from './_lib/http';

export default async (req: Request) => {
  try {
    const db = await readDb();
    requireAuthInDb(req, db, ['admin']);
    const logs = [...db.audit_logs]
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, 80);
    return json({ logs });
  } catch (err) {
    return handleError(err);
  }
};

export const config: Config = {
  path: '/api/audit',
};
