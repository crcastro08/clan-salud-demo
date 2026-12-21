import crypto from 'node:crypto';
import { readDb, type ClanSaludDB } from './store';
import type { UserRole, UserRow } from './seed';
import { HttpError } from './http';

export type { UserRole };

export interface AuthUser {
  id: number;
  email: string;
  full_name: string;
  role: UserRole;
  phone: string | null;
  license_number: string | null;
  specialty: string | null;
  active: boolean;
}

export function sanitizeUser(u: UserRow): AuthUser {
  return {
    id: u.id,
    email: u.email,
    full_name: u.full_name,
    role: u.role,
    phone: u.phone,
    license_number: u.license_number,
    specialty: u.specialty,
    active: u.active,
  };
}

const COOKIE_NAME = 'clan_salud_session';
const SESSION_SECRET = process.env.SESSION_SECRET || 'clan-salud-demo-secret-key-2026-change-in-prod';
const SESSION_TTL_SEC = 60 * 60 * 24 * 7;

function sign(payloadB64: string): string {
  return crypto.createHmac('sha256', SESSION_SECRET).update(payloadB64).digest('base64url');
}

export function createSessionToken(userId: number, role: UserRole): string {
  const payload = { uid: userId, role, exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SEC };
  const b64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  return `${b64}.${sign(b64)}`;
}

export function verifySessionToken(token: string): { uid: number; role: UserRole } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [b64, sig] = parts;
  const expected = sign(b64);
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(b64, 'base64url').toString('utf8'));
    if (!parsed?.uid || !parsed?.exp || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return { uid: Number(parsed.uid), role: parsed.role as UserRole };
  } catch {
    return null;
  }
}

export function buildSessionCookie(token: string, req: Request): string {
  const isHttps = req.url.startsWith('https://') || req.headers.get('x-forwarded-proto') === 'https';
  const secure = isHttps ? '; Secure' : '';
  return `${COOKIE_NAME}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_TTL_SEC}${secure}`;
}

export function clearSessionCookie(): string {
  return `${COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`;
}

function getCookie(req: Request, name: string): string | null {
  const header = req.headers.get('cookie');
  if (!header) return null;
  const match = header
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
}

export function getSessionUserFromDb(req: Request, db: ClanSaludDB): AuthUser | null {
  const token = getCookie(req, COOKIE_NAME);
  if (!token) return null;
  const payload = verifySessionToken(token);
  if (!payload) return null;
  const user = db.users.find((u) => u.id === payload.uid && u.active);
  return user ? sanitizeUser(user) : null;
}

export async function getSessionUser(req: Request): Promise<AuthUser | null> {
  const db = await readDb();
  return getSessionUserFromDb(req, db);
}

export function requireAuthInDb(req: Request, db: ClanSaludDB, allowedRoles?: UserRole[]): AuthUser {
  const user = getSessionUserFromDb(req, db);
  if (!user) throw new HttpError('No autenticado. Iniciá sesión para continuar.', 401);
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    throw new HttpError('No tenés permisos para realizar esta acción.', 403);
  }
  return user;
}

export async function requireAuth(req: Request, allowedRoles?: UserRole[]): Promise<AuthUser> {
  const db = await readDb();
  return requireAuthInDb(req, db, allowedRoles);
}

export function assertPatientAccessInDb(db: ClanSaludDB, user: AuthUser, patientId: number): void {
  if (user.role === 'admin') return;
  const ok = db.patient_assignments.some((a) => a.user_id === user.id && a.patient_id === patientId);
  if (!ok) throw new HttpError('No tenés acceso a la historia clínica de este paciente.', 403);
}
