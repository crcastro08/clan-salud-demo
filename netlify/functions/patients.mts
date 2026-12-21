import type { Config } from '@netlify/functions';
import { readDb, mutateDb, nextId } from './_lib/store';
import { requireAuthInDb, assertPatientAccessInDb } from './_lib/auth';
import { appendAudit } from './_lib/audit';
import { json, errorJson, parseBody, handleError, getRouteSegments, toInt } from './_lib/http';

export default async (req: Request) => {
  try {
    const segments = getRouteSegments(req, '/api/patients');

    if (segments.length === 0 && req.method === 'GET') {
      const db = await readDb();
      const user = requireAuthInDb(req, db);
      if (user.role === 'admin') {
        const patients = [...db.patients].sort((a, b) => a.id - b.id);
        return json({ patients });
      }
      const assignMap = new Map(
        db.patient_assignments
          .filter((a) => a.user_id === user.id)
          .map((a) => [a.patient_id, a])
      );
      const patients = db.patients
        .filter((p) => assignMap.has(p.id))
        .sort((a, b) => a.id - b.id)
        .map((p) => {
          const a = assignMap.get(p.id)!;
          return { ...p, assignment_role: a.assignment_role, relationship: a.relationship };
        });
      return json({ patients });
    }

    if (segments.length === 0 && req.method === 'POST') {
      const b = await parseBody(req);
      if (!b.full_name || !b.dni || !b.birth_date || !b.address) {
        return errorJson('Faltan datos obligatorios del paciente', 400);
      }
      const patient = await mutateDb((db) => {
        const user = requireAuthInDb(req, db, ['admin']);
        const row = {
          id: nextId(db, 'patients'),
          full_name: b.full_name,
          dni: b.dni,
          birth_date: b.birth_date,
          address: b.address,
          neighborhood: b.neighborhood || 'CABA',
          health_insurance: b.health_insurance || 'Particular',
          plan_name: b.plan_name || 'Plan Integral 40h',
          diagnoses: b.diagnoses || '',
          allergies: b.allergies || 'Sin alergias conocidas',
          emergency_contact_name: b.emergency_contact_name || 'Contacto familiar',
          emergency_contact_phone: b.emergency_contact_phone || '—',
          mobility_level: b.mobility_level || 'Asistida parcial',
          status: (b.status || 'active') as 'active' | 'paused' | 'discharged',
          created_at: new Date().toISOString(),
        };
        db.patients.push(row);
        appendAudit(db, user, 'CREATE_PATIENT', 'patients', row.id, `Alta de paciente ${row.full_name}`);
        return row;
      });
      return json({ patient }, 201);
    }

    const patientId = toInt(segments[0], 'ID de paciente');

    if (segments.length === 1 && req.method === 'GET') {
      const db = await readDb();
      const user = requireAuthInDb(req, db);
      assertPatientAccessInDb(db, user, patientId);

      const patient = db.patients.find((p) => p.id === patientId);
      if (!patient) return errorJson('Paciente no encontrado', 404);

      const userMap = new Map(db.users.map((u) => [u.id, u]));
      const assignments = db.patient_assignments
        .filter((a) => a.patient_id === patientId)
        .map((a) => {
          const u = userMap.get(a.user_id);
          return {
            ...a,
            full_name: u?.full_name || '',
            email: u?.email || '',
            phone: u?.phone ?? null,
            license_number: u?.license_number ?? null,
            specialty: u?.specialty ?? null,
          };
        });
      const vitals = db.vital_signs
        .filter((v) => v.patient_id === patientId)
        .sort((a, b) => b.recorded_at.localeCompare(a.recorded_at))
        .slice(0, 30)
        .map((v) => ({ ...v, recorded_by_name: userMap.get(v.recorded_by)?.full_name || '' }));
      const notes = db.clinical_notes
        .filter((n) => n.patient_id === patientId)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .slice(0, 30)
        .map((n) => {
          const u = userMap.get(n.author_id);
          return { ...n, author_name: u?.full_name || '', author_role: u?.role };
        });
      const orders = db.medical_orders
        .filter((o) => o.patient_id === patientId)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map((o) => {
          const u = userMap.get(o.doctor_id);
          return { ...o, doctor_name: u?.full_name || '', doctor_license: u?.license_number ?? null };
        });
      const documents = db.medical_documents
        .filter((d) => d.patient_id === patientId)
        .sort((a, b) => b.issued_date.localeCompare(a.issued_date))
        .map((d) => ({ ...d, uploaded_by_name: userMap.get(d.uploaded_by)?.full_name || '' }));
      const shifts = db.shifts
        .filter((s) => s.patient_id === patientId)
        .sort((a, b) => b.start_time.localeCompare(a.start_time))
        .slice(0, 25)
        .map((s) => {
          const u = userMap.get(s.professional_id);
          return { ...s, professional_name: u?.full_name || '', professional_role: u?.role };
        });
      const contracts =
        user.role === 'admin' || user.role === 'family'
          ? db.contracts.filter((c) => c.patient_id === patientId).sort((a, b) => b.start_date.localeCompare(a.start_date))
          : [];
      const invoices =
        user.role === 'admin' || user.role === 'family'
          ? db.invoices.filter((i) => i.patient_id === patientId).sort((a, b) => b.issue_date.localeCompare(a.issue_date))
          : [];

      return json({ patient, assignments, vitals, notes, orders, documents, shifts, contracts, invoices });
    }

    if (segments.length === 1 && req.method === 'PATCH') {
      const b = await parseBody(req);
      const patient = await mutateDb((db) => {
        const user = requireAuthInDb(req, db, ['admin']);
        const row = db.patients.find((p) => p.id === patientId);
        if (!row) return null;
        if (b.status) row.status = b.status;
        if (b.diagnoses !== undefined) row.diagnoses = b.diagnoses;
        if (b.allergies !== undefined) row.allergies = b.allergies;
        if (b.mobility_level !== undefined) row.mobility_level = b.mobility_level;
        appendAudit(db, user, 'UPDATE_PATIENT', 'patients', patientId, 'Actualización de datos clínicos');
        return row;
      });
      if (!patient) return errorJson('Paciente no encontrado', 404);
      return json({ patient });
    }

    if (segments[1] === 'assignments' && req.method === 'POST') {
      const b = await parseBody(req);
      const targetUserId = toInt(b.user_id);
      const assignment = await mutateDb((db) => {
        const user = requireAuthInDb(req, db, ['admin']);
        const existing = db.patient_assignments.find(
          (a) => a.patient_id === patientId && a.user_id === targetUserId && a.assignment_role === b.assignment_role
        );
        if (existing) {
          existing.is_primary = Boolean(b.is_primary);
          return existing;
        }
        const row = {
          id: nextId(db, 'patient_assignments'),
          patient_id: patientId,
          user_id: targetUserId,
          assignment_role: b.assignment_role,
          relationship: b.relationship ?? null,
          is_primary: Boolean(b.is_primary),
          created_at: new Date().toISOString(),
        };
        db.patient_assignments.push(row);
        appendAudit(db, user, 'ASSIGN_TEAM', 'patient_assignments', patientId, `Asignación de usuario #${targetUserId} como ${b.assignment_role}`);
        return row;
      });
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
