import type { Config } from '@netlify/functions';
import { readDb, mutateDb, nextId } from './_lib/store';
import { requireAuthInDb, sanitizeUser } from './_lib/auth';
import { hashPassword } from './_lib/crypto';
import { appendAudit } from './_lib/audit';
import { json, errorJson, parseBody, handleError, toInt, HttpError } from './_lib/http';

const ROLE_ORDER: Record<string, number> = {
  admin: 1,
  doctor: 2,
  kinesiologist: 3,
  caregiver: 4,
  family: 5,
};

export default async (req: Request) => {
  try {
    if (req.method === 'GET') {
      const db = await readDb();
      requireAuthInDb(req, db, ['admin']);
      const users = [...db.users]
        .sort((a, b) => (ROLE_ORDER[a.role] ?? 9) - (ROLE_ORDER[b.role] ?? 9) || a.id - b.id)
        .map((u) => ({ ...sanitizeUser(u), created_at: u.created_at }));
      return json({ users });
    }

    if (req.method === 'POST') {
      const b = await parseBody(req);
      if (!b.full_name || !b.email || !b.role) {
        return errorJson('Nombre, email y rol son obligatorios.', 400);
      }
      const created = await mutateDb((db) => {
        const user = requireAuthInDb(req, db, ['admin']);
        const email = String(b.email).trim().toLowerCase();
        if (db.users.some((u) => u.email.toLowerCase() === email)) {
          throw new HttpError('Ya existe un usuario con ese email.', 409);
        }
        const row = {
          id: nextId(db, 'users'),
          email,
          password_hash: hashPassword(b.password || 'demo1234'),
          full_name: b.full_name,
          role: b.role,
          phone: b.phone || null,
          license_number: b.license_number || null,
          specialty: b.specialty || null,
          active: true,
          created_at: new Date().toISOString(),
        };
        db.users.push(row);
        appendAudit(db, user, 'CREATE_USER', 'users', row.id, `Alta ${row.full_name} (${row.role})`);
        return { ...sanitizeUser(row), created_at: row.created_at };
      });
      return json({ user: created }, 201);
    }

    if (req.method === 'PATCH') {
      const b = await parseBody(req);
      const id = toInt(b.id, 'Usuario');
      const updated = await mutateDb((db) => {
        const user = requireAuthInDb(req, db, ['admin']);
        const row = db.users.find((u) => u.id === id);
        if (!row) return null;
        if (typeof b.active === 'boolean') row.active = b.active;
        appendAudit(db, user, 'UPDATE_USER', 'users', id, `Estado activo: ${row.active}`);
        return sanitizeUser(row);
      });
      if (!updated) return errorJson('Usuario no encontrado', 404);
      return json({ user: updated });
    }

    return errorJson('Método no permitido', 405);
  } catch (err) {
    return handleError(err);
  }
};

export const config: Config = {
  path: '/api/users',
};
