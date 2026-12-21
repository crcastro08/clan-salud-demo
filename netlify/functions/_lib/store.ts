import { getStore } from '@netlify/blobs';
import { createSeedDb, type ClanSaludDB } from './seed';

const STORE_NAME = 'clan-salud-db';
const STATE_KEY = 'state-v1';

function getBlobStore() {
  return getStore({ name: STORE_NAME, consistency: 'strong' });
}

export async function readDb(): Promise<ClanSaludDB> {
  const store = getBlobStore();
  const data = (await store.get(STATE_KEY, { type: 'json' })) as ClanSaludDB | null;
  if (data && Array.isArray(data.users) && data.users.length > 0) {
    return data;
  }
  const seeded = createSeedDb();
  await store.setJSON(STATE_KEY, seeded);
  return seeded;
}

export async function mutateDb<T>(fn: (db: ClanSaludDB) => T): Promise<T> {
  const store = getBlobStore();
  const db = await readDb();
  const result = fn(db);
  await store.setJSON(STATE_KEY, db);
  return result;
}

export async function resetDb(): Promise<ClanSaludDB> {
  const store = getBlobStore();
  const seeded = createSeedDb();
  await store.setJSON(STATE_KEY, seeded);
  return seeded;
}

export function nextId(db: ClanSaludDB, table: keyof ClanSaludDB['nextIds']): number {
  const current = db.nextIds[table] ?? 1;
  db.nextIds[table] = current + 1;
  return current;
}

export type { ClanSaludDB };
