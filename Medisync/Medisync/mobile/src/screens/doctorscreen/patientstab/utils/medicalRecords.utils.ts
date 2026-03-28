import type { MedicalRecord } from '../types/patient.types';

/**
 * Filters medical records based on search query
 */
export const filterMedicalRecords = (
  records: MedicalRecord[],
  searchQuery: string
): MedicalRecord[] => {
  if (!searchQuery.trim()) return records;
  
  const query = searchQuery.toLowerCase();
  return records.filter(record =>
    (record.chief_complaint || '').toLowerCase().includes(query) ||
    (record.diagnosis || '').toLowerCase().includes(query) ||
    (record.treatment_prescription || '').toLowerCase().includes(query) ||
    (record.notes || '').toLowerCase().includes(query)
  );
};

/**
 * Normalizes medical record data from backend response
 */
export const normalizeMedicalRecord = (record: any): MedicalRecord => {
  return {
    ...record, // Spread all properties from the backend
    record_id: record.record_id,
    patient_id: record.patient_id,
    doctor_id: record.doctor_id,
    appointment_id: record.appointment_id,
    visit_date: record.visit_date,
    visit_time: record.visit_time,
    chief_complaint: record.chief_complaint,
    
    // SOAP
    subjective: record.subjective,
    objective: record.objective,
    assessment: record.assessment,
    
    // Plan
    plan_diagnostics: record.plan_diagnostics,
    plan_medications: record.plan_medications,
    plan_instructions: record.plan_instructions,
    plan_notes: record.plan_notes,
    
    // Diagnosis & Vitals
    diagnosis: record.diagnosis, // Legacy
    diagnosis_icd_codes: record.diagnosis_icd_codes,
    vitals: record.vitals,
    vitals_id: record.vitals_id,
    
    // Legacy
    treatment_prescription: record.treatment_prescription,
    lab_requests: record.lab_requests,
    notes: record.notes,
    
    // Attachments
    document_url: record.document_url, // Legacy
    attachment_urls: record.attachment_urls,
    
    // Follow up
    follow_up_date: record.follow_up_date,
    follow_up_appointment_id: record.follow_up_appointment_id,
    
    // Metadata
    created_at: record.created_at,
    updated_at: record.updated_at,
  };
};

