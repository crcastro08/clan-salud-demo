export type UserRole = 'admin' | 'caregiver' | 'family' | 'doctor' | 'kinesiologist';

export interface User {
  id: number;
  email: string;
  full_name: string;
  role: UserRole;
  phone?: string | null;
  license_number?: string | null;
  specialty?: string | null;
  active: boolean;
  created_at?: string;
}

export interface Patient {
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
  created_at?: string;
  assignment_role?: string;
  relationship?: string | null;
  caregiver_count?: number;
  active_alerts?: number;
}

export interface PatientAssignment {
  id: number;
  patient_id: number;
  user_id: number;
  assignment_role: Exclude<UserRole, 'admin'>;
  relationship?: string | null;
  is_primary: boolean;
  full_name: string;
  email: string;
  phone?: string | null;
  license_number?: string | null;
  specialty?: string | null;
}

export interface Shift {
  id: number;
  patient_id: number;
  professional_id: number;
  shift_type: 'caregiver' | 'medical_visit' | 'kinesiology';
  start_time: string;
  end_time: string;
  status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
  notes?: string | null;
  patient_name?: string;
  patient_address?: string;
  patient_neighborhood?: string;
  professional_name?: string;
  professional_role?: UserRole;
  attendance_id?: number | null;
  attendance_status?: 'checked_in' | 'checked_out' | null;
  check_in_at?: string | null;
  check_out_at?: string | null;
}

export interface AttendanceLog {
  id: number;
  shift_id?: number | null;
  caregiver_id: number;
  patient_id: number;
  check_in_at: string;
  check_out_at?: string | null;
  check_in_lat?: number | null;
  check_in_lng?: number | null;
  check_in_address?: string | null;
  status: 'checked_in' | 'checked_out';
  notes?: string | null;
  patient_name?: string;
  caregiver_name?: string;
}

export interface VitalSign {
  id: number;
  patient_id: number;
  recorded_by: number;
  recorded_at: string;
  systolic: number;
  diastolic: number;
  heart_rate: number;
  temperature: number;
  oxygen_sat: number;
  glucose?: number | null;
  is_alert: boolean;
  alert_reason?: string | null;
  notes?: string | null;
  recorded_by_name?: string;
  patient_name?: string;
}

export interface ClinicalNote {
  id: number;
  patient_id: number;
  author_id: number;
  note_type: 'caregiver_daily' | 'medical' | 'kinesiology';
  title: string;
  summary: string;
  details: Record<string, any>;
  created_at: string;
  author_name?: string;
  author_role?: UserRole;
  patient_name?: string;
}

export interface MedicalOrder {
  id: number;
  patient_id: number;
  doctor_id: number;
  category: 'medication' | 'care' | 'diet' | 'therapy';
  title: string;
  dosage?: string | null;
  schedule?: string | null;
  instructions: string;
  status: 'active' | 'suspended' | 'completed';
  created_at: string;
  doctor_name?: string;
  doctor_license?: string | null;
  patient_name?: string;
}

export interface MedicalDocument {
  id: number;
  patient_id: number;
  uploaded_by: number;
  doc_type: 'study' | 'prescription' | 'certificate' | 'epicrisis';
  title: string;
  issued_date: string;
  summary: string;
  content_body: string;
  created_at: string;
  uploaded_by_name?: string;
  patient_name?: string;
}

export interface Contract {
  id: number;
  patient_id: number;
  family_user_id?: number | null;
  contract_number: string;
  plan_name: string;
  hours_per_week: number;
  monthly_fee: number;
  start_date: string;
  end_date: string;
  status: 'active' | 'renewal_pending' | 'ended';
  terms_summary: string;
  patient_name?: string;
  family_name?: string;
}

export interface InvoiceItem {
  description: string;
  quantity: number;
  unit_price: number;
  total: number;
}

export interface Invoice {
  id: number;
  contract_id?: number | null;
  patient_id: number;
  invoice_number: string;
  billing_period: string;
  issue_date: string;
  due_date: string;
  amount: number;
  status: 'paid' | 'pending' | 'overdue';
  paid_at?: string | null;
  payment_method?: string | null;
  items: InvoiceItem[];
  patient_name?: string;
  health_insurance?: string;
  contract_number?: string;
}

export interface NotificationItem {
  id: number;
  recipient_user_id?: number | null;
  recipient_role?: UserRole | null;
  patient_id?: number | null;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  message: string;
  is_read: boolean;
  created_by?: number | null;
  created_at: string;
  patient_name?: string;
  created_by_name?: string;
}

export interface AuditLog {
  id: number;
  user_id?: number | null;
  user_name: string;
  user_role: string;
  action: string;
  entity_type: string;
  entity_id?: string | null;
  details?: string | null;
  created_at: string;
}

export interface DashboardData {
  role: UserRole;
  stats: Record<string, number>;
  patients_count?: number;
  recent_alerts?: NotificationItem[];
  today_shifts?: Shift[];
  billing_chart?: Array<{ period: string; paid: number; pending: number; overdue: number }>;
  recent_activity?: AuditLog[];
}

export interface PatientDetailResponse {
  patient: Patient;
  assignments: PatientAssignment[];
  vitals: VitalSign[];
  notes: ClinicalNote[];
  orders: MedicalOrder[];
  documents: MedicalDocument[];
  shifts: Shift[];
  contracts: Contract[];
  invoices: Invoice[];
}
