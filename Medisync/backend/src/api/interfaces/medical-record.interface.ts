export interface MedicalRecord {
  record_id: string; // UUID
  patient_id: string; // UUID
  doctor_id: string; // UUID
  appointment_id?: string; // UUID, optional if tied to appointment
  visit_date: Date;
  chief_complaint?: string;
  diagnosis?: string;
  treatment_prescription?: string; // text or JSON if structured
  lab_requests?: string;
  notes?: string;
  document_url?: string; // URL to a stored document
  created_at: Date;
  updated_at: Date;
}

export interface CreateMedicalRecordRequest {
  patient_id: string;
  doctor_id: string;
  appointment_id?: string;
  visit_date?: Date;
  chief_complaint?: string;
  diagnosis?: string;
  treatment_prescription?: string;
  lab_requests?: string;
  notes?: string;
  document?: File; // For file uploads
}

export interface UpdateMedicalRecordRequest {
  chief_complaint?: string;
  diagnosis?: string;
  treatment_prescription?: string;
  lab_requests?: string;
  notes?: string;
  document?: File; // For file uploads
}
