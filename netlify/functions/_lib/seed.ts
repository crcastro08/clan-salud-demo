import { hashPassword } from './crypto';

export type UserRole = 'admin' | 'caregiver' | 'family' | 'doctor' | 'kinesiologist';

export interface UserRow {
  id: number;
  email: string;
  password_hash: string;
  full_name: string;
  role: UserRole;
  phone: string | null;
  license_number: string | null;
  specialty: string | null;
  active: boolean;
  created_at: string;
}

export interface PatientRow {
  id: number;
  full_name: string;
  dni: string;
  birth_date: string;
  address: string;
  neighborhood: string;
  health_insurance: string;
  plan_name: string;
  diagnoses: string;
  allergies: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  mobility_level: string;
  status: 'active' | 'paused' | 'discharged';
  created_at: string;
}

export interface AssignmentRow {
  id: number;
  patient_id: number;
  user_id: number;
  assignment_role: Exclude<UserRole, 'admin'>;
  relationship: string | null;
  is_primary: boolean;
  created_at: string;
}

export interface ShiftRow {
  id: number;
  patient_id: number;
  professional_id: number;
  shift_type: 'caregiver' | 'medical_visit' | 'kinesiology';
  start_time: string;
  end_time: string;
  status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
  notes: string | null;
  created_at: string;
}

export interface AttendanceRow {
  id: number;
  shift_id: number | null;
  caregiver_id: number;
  patient_id: number;
  check_in_at: string;
  check_out_at: string | null;
  check_in_lat: number | null;
  check_in_lng: number | null;
  check_in_address: string | null;
  status: 'checked_in' | 'checked_out';
  notes: string | null;
}

export interface VitalRow {
  id: number;
  patient_id: number;
  recorded_by: number;
  recorded_at: string;
  systolic: number;
  diastolic: number;
  heart_rate: number;
  temperature: number;
  oxygen_sat: number;
  glucose: number | null;
  is_alert: boolean;
  alert_reason: string | null;
  notes: string | null;
}

export interface NoteRow {
  id: number;
  patient_id: number;
  author_id: number;
  note_type: 'caregiver_daily' | 'medical' | 'kinesiology';
  title: string;
  summary: string;
  details: Record<string, any>;
  created_at: string;
}

export interface OrderRow {
  id: number;
  patient_id: number;
  doctor_id: number;
  category: 'medication' | 'care' | 'diet' | 'therapy';
  title: string;
  dosage: string | null;
  schedule: string | null;
  instructions: string;
  status: 'active' | 'suspended' | 'completed';
  created_at: string;
}

export interface DocumentRow {
  id: number;
  patient_id: number;
  uploaded_by: number;
  doc_type: 'study' | 'prescription' | 'certificate' | 'epicrisis';
  title: string;
  issued_date: string;
  summary: string;
  content_body: string;
  created_at: string;
}

export interface ContractRow {
  id: number;
  patient_id: number;
  family_user_id: number | null;
  contract_number: string;
  plan_name: string;
  hours_per_week: number;
  monthly_fee: number;
  start_date: string;
  end_date: string;
  status: 'active' | 'renewal_pending' | 'ended';
  terms_summary: string;
  created_at: string;
}

export interface InvoiceRow {
  id: number;
  contract_id: number | null;
  patient_id: number;
  invoice_number: string;
  billing_period: string;
  issue_date: string;
  due_date: string;
  amount: number;
  status: 'paid' | 'pending' | 'overdue';
  paid_at: string | null;
  payment_method: string | null;
  items: Array<{ description: string; quantity: number; unit_price: number; total: number }>;
  created_at: string;
}

export interface NotificationRow {
  id: number;
  recipient_user_id: number | null;
  recipient_role: UserRole | null;
  patient_id: number | null;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  message: string;
  is_read: boolean;
  created_by: number | null;
  created_at: string;
}

export interface AuditRow {
  id: number;
  user_id: number | null;
  user_name: string;
  user_role: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  details: string | null;
  created_at: string;
}

