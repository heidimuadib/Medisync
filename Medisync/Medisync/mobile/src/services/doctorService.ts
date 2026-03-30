import axios from 'axios';

import { secureStorage } from '../utils/secureStorage';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { getApiUrl } from '../utils/networkConfig';

const expoHost = Constants?.expoConfig?.hostUri?.split(':')[0];

const getAuthHeaders = async () => {
  const token = await secureStorage.getItem('access_token');
  return {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };
};

export const fetchDashboardStats = async () => {
  const headers = await getAuthHeaders();
  const response = await axios.get(getApiUrl('/doctor/dashboard/stats'), headers);
  return response.data;
};

export const fetchDoctorAppointments = async () => {
  const headers = await getAuthHeaders();
  const response = await axios.get(getApiUrl('/doctor/appointments'), headers);
  return response.data;
};

export const fetchDoctorQueue = async (doctorId: string) => {
  const headers = await getAuthHeaders();
  const response = await axios.get(getApiUrl(`/queue/doctor/${doctorId}`), headers);
  // Map queue_type and patient_name for each item
  if (Array.isArray(response.data)) {
    return response.data.map((item: any) => ({
      ...item,
      queue_type: item.queue_type?.toLowerCase() || item.queueType || 'scheduled',
      patient_name: item.patient_name || item.patientName || 'Unknown Patient',
    }));
  }
  return response.data;
};

export const advanceDoctorQueue = async (doctorId: string) => {
  const headers = await getAuthHeaders();
  const response = await axios.post(getApiUrl(`/queue/doctor/${doctorId}/next`), {}, headers);
  return response.data;
};

export const markCurrentPatientAsFinished = async (doctorId: string) => {
  const headers = await getAuthHeaders();
  const response = await axios.post(getApiUrl(`/queue/doctor/${doctorId}/finish`), {}, headers);
  return response.data;
};

export const updateAppointmentStatus = async (appointmentId: string, status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW' | 'IN_PROGRESS') => {
  const headers = await getAuthHeaders();
  const response = await axios.patch(getApiUrl(`/doctor/appointments/${appointmentId}/status`), { status }, headers);
  return response.data;
};

export const fetchAllPatients = async (search?: string, page: number = 1, limit: number = 50) => {
  const headers = await getAuthHeaders();
  const params = new URLSearchParams();
  if (search) params.append('search', search);
  params.append('page', page.toString());
  params.append('limit', limit.toString());

  try {
    const response = await axios.get(getApiUrl(`/doctor/patients?${params.toString()}`), headers);
    return response.data;
  } catch (err: any) {
    const status = err?.response?.status;
    if (status === 403 || status === 404) {
      const fallback = await axios.get(getApiUrl(`/users/patients?${params.toString()}`), headers);
      return fallback.data;
    }
    throw err;
  }
};

export const fetchPatientAppointments = async (patientId: string) => {
  const headers = await getAuthHeaders();
  const response = await axios.get(getApiUrl(`/doctor/patients/${patientId}/appointments`), headers);
  return response.data;
};

export const fetchPatientMedicalRecords = async (patientId: string, page: number = 1, limit: number = 20) => {
  const headers = await getAuthHeaders();
  const params = new URLSearchParams();
  params.append('page', page.toString());
  params.append('limit', limit.toString());
  const response = await axios.get(getApiUrl(`/doctor/patients/${patientId}/medical-records?${params.toString()}`), headers);
  return response.data;
};

export const addPatientMedicalRecord = async (patientId: string, data: any) => {
  const token = await secureStorage.getItem('access_token');
  const formData = new FormData();
  
  // Append all top-level string/number fields
  Object.keys(data).forEach(key => {
    if (key === 'attachments' || key === 'vitals' || key === 'diagnosis_icd_codes') {
      // Handled separately below
    } else if (data[key] !== undefined && data[key] !== null) {
      formData.append(key, data[key].toString());
    }
  });

  // Handle JSON fields
  if (data.vitals) formData.append('vitals', JSON.stringify(data.vitals));
  if (data.diagnosis_icd_codes) formData.append('diagnosis_icd_codes', JSON.stringify(data.diagnosis_icd_codes));

  // Handle Multiple Attachments
  if (data.attachments && Array.isArray(data.attachments)) {
    for (const file of data.attachments) {
      if (Platform.OS === 'web' && file.uri) {
        try {
          const response = await fetch(file.uri);
          const blob = await response.blob();
          formData.append('attachments', blob, file.name || 'attachment.jpg');
        } catch (e) {
          console.error('Error converting file to blob:', e);
          formData.append('attachments', file.file || file.rawFile || file);
        }
      } else if (Platform.OS === 'web') {
        formData.append('attachments', file.file || file.rawFile || file);
      } else {
        // Native mobile implementation needs uri, type, and name
        formData.append('attachments', {
          uri: file.uri,
          type: file.mimeType || 'application/octet-stream',
          name: file.name
        } as any);
      }
    }
  }

  const endpoint = getApiUrl(`/doctor/patients/${patientId}/medical-records`);
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to add medical record: ${response.status} ${errorText}`);
  }

  return response.json();
};

export const updatePatientMedicalRecord = async (patientId: string, recordId: string, data: any) => {
  const token = await secureStorage.getItem('access_token');
  const formData = new FormData();

  Object.keys(data).forEach(key => {
    if (key === 'attachments' || key === 'diagnosis_icd_codes') {
      // Handled separately
    } else if (data[key] !== undefined && data[key] !== null) {
      formData.append(key, data[key].toString());
    }
  });

  if (data.diagnosis_icd_codes) formData.append('diagnosis_icd_codes', JSON.stringify(data.diagnosis_icd_codes));

  if (data.attachments && Array.isArray(data.attachments)) {
    for (const file of data.attachments) {
      if (Platform.OS === 'web' && file.uri) {
        try {
          const response = await fetch(file.uri);
          const blob = await response.blob();
          formData.append('attachments', blob, file.name || 'attachment.jpg');
        } catch (e) {
          console.error('Error converting file to blob:', e);
          formData.append('attachments', file.file || file.rawFile || file);
        }
      } else if (Platform.OS === 'web') {
        formData.append('attachments', file.file || file.rawFile || file);
      } else {
        formData.append('attachments', {
          uri: file.uri,
          type: file.mimeType || 'application/octet-stream',
          name: file.name
        } as any);
      }
    }
  }

  const endpoint = getApiUrl(`/doctor/patients/${patientId}/medical-records/${recordId}`);
  const response = await fetch(endpoint, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to update medical record: ${response.status} ${errorText}`);
  }

  return response.json();
};

export const searchICDCodes = async (query: string, limit?: number, offset?: number) => {
  const headers = await getAuthHeaders();
  let url = `/doctor/icd/search?q=${encodeURIComponent(query)}`;
  if (limit) url += `&limit=${limit}`;
  if (offset) url += `&offset=${offset}`;
  const response = await axios.get(getApiUrl(url), headers);
  return response.data;
};
