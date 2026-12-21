import { getDatabase, getConnectionString } from '@netlify/database';
import { ensureBootstrapped } from './bootstrap';

let cachedDb: ReturnType<typeof getDatabase> | null = null;

export function getDb() {
  if (!cachedDb) {
    cachedDb = getDatabase();
  }
  return cachedDb;
}

export async function query<T = Record<string, any>>(
  text: string,
  params: any[] = [],
  options: { skipBootstrap?: boolean } = {}
): Promise<{ rows: T[]; rowCount: number | null }> {
  const db = getDb();
  if (!options.skipBootstrap) {
    await ensureBootstrapped(db.pool);
  }
  const res = await db.pool.query(text, params);
  return { rows: res.rows as T[], rowCount: res.rowCount ?? res.rows.length };
}

export function hasDatabaseConnection(): boolean {
  try {
    return Boolean(getConnectionString());
  } catch {
    return false;
  }
}
