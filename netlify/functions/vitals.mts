import type { Config } from '@netlify/functions';
import { readDb, mutateDb, nextId } from './_lib/store';
import { requireAuthInDb, assertPatientAccessInDb } from './_lib/auth';
import { evaluateVitalAlert } from './_lib/crypto';
import { appendAudit, appendPatientTeamAlert } from './_lib/audit';
import { json, errorJson, parseBody, handleError, toInt } from './_lib/http';

export default async (req: Request) => {
  try {
    const url = new URL(req.url);

    if (req.method === 'GET') {
      const db = await readDb();
      const user = requireAuthInDb(req, db);
      const userMap = new Map(db.users.map((u) => [u.id, u.full_name]));
      const patientMap = new Map(db.patients.map((p) => [p.id, p.full_name]));
      const pidParam = url.searchParams.get('patient_id');

      if (pidParam) {
        const pid = toInt(pidParam, 'Paciente');
        assertPatientAccessInDb(db, user, pid);
        const vitals = db.vital_signs
          .filter((v) => v.patient_id === pid)
          .sort((a, b) => b.recorded_at.localeCompare(a.recorded_at))
          .slice(0, 30)
          .map((v) => ({ ...v, recorded_by_name: userMap.get(v.recorded_by) || '' }));
        return json({ vitals });
      }
      if (user.role === 'admin') {
        const vitals = [...db.vital_signs]
          .sort((a, b) => b.recorded_at.localeCompare(a.recorded_at))
          .slice(0, 40)
          .map((v) => ({
            ...v,
            patient_name: patientMap.get(v.patient_id) || '',
            recorded_by_name: userMap.get(v.recorded_by) || '',
          }));
        return json({ vitals });
      }
      return errorJson('Indicá patient_id para consultar signos vitales.', 400);
    }

    if (req.method === 'POST') {
      const b = await parseBody(req);
      const patientId = toInt(b.patient_id, 'Paciente');
      const systolic = Number(b.systolic);
      const diastolic = Number(b.diastolic);
      const heartRate = Number(b.heart_rate);
      const temperature = Number(b.temperature);
      const oxygenSat = Number(b.oxygen_sat);
      const glucose = b.glucose != null && b.glucose !== '' ? Number(b.glucose) : null;

      if (
        !Number.isFinite(systolic) ||
        !Number.isFinite(diastolic) ||
        !Number.isFinite(heartRate) ||
        !Number.isFinite(temperature) ||
        !Number.isFinite(oxygenSat)
      ) {
        return errorJson('Valores de signos vitales inválidos.', 400);
      }

      const alert = evaluateVitalAlert({ systolic, diastolic, heart_rate: heartRate, temperature, oxygen_sat: oxygenSat, glucose });

      const result = await mutateDb((db) => {
        const user = requireAuthInDb(req, db, ['caregiver', 'doctor', 'kinesiologist', 'admin']);
        assertPatientAccessInDb(db, user, patientId);

        const vital = {
          id: nextId(db, 'vital_signs'),
          patient_id: patientId,
          recorded_by: user.id,
          recorded_at: new Date().toISOString(),
          systolic,
          diastolic,
          heart_rate: heartRate,
          temperature,
          oxygen_sat: oxygenSat,
          glucose,
          is_alert: alert.isAlert,
          alert_reason: alert.reason,
          notes: b.notes || null,
        };
        db.vital_signs.unshift(vital);

        if (alert.isAlert && alert.reason) {
          const pat = db.patients.find((p) => p.id === patientId);
          appendPatientTeamAlert(
            db,
            patientId,
            pat?.full_name || `Paciente #${patientId}`,
            alert.severity,
            'Alerta de signos vitales',
            alert.reason,
            user.id
          );
        }

        appendAudit(
          db,
          user,
          'CREATE_VITAL',
          'vital_signs',
          vital.id,
          `PA ${systolic}/${diastolic}, FC ${heartRate}, SpO2 ${oxygenSat}%${alert.isAlert ? ` [ALERTA: ${alert.reason}]` : ''}`
        );

        return { vital, alert_triggered: alert.isAlert };
      });

      return json(result, 201);
    }

    return errorJson('Método no permitido', 405);
  } catch (err) {
    return handleError(err);
  }
};

export const config: Config = {
  path: '/api/vitals',
};
