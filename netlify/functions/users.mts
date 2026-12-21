import type { Config } from '@netlify/functions';
import { query } from './_lib/db';
import { requireAuth } from './_lib/auth';
import { hashPassword } from './_lib/crypto';
import { logAudit } from './_lib/audit';
import { json, errorJson, parseBody, handleError, toInt } from './_lib/http';

export default async (req: Request) => {
  try {
    const user = await requireAuth(req, ['admin']);

    if (req.method === 'GET') {
      const { rows } = await query(`
        SELECT id, email, full_name, role, phone, license_number, specialty, active, created_at
        FROM users
        ORDER BY
          CASE role
            WHEN 'admin' THEN 1
            WHEN 'doctor' THEN 2
            WHEN 'kinesiologist' THEN 3
            WHEN 'caregiver' THEN 4
            ELSE 5
          END,
          id ASC
      `);
      return json({ users: rows });
    }

    if (req.method === 'POST') {
      const b = await parseBody(req);
      if (!b.full_name || !b.email || !b.role) {
        return errorJson('Nombre, email y rol son obligatorios.', 400);
      }
      const pwHash = hashPassword(b.password || 'demo1234');
      const { rows: [created] } = await query(
        `INSERT INTO users (email, password_hash, full_name, role, phone, license_number, specialty, active)
         VALUES ($1,$2,$3,$4,$5,$6,$7,TRUE)
         RETURNING id, email, full_name, role, phone, license_number, specialty, active, created_at`,
        [
          String(b.email).trim().toLowerCase(),
          pwHash,
          b.full_name,
          b.role,
          b.phone || null,
          b.license_number || null,
          b.specialty || null,
        ]
      );
      await logAudit(user, 'CREATE_USER', 'users', created.id, `Alta ${created.full_name} (${created.role})`);
      return json({ user: created }, 201);
    }

    if (req.method === 'PATCH') {
      const b = await parseBody(req);
      const id = toInt(b.id, 'Usuario');
      const { rows: [updated] } = await query(
        `UPDATE users SET active = COALESCE($1, active) WHERE id = $2
         RETURNING id, email, full_name, role, phone, license_number, specialty, active`,
        [typeof b.active === 'boolean' ? b.active : null, id]
      );
      if (!updated) return errorJson('Usuario no encontrado', 404);
      await logAudit(user, 'UPDATE_USER', 'users', id, `Estado activo: ${updated.active}`);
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
