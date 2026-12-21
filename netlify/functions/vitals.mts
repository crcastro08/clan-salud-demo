import type { Config } from '@netlify/functions';
import { query } from './_lib/db';
import { requireAuth, assertPatientAccess } from './_lib/auth';
import { evaluateVitalAlert } from './_lib/crypto';
import { logAudit, notifyPatientTeamAlert } from './_lib/audit';
import { json, errorJson, parseBody, handleError, toInt } from './_lib/http';

export default async (req: Request) => {
  try {
    const user = await requireAuth(req);
    const url = new URL(req.url);

    if (req.method === 'GET') {
      const pidParam = url.searchParams.get('patient_id');
      if (pidParam) {
        const pid = toInt(pidParam, 'Paciente');
        await assertPatientAccess(user, pid);
        const { rows } = await query(
          `SELECT v.*, u.full_name AS recorded_by_name
           FROM vital_signs v
           LEFT JOIN users u ON u.id = v.recorded_by
           WHERE v.patient_id = $1
           ORDER BY v.recorded_at DESC
           LIMIT 30`,
          [pid]
        );
        return json({ vitals: rows });
      }
      if (user.role === 'admin') {
        const { rows } = await query(`
          SELECT v.*, p.full_name AS patient_name, u.full_name AS recorded_by_name
          FROM vital_signs v
          INNER JOIN patients p ON p.id = v.patient_id
          LEFT JOIN users u ON u.id = v.recorded_by
          ORDER BY v.recorded_at DESC
          LIMIT 40
        `);
        return json({ vitals: rows });
      }
      return errorJson('Indicá patient_id para consultar signos vitales.', 400);
    }

    if (req.method === 'POST') {
      if (!['caregiver', 'doctor', 'kinesiologist', 'admin'].includes(user.role)) {
        return errorJson('No tenés permisos para registrar signos vitales.', 403);
      }
      const b = await parseBody(req);
      const patientId = toInt(b.patient_id, 'Paciente');
      await assertPatientAccess(user, patientId);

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

      const alert = evaluateVitalAlert({
        systolic,
        diastolic,
        heart_rate: heartRate,
        temperature,
        oxygen_sat: oxygenSat,
        glucose,
      });

      const { rows: [vital] } = await query(
        `INSERT INTO vital_signs (
          patient_id, recorded_by, systolic, diastolic, heart_rate, temperature, oxygen_sat, glucose, is_alert, alert_reason, notes
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
        RETURNING *`,
        [
          patientId,
          user.id,
          systolic,
          diastolic,
          heartRate,
          temperature,
          oxygenSat,
          glucose,
          alert.isAlert,
          alert.reason,
          b.notes || null,
        ]
      );

      if (alert.isAlert && alert.reason) {
        const { rows: [pat] } = await query<{ full_name: string }>(
          `SELECT full_name FROM patients WHERE id = $1`,
          [patientId]
        );
        await notifyPatientTeamAlert(
          patientId,
          pat?.full_name || `Paciente #${patientId}`,
          alert.severity,
          'Alerta de signos vitales',
          alert.reason,
          user.id
        );
      }

      await logAudit(
        user,
        'CREATE_VITAL',
        'vital_signs',
        vital.id,
        `PA ${systolic}/${diastolic}, FC ${heartRate}, SpO2 ${oxygenSat}%${alert.isAlert ? ` [ALERTA: ${alert.reason}]` : ''}`
      );

      return json({ vital, alert_triggered: alert.isAlert }, 201);
    }

    return errorJson('Método no permitido', 405);
  } catch (err) {
    return handleError(err);
  }
};

export const config: Config = {
  path: '/api/vitals',
};
