export interface Patient {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  dateOfBirth: string;
  gender: string;
  address: string;
  profilePictureUrl?: string;
  relationshipToUser?: string;
  userId?: string;
  primaryPatient?: {
    firstName?: string;
    lastName?: string;
    email?: string;
    phoneNumber?: string;
    address?: string;
    dateOfBirth?: string;
    gender?: string;
  };
  latestDiagnosis?: string;
  latestIcdCodes?: Array<{code: string, description: string}>;
}

export interface MedicalRecord {
  record_id: string;
  patient_id: string;
  doctor_id: string;
  appointment_id?: string;
  visit_date: string;
  chief_complaint?: string;
  
  // SOAP
  subjective?: string;
  objective?: string;
  assessment?: string;
  
  // Plan
  plan_diagnostics?: string;
  plan_medications?: string;
  plan_instructions?: string;
  plan_notes?: string;
  
  // Diagnosis
  diagnosis?: string; // Legacy
  diagnosis_icd_codes?: Array<{code: string, description: string}>;
  
  // Legacy
  treatment_prescription?: string;
  lab_requests?: string;
  notes?: string;
  
  // Metadata & Attachments
  document_url?: string;
  attachment_urls?: string[];
  vitals_id?: string;
  follow_up_date?: string;
  follow_up_appointment_id?: string;
  parent_record_id?: string;
  created_at: string;
  updated_at: string;
}

export interface MedicalRecordData {
  doctor_id: string;
  appointment_id?: string;
  visit_date: string;
  chief_complaint: string;
  subjective?: string;
  objective?: string;
  assessment?: string;
  plan_diagnostics?: string;
  plan_medications?: string;
  plan_instructions?: string;
  plan_notes?: string;
  diagnosis?: string;
  diagnosis_icd_codes?: Array<{code: string, description: string}>;
  treatment_prescription?: string;
  lab_requests?: string;
  notes?: string;
  vitals?: any;
  follow_up_date?: string;
  parent_record_id?: string;
}

