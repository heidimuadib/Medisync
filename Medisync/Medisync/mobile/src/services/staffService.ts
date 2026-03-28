import axios from 'axios';
import { secureStorage } from '../utils/secureStorage';
import { getApiUrl } from '../utils/networkConfig';

const getAuthHeaders = async () => {
  const token = await secureStorage.getItem('access_token');
  return {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };
};

export type VitalsPayload = {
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

export const createPatientVitals = async (patientId: string, payload: VitalsPayload) => {
  const headers = await getAuthHeaders();
  const response = await axios.post(getApiUrl(`/staff/patients/${patientId}/vitals`), payload, headers);
  return response.data;
};

export const fetchLatestPatientVitals = async (patientId: string) => {
  const headers = await getAuthHeaders();
  const response = await axios.get(getApiUrl(`/staff/patients/${patientId}/vitals/latest`), headers);
  return response.data;
};

export const fetchPatientVitalsHistory = async (patientId: string) => {
  const headers = await getAuthHeaders();
  const response = await axios.get(getApiUrl(`/staff/patients/${patientId}/vitals`), headers);
  return response.data;
};

export const fetchStaffPatients = async (search?: string, page: number = 1, limit: number = 100) => {
  const headers = await getAuthHeaders();
  const params = new URLSearchParams();
  if (search) params.append('search', search);
  params.append('page', page.toString());
  params.append('limit', limit.toString());
  const response = await axios.get(getApiUrl(`/staff/patients?${params.toString()}`), headers);
  return response.data;
};
