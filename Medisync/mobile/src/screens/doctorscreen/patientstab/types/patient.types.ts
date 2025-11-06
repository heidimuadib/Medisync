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
}

export interface MedicalRecord {
  record_id: string;
  patient_id: string;
  doctor_id: string;
  appointment_id?: string;
  visit_date: string;
  chief_complaint?: string;
  diagnosis?: string;
  treatment_prescription?: string;
  lab_requests?: string;
  notes?: string;
  document_url?: string;
  created_at: string;
  updated_at: string;
}

