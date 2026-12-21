import crypto from 'node:crypto';
import { query } from './db';
import { HttpError } from './http';

export type UserRole = 'admin' | 'caregiver' | 'family' | 'doctor' | 'kinesiologist';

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

const COOKIE_NAME = 'clan_salud_session';
const SESSION_SECRET = process.env.SESSION_SECRET || 'clan-salud-demo-secret-key-2026-change-in-prod';
const SESSION_TTL_SEC = 60 * 60 * 24 * 7; // 7 días

function sign(payloadB64: string): string {
  return crypto.createHmac('sha256', SESSION_SECRET).update(payloadB64).digest('base64url');
}

export function createSessionToken(userId: number, role: UserRole): string {
  const payload = {
    uid: userId,
    role,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SEC,
  };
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
    if (!parsed?.uid || !parsed?.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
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

export async function getSessionUser(req: Request): Promise<AuthUser | null> {
  const token = getCookie(req, COOKIE_NAME);
  if (!token) return null;
  const payload = verifySessionToken(token);
  if (!payload) return null;
  const { rows } = await query<AuthUser>(
    `SELECT id, email, full_name, role, phone, license_number, specialty, active
     FROM users WHERE id = $1 AND active = TRUE LIMIT 1`,
    [payload.uid]
  );
  return rows[0] || null;
}

export async function requireAuth(req: Request, allowedRoles?: UserRole[]): Promise<AuthUser> {
  const user = await getSessionUser(req);
  if (!user) {
    throw new HttpError('No autenticado. Iniciá sesión para continuar.', 401);
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    throw new HttpError('No tenés permisos para realizar esta acción.', 403);
  }
  return user;
}

export async function assertPatientAccess(user: AuthUser, patientId: number): Promise<void> {
  if (user.role === 'admin') return;
  const { rows } = await query(
    `SELECT 1 FROM patient_assignments WHERE user_id = $1 AND patient_id = $2 LIMIT 1`,
    [user.id, patientId]
  );
  if (rows.length === 0) {
    throw new HttpError('No tenés acceso a la historia clínica de este paciente.', 403);
  }
}

export async function getAccessiblePatientIds(user: AuthUser): Promise<number[] | null> {
  if (user.role === 'admin') return null; // null = todos
  const { rows } = await query<{ patient_id: number }>(
    `SELECT DISTINCT patient_id FROM patient_assignments WHERE user_id = $1`,
    [user.id]
  );
  return rows.map((r) => r.patient_id);
}