export interface ClanSaludDB {
  users: UserRow[];
  patients: PatientRow[];
  patient_assignments: AssignmentRow[];
  shifts: ShiftRow[];
  attendance_logs: AttendanceRow[];
  vital_signs: VitalRow[];
  clinical_notes: NoteRow[];
  medical_orders: OrderRow[];
  medical_documents: DocumentRow[];
  contracts: ContractRow[];
  invoices: InvoiceRow[];
  notifications: NotificationRow[];
  audit_logs: AuditRow[];
  nextIds: Record<string, number>;
}

const isoOffset = (ms: number) => new Date(Date.now() + ms).toISOString();
const dateOffset = (days: number) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
const H = 3600000;
const D = 86400000;

export function createSeedDb(): ClanSaludDB {
  const pwHash = hashPassword('demo1234');
  const now = new Date().toISOString();

  const namesF = ['María', 'Lucía', 'Carolina', 'Florencia', 'Camila', 'Julieta', 'Valentina', 'Paula', 'Romina', 'Natalia', 'Gabriela', 'Verónica', 'Silvia', 'Andrea', 'Daniela'];
  const namesM = ['Juan', 'Pedro', 'Diego', 'Matías', 'Nicolás', 'Lucas', 'Sergio', 'Pablo', 'Gustavo', 'Federico', 'Tomás', 'Agustín', 'Facundo', 'Ramiro', 'Sebastián'];
  const lasts = ['González', 'Rodríguez', 'Gómez', 'Fernández', 'López', 'Díaz', 'Martínez', 'Pérez', 'García', 'Sánchez', 'Romero', 'Sosa', 'Torres', 'Álvarez', 'Ruiz', 'Benítez', 'Acosta', 'Medina', 'Herrera', 'Castro'];
  const hoods = ['Palermo', 'Belgrano', 'Caballito', 'Recoleta', 'Almagro', 'Núñez', 'Villa Urquiza', 'Flores', 'Colegiales', 'San Telmo'];
  const osList = ['OSDE', 'Swiss Medical', 'PAMI', 'Galeno', 'IOMA', 'Medifé', 'Omint'];
  const diags = [
    'Hipertensión arterial controlada, artrosis leve',
    'Recuperación post-fractura de cadera, diabetes tipo 2',
    'Deterioro cognitivo leve, hipertensión arterial',
    'EPOC leve, rehabilitación respiratoria y marcha',
    'Secuela de ACV isquémico leve, kinesiología motora',
    'Insuficiencia cardíaca compensada, seguimiento diario',
  ];

  const db: ClanSaludDB = {
    users: [],
    patients: [],
    patient_assignments: [],
    shifts: [],
    attendance_logs: [],
    vital_signs: [],
    clinical_notes: [],
    medical_orders: [],
    medical_documents: [],
    contracts: [],
    invoices: [],
    notifications: [],
    audit_logs: [],
    nextIds: {},
  };

  let uid = 1;
  const addUser = (u: Omit<UserRow, 'id' | 'password_hash' | 'active' | 'created_at'>) => {
    const row: UserRow = { ...u, id: uid++, password_hash: pwHash, active: true, created_at: now };
    db.users.push(row);
    return row.id;
  };

  // 1) 5 Demo users
  const adminId = addUser({ email: 'admin@clansalud.demo', full_name: 'Lic. Valeria Morales', role: 'admin', phone: '+54 11 5550-0100', license_number: null, specialty: 'Coordinación General' });
  const cgDemoId = addUser({ email: 'cuidador@clansalud.demo', full_name: 'Sofía Benítez', role: 'caregiver', phone: '+54 11 5550-0101', license_number: null, specialty: 'Cuidadora Domiciliaria' });
  const famDemoId = addUser({ email: 'familiar@clansalud.demo', full_name: 'Martín Fernández', role: 'family', phone: '+54 11 5550-0102', license_number: null, specialty: 'Familiar responsable' });
  const docDemoId = addUser({ email: 'medico@clansalud.demo', full_name: 'Dr. Alejandro Quiroga', role: 'doctor', phone: '+54 11 5550-0103', license_number: 'MN 142.890', specialty: 'Geriatría y Clínica Médica' });
  const kinDemoId = addUser({ email: 'kinesiologo@clansalud.demo', full_name: 'Lic. Lucas Herrera', role: 'kinesiologist', phone: '+54 11 5550-0104', license_number: 'MN 18.420', specialty: 'Kinesiología Gerontológica' });

  const cgIds = [cgDemoId];
  const docIds = [docDemoId];
  const kinIds = [kinDemoId];

  // 2) 89 caregivers more (total 90)
  for (let i = 2; i <= 90; i++) {
    const fname = i % 2 === 0 ? namesF[i % namesF.length] : namesM[i % namesM.length];
    const lname = lasts[(i * 3) % lasts.length];
    cgIds.push(
      addUser({
        email: `cuidador${i}@clansalud.demo`,
        full_name: `${fname} ${lname}`,
        role: 'caregiver',
        phone: `+54 11 4${String(100000 + i * 37).padStart(7, '0')}`,
        license_number: null,
        specialty: 'Cuidador/a Domiciliario/a',
      })
    );
  }

  // 3) 3 doctors + 3 kinesiologists + 5 families
  const extraDocs = ['Dra. Mariana López', 'Dr. Ricardo Sosa', 'Dra. Patricia Gómez'];
  extraDocs.forEach((name, idx) => {
    const i = idx + 2;
    docIds.push(
      addUser({
        email: `medico${i}@clansalud.demo`,
        full_name: name,
        role: 'doctor',
        phone: `+54 11 5551-000${i}`,
        license_number: `MN ${138000 + i * 1120}`,
        specialty: 'Medicina Geriátrica',
      })
    );
  });

  const extraKins = ['Lic. Julieta Romero', 'Lic. Tomás Díaz', 'Lic. Camila Acosta'];
  extraKins.forEach((name, idx) => {
    const i = idx + 2;
    kinIds.push(
      addUser({
        email: `kine${i}@clansalud.demo`,
        full_name: name,
        role: 'kinesiologist',
        phone: `+54 11 5552-000${i}`,
        license_number: `MN ${17200 + i * 410}`,
        specialty: 'Kinesiología Motora y Respiratoria',
      })
    );
  });

  for (let i = 2; i <= 6; i++) {
    addUser({
      email: `familiar${i}@clansalud.demo`,
      full_name: `${namesF[i % namesF.length]} ${lasts[(i * 2) % lasts.length]}`,
      role: 'family',
      phone: `+54 11 5553-000${i}`,
      license_number: null,
      specialty: 'Familiar responsable',
    });
  }

  // 4) 6 protagonist patients + 34 additional (total 40)
  let pid = 1;
  const addPatient = (p: Omit<PatientRow, 'id' | 'created_at'>) => {
    const row: PatientRow = { ...p, id: pid++, created_at: now };
    db.patients.push(row);
    return row.id;
  };

  const pElena = addPatient({ full_name: 'Elena Rodríguez', dni: '6.482.310', birth_date: '1944-03-12', address: 'Av. Coronel Díaz 1940, Piso 4B', neighborhood: 'Palermo', health_insurance: 'OSDE', plan_name: 'Plan Integral 40h', diagnoses: diags[0], allergies: 'Penicilina', emergency_contact_name: 'Martín Fernández', emergency_contact_phone: '+54 11 5550-0102', mobility_level: 'Asistida con bastón', status: 'active' });
  const pRoberto = addPatient({ full_name: 'Roberto Gómez', dni: '5.910.442', birth_date: '1947-08-24', address: 'Av. Cabildo 2450, Piso 7A', neighborhood: 'Belgrano', health_insurance: 'Swiss Medical', plan_name: 'Plan Full 24/7', diagnoses: diags[1], allergies: 'Sin alergias conocidas', emergency_contact_name: 'Laura Gómez', emergency_contact_phone: '+54 11 5554-1102', mobility_level: 'Andador asistido', status: 'active' });
  const pMarta = addPatient({ full_name: 'Marta Sánchez', dni: '7.102.885', birth_date: '1942-11-05', address: 'Av. Rivadavia 5120, Piso 2C', neighborhood: 'Caballito', health_insurance: 'PAMI', plan_name: 'Plan Día 30h', diagnoses: diags[2], allergies: 'Ibuprofeno', emergency_contact_name: 'Andrea Sánchez', emergency_contact_phone: '+54 11 5554-2203', mobility_level: 'Supervisión de marcha', status: 'active' });
  const pCarlos = addPatient({ full_name: 'Carlos Pereyra', dni: '5.320.119', birth_date: '1945-01-19', address: 'Av. Callao 1520, Piso 6', neighborhood: 'Recoleta', health_insurance: 'Galeno', plan_name: 'Plan Integral 40h', diagnoses: diags[3], allergies: 'Sin alergias conocidas', emergency_contact_name: 'Diego Pereyra', emergency_contact_phone: '+54 11 5554-3304', mobility_level: 'Asistida parcial', status: 'active' });
  const pBeatriz = addPatient({ full_name: 'Beatriz Medina', dni: '6.845.770', birth_date: '1940-05-30', address: 'Av. Corrientes 4180, Piso 3A', neighborhood: 'Almagro', health_insurance: 'OSDE', plan_name: 'Plan Full 48h', diagnoses: diags[4], allergies: 'Sulfa', emergency_contact_name: 'Carolina Medina', emergency_contact_phone: '+54 11 5554-4405', mobility_level: 'Silla de ruedas / traslados', status: 'active' });
  const pHector = addPatient({ full_name: 'Héctor Castro', dni: '4.991.203', birth_date: '1939-09-14', address: 'Av. Congreso 2890, Piso 1B', neighborhood: 'Núñez', health_insurance: 'Omint', plan_name: 'Plan Integral 40h', diagnoses: diags[5], allergies: 'Sin alergias conocidas', emergency_contact_name: 'Silvia Castro', emergency_contact_phone: '+54 11 5554-5506', mobility_level: 'Asistida parcial', status: 'active' });

  const patIds = [pElena, pRoberto, pMarta, pCarlos, pBeatriz, pHector];
  for (let i = 7; i <= 40; i++) {
    const fname = i % 2 === 0 ? namesF[i % namesF.length] : namesM[i % namesM.length];
    const lname = lasts[(i * 5) % lasts.length];
    const hood = hoods[i % hoods.length];
    const birthYear = 1936 + (i % 12);
    patIds.push(
      addPatient({
        full_name: `${fname} ${lname}`,
        dni: `${4 + (i % 4)}.${String(100 + i * 19).padStart(3, '0')}.${String(120 + i * 13).padStart(3, '0')}`,
        birth_date: `${birthYear}-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 27) + 1).padStart(2, '0')}`,
        address: `Calle ${hood} ${1000 + i * 45}`,
        neighborhood: hood,
        health_insurance: osList[i % osList.length],
        plan_name: i % 3 === 0 ? 'Plan Full 48h' : i % 3 === 1 ? 'Plan Integral 40h' : 'Plan Día 24h',
        diagnoses: diags[i % diags.length],
        allergies: i % 5 === 0 ? 'Penicilina' : 'Sin alergias conocidas',
        emergency_contact_name: `Familiar de ${lname}`,
        emergency_contact_phone: `+54 11 56${String(10000 + i * 97).padStart(6, '0')}`,
        mobility_level: i % 4 === 0 ? 'Independiente supervisada' : i % 4 === 1 ? 'Asistida con bastón' : i % 4 === 2 ? 'Andador asistido' : 'Asistida parcial',
        status: i === 39 ? 'paused' : 'active',
      })
    );
  }

  // 5) Assignments (RBAC)
  let aid = 1;
  const assign = (patient_id: number, user_id: number, assignment_role: AssignmentRow['assignment_role'], relationship: string | null = null, is_primary = false) => {
    const exists = db.patient_assignments.some(
      (a) => a.patient_id === patient_id && a.user_id === user_id && a.assignment_role === assignment_role
    );
    if (!exists) {
      db.patient_assignments.push({ id: aid++, patient_id, user_id, assignment_role, relationship, is_primary, created_at: now });
    }
  };
  assign(pElena, cgDemoId, 'caregiver', null, true);
  assign(pElena, famDemoId, 'family', 'Hijo', true);
  assign(pElena, docDemoId, 'doctor', null, true);
  assign(pElena, kinDemoId, 'kinesiologist', null, true);
  assign(pRoberto, cgDemoId, 'caregiver', null, true);
  assign(pRoberto, docDemoId, 'doctor', null, true);
  assign(pRoberto, kinDemoId, 'kinesiologist', null, true);
  assign(pMarta, docDemoId, 'doctor', null, true);
  assign(pCarlos, kinDemoId, 'kinesiologist', null, true);
  patIds.forEach((p, idx) => {
    assign(p, cgIds[(idx * 2) % cgIds.length], 'caregiver', null, false);
    assign(p, docIds[idx % docIds.length], 'doctor', null, false);
  });

  // 6) Shifts
  let sid = 1;
  const addShift = (s: Omit<ShiftRow, 'id' | 'created_at'>) => db.shifts.push({ ...s, id: sid++, created_at: now });
  addShift({ patient_id: pElena, professional_id: cgDemoId, shift_type: 'caregiver', start_time: isoOffset(-1 * H), end_time: isoOffset(5 * H), status: 'scheduled', notes: 'Guardia mañana: control de PA y caminata corta.' });
  addShift({ patient_id: pRoberto, professional_id: cgDemoId, shift_type: 'caregiver', start_time: isoOffset(D + 2 * H), end_time: isoOffset(D + 8 * H), status: 'scheduled', notes: 'Guardia diurna habitual.' });
  addShift({ patient_id: pElena, professional_id: cgDemoId, shift_type: 'caregiver', start_time: isoOffset(-D - 4 * H), end_time: isoOffset(-D + 2 * H), status: 'completed', notes: 'Turno completado sin novedades.' });
  addShift({ patient_id: pElena, professional_id: docDemoId, shift_type: 'medical_visit', start_time: isoOffset(3 * H), end_time: isoOffset(4 * H), status: 'scheduled', notes: 'Control de presión arterial por alerta reciente.' });
  addShift({ patient_id: pRoberto, professional_id: docDemoId, shift_type: 'medical_visit', start_time: isoOffset(D + 4 * H), end_time: isoOffset(D + 5 * H), status: 'scheduled', notes: 'Seguimiento post-fractura de cadera.' });
  addShift({ patient_id: pMarta, professional_id: docDemoId, shift_type: 'medical_visit', start_time: isoOffset(2 * D + 2 * H), end_time: isoOffset(2 * D + 3 * H), status: 'scheduled', notes: 'Evaluación clínica mensual.' });
  addShift({ patient_id: pElena, professional_id: kinDemoId, shift_type: 'kinesiology', start_time: isoOffset(5 * H), end_time: isoOffset(6 * H), status: 'scheduled', notes: 'Sesión de movilidad y equilibrio.' });
  addShift({ patient_id: pRoberto, professional_id: kinDemoId, shift_type: 'kinesiology', start_time: isoOffset(D + 6 * H), end_time: isoOffset(D + 7 * H), status: 'scheduled', notes: 'Marcha con andador y fortalecimiento.' });
  addShift({ patient_id: pCarlos, professional_id: kinDemoId, shift_type: 'kinesiology', start_time: isoOffset(-D - 3 * H), end_time: isoOffset(-D - 2 * H), status: 'completed', notes: 'Kinesiología respiratoria.' });

  // 7) 14 days of vital signs + active alert for Elena
  let vid = 1;
  for (let day = 13; day >= 1; day--) {
    db.vital_signs.push({
      id: vid++, patient_id: pElena, recorded_by: cgDemoId, recorded_at: isoOffset(-day * D),
      systolic: 124 + (day % 12), diastolic: 76 + (day % 7), heart_rate: 70 + (day % 9),
      temperature: Number((36.3 + (day % 4) * 0.1).toFixed(1)), oxygen_sat: 96 + (day % 3),
      glucose: 102 + ((day * 2) % 18), is_alert: false, alert_reason: null, notes: 'Control diario matinal',
    });
    db.vital_signs.push({
      id: vid++, patient_id: pRoberto, recorded_by: cgDemoId, recorded_at: isoOffset(-day * D),
      systolic: 128 + (day % 10), diastolic: 78 + (day % 6), heart_rate: 74 + (day % 8),
      temperature: Number((36.4 + (day % 3) * 0.1).toFixed(1)), oxygen_sat: 95 + (day % 3),
      glucose: 118 + ((day * 3) % 25), is_alert: false, alert_reason: null, notes: 'Control vespertino',
    });
  }
  db.vital_signs.push({
    id: vid++, patient_id: pElena, recorded_by: cgDemoId, recorded_at: isoOffset(-25 * 60000),
    systolic: 158, diastolic: 94, heart_rate: 86, temperature: 36.7, oxygen_sat: 96, glucose: 114,
    is_alert: true, alert_reason: 'Presión arterial elevada (158/94 mmHg)',
    notes: 'Se repitió la toma tras 10 minutos de reposo. Se notificó al Dr. Quiroga.',
  });

  // 8) Clinical notes
  db.clinical_notes = [
    { id: 1, patient_id: pElena, author_id: cgDemoId, note_type: 'caregiver_daily', title: 'Evolución diaria de cuidado', summary: 'Buen ánimo durante toda la mañana. Desayuno y almuerzo completos, hidratación adecuada. Se administró Losartán 50 mg en horario.', details: { estado_animo: 'Tranquila y animada', alimentacion: 'Completa', hidratacion: '1.5 L', higiene: 'Realizada', medicacion_administrada: 'Sí' }, created_at: isoOffset(-3 * H) },
    { id: 2, patient_id: pElena, author_id: docDemoId, note_type: 'medical', title: 'Control clínico mensual', summary: 'Paciente estable, buen estado general. Continuar esquema antihipertensivo actual y control domiciliario de presión arterial 2 veces por día.', details: { motivo: 'Control mensual', examen_fisico: 'Lúcida, orientada, murmullo vesicular conservado', diagnostico: 'HTA controlada' }, created_at: isoOffset(-3 * D) },
    { id: 3, patient_id: pElena, author_id: kinDemoId, note_type: 'kinesiology', title: 'Sesión: Kinesiología motora', summary: 'Excelente tolerancia a ejercicios de equilibrio estático y caminata asistida de 15 minutos con bastón. Sin disnea ni mareos.', details: { tipo_terapia: 'Kinesiología motora', duracion_min: 45, dolor_eva: 2, progreso_movilidad: 'Mejoría leve', ejercicios: 'Bipedestación, equilibrio, marcha asistida' }, created_at: isoOffset(-2 * D) },
    { id: 4, patient_id: pRoberto, author_id: kinDemoId, note_type: 'kinesiology', title: 'Sesión: Reeducación de marcha', summary: 'Avance sostenido en descarga de peso sobre cadera derecha. Dolor referido EVA 3/10 al iniciar, cede a 1/10 al finalizar.', details: { tipo_terapia: 'Reeducación de marcha', duracion_min: 50, dolor_eva: 3, progreso_movilidad: 'Excelente progreso', ejercicios: 'Fortalecimiento cuádriceps y marcha con andador' }, created_at: isoOffset(-1 * D) },
  ];

  // 9) Medical orders
  db.medical_orders = [
    { id: 1, patient_id: pElena, doctor_id: docDemoId, category: 'medication', title: 'Losartán 50 mg', dosage: '1 comprimido', schedule: '08:00 hs', instructions: 'Administrar con vaso de agua antes del desayuno. Registrar presión previa.', status: 'active', created_at: now },
    { id: 2, patient_id: pElena, doctor_id: docDemoId, category: 'care', title: 'Control de presión arterial', dosage: '2 tomas diarias', schedule: '08:00 y 20:00 hs', instructions: 'En reposo 10 min previos. Avisar si sistólica >= 145 mmHg.', status: 'active', created_at: now },
    { id: 3, patient_id: pElena, doctor_id: docDemoId, category: 'diet', title: 'Dieta hiposódica', dosage: 'Sin sal agregada', schedule: 'Todas las comidas', instructions: 'Priorizar hidratación 1.5 L/día y verduras frescas.', status: 'active', created_at: now },
    { id: 4, patient_id: pRoberto, doctor_id: docDemoId, category: 'medication', title: 'Metformina 850 mg', dosage: '1 comprimido', schedule: 'Con almuerzo y cena', instructions: 'No saltear comidas. Controlar glucemia si refiere mareos.', status: 'active', created_at: now },
  ];

  // 10) Documents
  db.medical_documents = [
    { id: 1, patient_id: pElena, uploaded_by: docDemoId, doc_type: 'prescription', title: 'Receta Losartán 50 mg x 30 comp.', issued_date: dateOffset(-10), summary: 'Prescripción mensual renovada para control de hipertensión arterial.', content_body: 'Rp/\nLosartán potásico 50 mg — 1 caja por 30 comprimidos.\nIndicación: 1 comprimido vía oral cada mañana (08:00 hs).\n\nDiagnóstico: I10 Hipertensión esencial primaria.\nFirma: Dr. Alejandro Quiroga — MN 142.890', created_at: now },
    { id: 2, patient_id: pElena, uploaded_by: docDemoId, doc_type: 'study', title: 'Laboratorio de control trimestral', issued_date: dateOffset(-21), summary: 'Hemograma normal, función renal conservada, ionograma en parámetros esperados.', content_body: 'RESUMEN DE LABORATORIO:\n- Hemoglobina: 13.1 g/dL (Normal)\n- Glucemia en ayunas: 102 mg/dL (Normal)\n- Creatinina: 0.9 mg/dL (Normal)\n- Sodio / Potasio: 140 / 4.2 mEq/L (Normal)\n- Colesterol total: 184 mg/dL\n\nConclusión: Parámetros estables, continuar seguimiento habitual.', created_at: now },
  ];

  // 11) Contracts & Invoices
  db.contracts = [
    { id: 1, patient_id: pElena, family_user_id: famDemoId, contract_number: 'CS-2026-0014', plan_name: 'Plan Integral 40h (Lunes a Viernes)', hours_per_week: 40, monthly_fee: 485000, start_date: dateOffset(-180), end_date: dateOffset(185), status: 'active', terms_summary: 'El presente contrato cubre la prestación de cuidado domiciliario integral de adultos mayores (40 horas semanales), coordinación de equipo interdisciplinario (médico geriatra y kinesiólogo) y acceso digital a evoluciones, signos vitales y documentación mediante la plataforma Clan Salud.', created_at: now },
  ];

  db.invoices = [
    { id: 1, contract_id: 1, patient_id: pElena, invoice_number: 'FC-A-0001-00104', billing_period: 'Septiembre 2026', issue_date: '2026-09-01', due_date: '2026-09-10', amount: 460000, status: 'paid', paid_at: isoOffset(-95 * D), payment_method: 'Transferencia bancaria', items: [{ description: 'Plan Integral 40h - Septiembre 2026', quantity: 1, unit_price: 460000, total: 460000 }], created_at: now },
    { id: 2, contract_id: 1, patient_id: pElena, invoice_number: 'FC-A-0001-00138', billing_period: 'Octubre 2026', issue_date: '2026-10-01', due_date: '2026-10-10', amount: 460000, status: 'paid', paid_at: isoOffset(-64 * D), payment_method: 'Débito automático', items: [{ description: 'Plan Integral 40h - Octubre 2026', quantity: 1, unit_price: 460000, total: 460000 }], created_at: now },
    { id: 3, contract_id: 1, patient_id: pElena, invoice_number: 'FC-A-0001-00172', billing_period: 'Noviembre 2026', issue_date: '2026-11-01', due_date: '2026-11-10', amount: 485000, status: 'overdue', paid_at: null, payment_method: null, items: [{ description: 'Plan Integral 40h - Noviembre 2026', quantity: 1, unit_price: 485000, total: 485000 }], created_at: now },
    { id: 4, contract_id: 1, patient_id: pElena, invoice_number: 'FC-A-0001-00205', billing_period: 'Diciembre 2026', issue_date: '2026-12-01', due_date: '2026-12-28', amount: 485000, status: 'pending', paid_at: null, payment_method: null, items: [{ description: 'Plan Integral 40h - Diciembre 2026', quantity: 1, unit_price: 485000, total: 485000 }], created_at: now },
    { id: 5, contract_id: null, patient_id: pRoberto, invoice_number: 'FC-A-0001-00206', billing_period: 'Diciembre 2026', issue_date: '2026-12-01', due_date: '2026-12-10', amount: 690000, status: 'paid', paid_at: isoOffset(-10 * D), payment_method: 'Transferencia bancaria', items: [{ description: 'Plan Full 24/7 - Diciembre 2026', quantity: 1, unit_price: 690000, total: 690000 }], created_at: now },
    { id: 6, contract_id: null, patient_id: pMarta, invoice_number: 'FC-A-0001-00207', billing_period: 'Diciembre 2026', issue_date: '2026-12-01', due_date: '2026-12-15', amount: 390000, status: 'paid', paid_at: isoOffset(-5 * D), payment_method: 'OS / Copago', items: [{ description: 'Plan Día 30h - Diciembre 2026', quantity: 1, unit_price: 390000, total: 390000 }], created_at: now },
  ];

  // 12) Notifications & Audit logs
  db.notifications = [
    { id: 1, recipient_user_id: null, recipient_role: 'admin', patient_id: pElena, severity: 'warning', title: 'Presión arterial elevada', message: 'Elena Rodríguez registró 158/94 mmHg en el control de hace 25 min.', is_read: false, created_by: cgDemoId, created_at: isoOffset(-25 * 60000) },
    { id: 2, recipient_user_id: docDemoId, recipient_role: 'doctor', patient_id: pElena, severity: 'warning', title: 'Alerta de signos vitales', message: 'Elena Rodríguez: Presión arterial elevada (158/94 mmHg).', is_read: false, created_by: cgDemoId, created_at: isoOffset(-25 * 60000) },
    { id: 3, recipient_user_id: null, recipient_role: 'caregiver', patient_id: null, severity: 'info', title: 'Actualización de protocolo', message: 'Recordar completar la evolución diaria y check-out antes de finalizar cada guardia.', is_read: false, created_by: adminId, created_at: isoOffset(-2 * H) },
    { id: 4, recipient_user_id: famDemoId, recipient_role: 'family', patient_id: pElena, severity: 'info', title: 'Nueva receta disponible', message: 'El Dr. Alejandro Quiroga subió la receta mensual de Losartán 50 mg.', is_read: false, created_by: docDemoId, created_at: isoOffset(-5 * H) },
  ];

  db.audit_logs = [
    { id: 1, user_id: cgDemoId, user_name: 'Sofía Benítez', user_role: 'caregiver', action: 'CREATE_VITAL', entity_type: 'vital_signs', entity_id: String(pElena), details: 'Registro de PA 158/94 mmHg (alerta disparada) para Elena Rodríguez', created_at: isoOffset(-25 * 60000) },
    { id: 2, user_id: docDemoId, user_name: 'Dr. Alejandro Quiroga', user_role: 'doctor', action: 'CREATE_DOCUMENT', entity_type: 'medical_documents', entity_id: String(pElena), details: 'Carga de receta mensual Losartán 50 mg', created_at: isoOffset(-5 * H) },
    { id: 3, user_id: kinDemoId, user_name: 'Lic. Lucas Herrera', user_role: 'kinesiologist', action: 'CREATE_NOTE', entity_type: 'clinical_notes', entity_id: String(pRoberto), details: 'Registro de sesión de reeducación de marcha (EVA 3/10)', created_at: isoOffset(-1 * D) },
    { id: 4, user_id: adminId, user_name: 'Lic. Valeria Morales', user_role: 'admin', action: 'SEED_DEMO', entity_type: 'system', entity_id: null, details: 'Inicialización de demo Clan Salud: 40 pacientes y 90 cuidadores.', created_at: isoOffset(-2 * D) },
  ];

  db.nextIds = {
    users: uid,
    patients: pid,
    patient_assignments: aid,
    shifts: sid,
    attendance_logs: 1,
    vital_signs: vid,
    clinical_notes: 5,
    medical_orders: 5,
    medical_documents: 3,
    contracts: 2,
    invoices: 7,
    notifications: 5,
    audit_logs: 5,
  };

  return db;
}
