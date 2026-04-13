export type ConsultationStatus = 'IN_PROGRESS' | 'COMPLETED' | 'DRAFT';

export interface ICDCode {
  code: string;
  description: string;
}

export interface Vitals {
  weight: string | number;
  height: string | number;
  bp: string;
  hr: string | number;
  rr: string | number;
  temp: string | number;
  spo2: string | number;
  o2?: string | number; // Added for VitalsPanel compatibility
}

export interface ConsultationState {
  // Medical Thread Context
  caseId?: string | number | null;
  caseTitle?: string;

  // Visit Info
  visitDate: string;
  visitTime: string;
  chiefComplaint: string;

  // Vitals & Measurements
  weight: string;
  height: string;
  bmi: string;
  sys: string;
  dia: string;
  hr: string;
  rr: string;
  temp: string;
  spo2: string;

  // Clinical (SOAP)
  subjective: string;
  objective: string;
  diagnosisICD: ICDCode[];
  assessmentNotes: string;

  // Plan & Management
  planDiagnostics: string;
  planMedications: string;
  planInstructions: string;

  // Follow-up
  followUpDate: string;
}

export interface PatientRecord {
  id: string;
  queueId?: string;
  name: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  bloodType: string;
  allergies: string[];
  contact: string;
  address: string;
}

export interface PastVisit {
  id: string;
  caseId: string | number;
  date: string;
  diagnosis: string;
  doctor: string;
  clinic?: string;
  notes?: string;
  soap?: {
    s?: string;
    o?: string;
    a?: string;
    p?: string;
    planDiagnostics?: string;
    planMedications?: string;
    planInstructions?: string;
  };
  followUpDate?: string;
  attachments?: string[];
  vitals?: any;
}

export interface MedicalCase {
  caseId: string | number;
  title: string;
  visits: PastVisit[];
  lastVisitDate: string;
}
