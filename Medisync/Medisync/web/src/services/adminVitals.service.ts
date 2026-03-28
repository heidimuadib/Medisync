import api from './api';

export interface AdminVitalsPatient {
  id: string;
  first_name: string;
  middle_name?: string | null;
  last_name: string;
  email?: string | null;
  relationship_to_user?: string | null;
  primary_first_name?: string | null;
  primary_last_name?: string | null;
  primary_email?: string | null;
  user_id?: string | null;
}

export interface AdminVitalsPatientsResponse {
  patients: AdminVitalsPatient[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface AdminPatientVital {
  id: string;
  patient_id: string;
  recorded_at: string | null;
  created_at: string;
  updated_at: string;
  recorded_by_first_name?: string | null;
  recorded_by_last_name?: string | null;
  recorded_by_role?: string | null;
  weight_kg?: number | null;
  height_cm?: number | null;
  systolic_bp?: number | null;
  diastolic_bp?: number | null;
  temperature_c?: number | null;
  heart_rate_bpm?: number | null;
  respiratory_rate_bpm?: number | null;
  oxygen_saturation_pct?: number | null;
  pain_scale?: number | null;
  blood_glucose?: number | null;
  notes?: string | null;
}

export interface AdminVitalsHistoryResponse {
  vitals: AdminPatientVital[];
}

export type AdminVitalsPayload = {
  weight_kg?: number | null;
  height_cm?: number | null;
  systolic_bp?: number | null;
  diastolic_bp?: number | null;
  temperature_c?: number | null;
  heart_rate_bpm?: number | null;
  respiratory_rate_bpm?: number | null;
  oxygen_saturation_pct?: number | null;
  pain_scale?: number | null;
  blood_glucose?: number | null;
  notes?: string | null;
};

export const fetchAdminVitalsPatients = async (search?: string) => {
  const params: Record<string, string> = { page: '1', limit: '100' };
  if (search && search.trim()) {
    params.search = search.trim();
  }
  const { data } = await api.get<AdminVitalsPatientsResponse>('/staff/patients', { params });
  return data;
};

export const fetchAdminPatientVitalsHistory = async (patientId: string) => {
  const { data } = await api.get<AdminVitalsHistoryResponse>(`/staff/patients/${patientId}/vitals`);
  return data;
};

export const createAdminPatientVitals = async (patientId: string, payload: AdminVitalsPayload) => {
  const { data } = await api.post(`/staff/patients/${patientId}/vitals`, payload);
  return data;
};
