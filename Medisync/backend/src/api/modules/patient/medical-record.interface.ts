export interface MedicalRecord {
  record_id: string;
  patient_id: string;
  doctor_id: string;
  appointment_id?: string;
  visit_date: Date;
  chief_complaint?: string;
  diagnosis?: string;
  treatment_prescription?: string;
  lab_requests?: string;
  notes?: string;
  document_url?: string;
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
  document?: File;
}

export interface UpdateMedicalRecordRequest {
  chief_complaint?: string;
  diagnosis?: string;
  treatment_prescription?: string;
  lab_requests?: string;
  notes?: string;
  document?: File;
}


