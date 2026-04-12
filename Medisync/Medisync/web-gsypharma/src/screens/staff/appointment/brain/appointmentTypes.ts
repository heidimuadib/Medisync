export interface Appointment {
  id: string;
  appointment_date: string;
  status: string;
  reason_for_visit: string;
  created_at: string;
  patient_id: string;
  patient_first_name: string;
  patient_middle_name?: string;
  patient_last_name: string;
  patient_phone?: string;
  patient_date_of_birth?: string;
  patient_gender?: string;
  patient_address?: string;
  patient_email?: string;
  patient_email_direct?: string;
  patient_relationship_to_user?: string;
  doctor_first_name: string;
  doctor_middle_name?: string;
  doctor_last_name: string;
  doctor_specialization?: string;
  primary_user_first_name?: string;
  primary_user_last_name?: string;
  primary_user_email?: string;
  primary_user_phone?: string;
}

export interface AppointmentStats {
  total: number;
  PENDING: number;
  APPROVED: number;
  COMPLETED: number;
  CANCELLED: number;
  NO_SHOW: number;
}

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export const YEARS = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - 2 + i);
