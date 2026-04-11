export const DOCTOR_QUEUE_V1 = true;

export interface PatientVitals {
  bp: string;
  hr: string;
  temp: string;
  spo2: string;
}

export interface QueuePatientDetails {
  dateOfBirth?: string;
  gender?: string;
  relationshipToUser?: string;
}

export interface DoctorQueueEntry {
  id: string; // queue entry id
  patient_id: string; 
  queue_number: string;
  queue_type: string; // e.g. walk-in, scheduled
  patient_name: string;
  status: 'WAITING' | 'ARRIVED' | 'CALLING' | 'SERVING' | 'DONE' | 'SKIPPED' | 'CANCELLED' | 'NO_SHOW';
  reason_for_visit: string;
  check_in_time: string;
  consultation_start_time?: string;
  vitals?: PatientVitals;
  patient?: QueuePatientDetails;
}

export interface DoctorQueueStats {
  all: number;
  active: number;
  serving: number;
  done: number;
}
