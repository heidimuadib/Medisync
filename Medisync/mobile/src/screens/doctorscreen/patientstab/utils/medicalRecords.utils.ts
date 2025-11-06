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
    record_id: record.record_id,
    patient_id: record.patient_id,
    doctor_id: record.doctor_id,
    appointment_id: record.appointment_id,
    visit_date: record.visit_date,
    chief_complaint: record.chief_complaint,
    diagnosis: record.diagnosis,
    treatment_prescription: record.treatment_prescription,
    lab_requests: record.lab_requests,
    notes: record.notes,
    document_url: record.document_url,
    created_at: record.created_at,
    updated_at: record.updated_at,
  };
};

