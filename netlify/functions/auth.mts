import type { Config } from '@netlify/functions';
import { readDb, mutateDb } from './_lib/store';
import {
  buildSessionCookie,
  clearSessionCookie,
  createSessionToken,
  getSessionUserFromDb,
  sanitizeUser,
  type UserRole,
} from './_lib/auth';
import { verifyPassword } from './_lib/crypto';
import { appendAudit } from './_lib/audit';
import { json, errorJson, parseBody, handleError } from './_lib/http';

const DEMO_EMAILS: Record<UserRole, string> = {
  admin: 'admin@clansalud.demo',
  caregiver: 'cuidador@clansalud.demo',
  family: 'familiar@clansalud.demo',
  doctor: 'medico@clansalud.demo',
  kinesiologist: 'kinesiologo@clansalud.demo',
};

export default async (req: Request) => {
  try {
    const { pathname } = new URL(req.url);

    if (pathname === '/api/auth/me' && req.method === 'GET') {
      const db = await readDb();
      return json({ user: getSessionUserFromDb(req, db) });
    }

    if (pathname === '/api/auth/logout' && req.method === 'POST') {
      return json({ ok: true }, 200, { 'Set-Cookie': clearSessionCookie() });
    }

    if (pathname === '/api/auth/demo-login' && req.method === 'POST') {
      const body = await parseBody<{ role?: UserRole }>(req);
      const role = body.role;
      if (!role || !(role in DEMO_EMAILS)) return errorJson('Rol demo inválido', 400);

      const user = await mutateDb((db) => {
        const found = db.users.find((u) => u.email === DEMO_EMAILS[role] && u.active);
        if (!found) return null;
        const safe = sanitizeUser(found);
        appendAudit(db, safe, 'DEMO_LOGIN', 'auth', safe.id, `Inicio rápido en perfil ${safe.role}`);
        return safe;
      });
      if (!user) return errorJson('Usuario demo no encontrado.', 404);
      const token = createSessionToken(user.id, user.role);
      return json({ user }, 200, { 'Set-Cookie': buildSessionCookie(token, req) });
    }

    if (pathname === '/api/auth/login' && req.method === 'POST') {
      const body = await parseBody<{ email?: string; password?: string }>(req);
      const email = (body.email || '').trim().toLowerCase();
      const password = body.password || '';
      if (!email || !password) return errorJson('Ingresá email y contraseña', 400);

      const user = await mutateDb((db) => {
        const row = db.users.find((u) => u.email.toLowerCase() === email);
        if (!row || !row.active || !verifyPassword(password, row.password_hash)) return null;
        const safe = sanitizeUser(row);
        appendAudit(db, safe, 'LOGIN', 'auth', safe.id, 'Inicio de sesión con credenciales');
        return safe;
      });
      if (!user) return errorJson('Credenciales incorrectas o usuario inactivo', 401);
      const token = createSessionToken(user.id, user.role);
      return json({ user }, 200, { 'Set-Cookie': buildSessionCookie(token, req) });
    }

    return errorJson('Ruta de autenticación no encontrada', 404);
  } catch (err) {
    return handleError(err);
  }
};

export const config: Config = {
  path: ['/api/auth', '/api/auth/*'],
};
