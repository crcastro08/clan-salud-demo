import crypto from 'node:crypto';

export function hashPassword(password: string): string {
  const salt = 'clan_salud_demo_salt_v1';
  return crypto.scryptSync(password, salt, 32).toString('hex');
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const computed = hashPassword(password);
  const a = Buffer.from(computed, 'hex');
  const b = Buffer.from(storedHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export interface VitalInput {
  systolic: number;
  diastolic: number;
  heart_rate: number;
  temperature: number;
  oxygen_sat: number;
  glucose?: number | null;
}

export function evaluateVitalAlert(v: VitalInput): { isAlert: boolean; reason: string | null; severity: 'warning' | 'critical' } {
  const reasons: string[] = [];
  let severity: 'warning' | 'critical' = 'warning';

  if (v.systolic >= 160 || v.diastolic >= 100) {
    reasons.push(`Hipertensión severa (${v.systolic}/${v.diastolic} mmHg)`);
    severity = 'critical';
  } else if (v.systolic >= 145 || v.diastolic >= 92) {
    reasons.push(`Presión arterial elevada (${v.systolic}/${v.diastolic} mmHg)`);
  } else if (v.systolic < 90 || v.diastolic < 55) {
    reasons.push(`Hipotensión (${v.systolic}/${v.diastolic} mmHg)`);
    severity = 'critical';
  }

  if (v.oxygen_sat < 92) {
    reasons.push(`Desaturación SpO₂ (${v.oxygen_sat}%)`);
    severity = 'critical';
  } else if (v.oxygen_sat < 94) {
    reasons.push(`SpO₂ baja (${v.oxygen_sat}%)`);
  }

  if (v.temperature >= 38.2) {
    reasons.push(`Fiebre (${v.temperature}°C)`);
    severity = 'critical';
  } else if (v.temperature >= 37.6) {
    reasons.push(`Febrícula (${v.temperature}°C)`);
  }

  if (v.heart_rate > 110 || v.heart_rate < 50) {
    reasons.push(`Frecuencia cardíaca alterada (${v.heart_rate} lpm)`);
    severity = 'critical';
  }

  if (v.glucose != null && (v.glucose >= 220 || v.glucose < 65)) {
    reasons.push(`Glucemia fuera de rango (${v.glucose} mg/dL)`);
    severity = 'critical';
  }

  return {
    isAlert: reasons.length > 0,
    reason: reasons.length > 0 ? reasons.join(' · ') : null,
    severity,
  };
}
