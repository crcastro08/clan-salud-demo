import type { Config } from '@netlify/functions';
import { query } from './_lib/db';
import {
  buildSessionCookie,
  clearSessionCookie,
  createSessionToken,
  getSessionUser,
  type AuthUser,
  type UserRole,
} from './_lib/auth';
import { verifyPassword } from './_lib/crypto';
import { logAudit } from './_lib/audit';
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
      const user = await getSessionUser(req);
      return json({ user });
    }

    if (pathname === '/api/auth/logout' && req.method === 'POST') {
      return json({ ok: true }, 200, { 'Set-Cookie': clearSessionCookie() });
    }

    if (pathname === '/api/auth/demo-login' && req.method === 'POST') {
      const body = await parseBody<{ role?: UserRole }>(req);
      const role = body.role;
      if (!role || !(role in DEMO_EMAILS)) {
        return errorJson('Rol demo inválido', 400);
      }
      const { rows } = await query<AuthUser>(
        `SELECT id, email, full_name, role, phone, license_number, specialty, active
         FROM users WHERE email = $1 AND active = TRUE LIMIT 1`,
        [DEMO_EMAILS[role]]
      );
      const user = rows[0];
      if (!user) {
        return errorJson('Usuario demo no encontrado. Verificá la migración de datos.', 404);
      }
      const token = createSessionToken(user.id, user.role);
      await logAudit(user, 'DEMO_LOGIN', 'auth', user.id, `Inicio rápido en perfil ${user.role}`);
      return json({ user }, 200, { 'Set-Cookie': buildSessionCookie(token, req) });
    }

    if (pathname === '/api/auth/login' && req.method === 'POST') {
      const body = await parseBody<{ email?: string; password?: string }>(req);
      const email = (body.email || '').trim().toLowerCase();
      const password = body.password || '';
      if (!email || !password) {
        return errorJson('Ingresá email y contraseña', 400);
      }
      const { rows } = await query<AuthUser & { password_hash: string }>(
        `SELECT id, email, password_hash, full_name, role, phone, license_number, specialty, active
         FROM users WHERE LOWER(email) = $1 LIMIT 1`,
        [email]
      );
      const row = rows[0];
      if (!row || !row.active || !verifyPassword(password, row.password_hash)) {
        return errorJson('Credenciales incorrectas o usuario inactivo', 401);
      }
      const user: AuthUser = {
        id: row.id,
        email: row.email,
        full_name: row.full_name,
        role: row.role,
        phone: row.phone,
        license_number: row.license_number,
        specialty: row.specialty,
        active: row.active,
      };
      const token = createSessionToken(user.id, user.role);
      await logAudit(user, 'LOGIN', 'auth', user.id, 'Inicio de sesión con credenciales');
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
