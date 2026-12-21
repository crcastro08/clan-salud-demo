import type { Config } from '@netlify/functions';
import { query } from './_lib/db';
import { requireAuth, assertPatientAccess } from './_lib/auth';
import { logAudit } from './_lib/audit';
import { json, errorJson, parseBody, handleError, getRouteSegments, toInt } from './_lib/http';

export default async (req: Request) => {
  try {
    const user = await requireAuth(req);
    const segments = getRouteSegments(req, '/api/patients');

    // GET /api/patients
    if (segments.length === 0 && req.method === 'GET') {
      if (user.role === 'admin') {
        const { rows } = await query(`
          SELECT p.*
          FROM patients p
          ORDER BY p.id ASC
        `);
        return json({ patients: rows });
      }
      const { rows } = await query(
        `SELECT DISTINCT p.*, pa.assignment_role, pa.relationship
         FROM patients p
         INNER JOIN patient_assignments pa ON pa.patient_id = p.id
         WHERE pa.user_id = $1
         ORDER BY p.id ASC`,
        [user.id]
      );
      return json({ patients: rows });
    }

    // POST /api/patients (solo Admin)
    if (segments.length === 0 && req.method === 'POST') {
      if (user.role !== 'admin') {
        return errorJson('Solo el administrador puede dar de alta pacientes.', 403);
      }
      const b = await parseBody(req);
      if (!b.full_name || !b.dni || !b.birth_date || !b.address) {
        return errorJson('Faltan datos obligatorios del paciente', 400);
      }
      const { rows: [patient] } = await query(
        `INSERT INTO patients (
          full_name, dni, birth_date, address, neighborhood, health_insurance,
          plan_name, diagnoses, allergies, emergency_contact_name, emergency_contact_phone, mobility_level, status
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
        RETURNING *`,
        [
          b.full_name,
          b.dni,
          b.birth_date,
          b.address,
          b.neighborhood || 'CABA',
          b.health_insurance || 'Particular',
          b.plan_name || 'Plan Integral 40h',
          b.diagnoses || '',
          b.allergies || 'Sin alergias conocidas',
          b.emergency_contact_name || 'Contacto familiar',
          b.emergency_contact_phone || '—',
          b.mobility_level || 'Asistida parcial',
          b.status || 'active',
        ]
      );
      await logAudit(user, 'CREATE_PATIENT', 'patients', patient.id, `Alta de paciente ${patient.full_name}`);
      return json({ patient }, 201);
    }

    const patientId = toInt(segments[0], 'ID de paciente');

    // GET /api/patients/:id
    if (segments.length === 1 && req.method === 'GET') {
      await assertPatientAccess(user, patientId);

      const { rows: [patient] } = await query(`SELECT * FROM patients WHERE id = $1`, [patientId]);
      if (!patient) return errorJson('Paciente no encontrado', 404);

      const [assignments, vitals, notes, orders, documents, shifts, contracts, invoices] =
        await Promise.all([
          query(
            `SELECT pa.*, u.full_name, u.email, u.phone, u.license_number, u.specialty
             FROM patient_assignments pa
             INNER JOIN users u ON u.id = pa.user_id
             WHERE pa.patient_id = $1`,
            [patientId]
          ),
          query(
            `SELECT v.*, u.full_name AS recorded_by_name
             FROM vital_signs v
             LEFT JOIN users u ON u.id = v.recorded_by
             WHERE v.patient_id = $1
             ORDER BY v.recorded_at DESC
             LIMIT 30`,
            [patientId]
          ),
          query(
            `SELECT n.*, u.full_name AS author_name, u.role AS author_role
             FROM clinical_notes n
             LEFT JOIN users u ON u.id = n.author_id
             WHERE n.patient_id = $1
             ORDER BY n.created_at DESC
             LIMIT 30`,
            [patientId]
          ),
          query(
            `SELECT o.*, u.full_name AS doctor_name, u.license_number AS doctor_license
             FROM medical_orders o
             LEFT JOIN users u ON u.id = o.doctor_id
             WHERE o.patient_id = $1
             ORDER BY o.created_at DESC`,
            [patientId]
          ),
          query(
            `SELECT d.*, u.full_name AS uploaded_by_name
             FROM medical_documents d
             LEFT JOIN users u ON u.id = d.uploaded_by
             WHERE d.patient_id = $1
             ORDER BY d.issued_date DESC`,
            [patientId]
          ),
          query(
            `SELECT s.*, u.full_name AS professional_name, u.role AS professional_role
             FROM shifts s
             LEFT JOIN users u ON u.id = s.professional_id
             WHERE s.patient_id = $1
             ORDER BY s.start_time DESC
             LIMIT 25`,
            [patientId]
          ),
          user.role === 'admin' || user.role === 'family'
            ? query(`SELECT * FROM contracts WHERE patient_id = $1 ORDER BY start_date DESC`, [patientId])
            : Promise.resolve({ rows: [] }),
          user.role === 'admin' || user.role === 'family'
            ? query(`SELECT * FROM invoices WHERE patient_id = $1 ORDER BY issue_date DESC`, [patientId])
            : Promise.resolve({ rows: [] }),
        ]);

      return json({
        patient,
        assignments: assignments.rows,
        vitals: vitals.rows,
        notes: notes.rows,
        orders: orders.rows,
        documents: documents.rows,
        shifts: shifts.rows,
        contracts: contracts.rows,
        invoices: invoices.rows,
      });
    }

    // PATCH /api/patients/:id (solo Admin)
    if (segments.length === 1 && req.method === 'PATCH') {
      if (user.role !== 'admin') return errorJson('Sin permisos para editar pacientes.', 403);
      const b = await parseBody(req);
      const { rows: [patient] } = await query(
        `UPDATE patients
         SET status = COALESCE($1, status),
             diagnoses = COALESCE($2, diagnoses),
             allergies = COALESCE($3, allergies),
             mobility_level = COALESCE($4, mobility_level)
         WHERE id = $5 RETURNING *`,
        [b.status ?? null, b.diagnoses ?? null, b.allergies ?? null, b.mobility_level ?? null, patientId]
      );
      if (!patient) return errorJson('Paciente no encontrado', 404);
      await logAudit(user, 'UPDATE_PATIENT', 'patients', patientId, `Actualización de datos clínicos`);
      return json({ patient });
    }

    // POST /api/patients/:id/assignments (solo Admin)
    if (segments[1] === 'assignments' && req.method === 'POST') {
      if (user.role !== 'admin') return errorJson('Solo el administrador puede asignar equipo.', 403);
      const b = await parseBody(req);
      const { rows: [assignment] } = await query(
        `INSERT INTO patient_assignments (patient_id, user_id, assignment_role, relationship, is_primary)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (patient_id, user_id, assignment_role) DO UPDATE SET is_primary = EXCLUDED.is_primary
         RETURNING *`,
        [patientId, toInt(b.user_id), b.assignment_role, b.relationship ?? null, Boolean(b.is_primary)]
      );
      await logAudit(user, 'ASSIGN_TEAM', 'patient_assignments', patientId, `Asignación de usuario #${b.user_id} como ${b.assignment_role}`);
      return json({ assignment }, 201);
    }

    return errorJson('Ruta no encontrada', 404);
  } catch (err) {
    return handleError(err);
  }
};

export const config: Config = {
  path: ['/api/patients', '/api/patients/*'],
};
