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

export const fetchPatientMedicalRecords = async (patientId: string, page: number = 1, limit: number = 20) => {
  const headers = await getAuthHeaders();
  const params = new URLSearchParams();
  params.append('page', page.toString());
  params.append('limit', limit.toString());
  const response = await axios.get(getApiUrl(`/doctor/patients/${patientId}/medical-records?${params.toString()}`), headers);
  return response.data;
};

export const addPatientMedicalRecord = async (patientId: string, data: { 
  doctor_id: string;
  appointment_id?: string;
  visit_date?: string;
  chief_complaint?: string;
  diagnosis?: string;
  treatment_prescription?: string;
  lab_requests?: string;
  notes?: string;
  document?: any;
}) => {
  const headers = await getAuthHeaders();
  if (data.document) {
    const formData = new FormData();
    formData.append('doctor_id', data.doctor_id);
    if (data.appointment_id) formData.append('appointment_id', data.appointment_id);
    if (data.visit_date) formData.append('visit_date', data.visit_date);
    if (data.chief_complaint) formData.append('chief_complaint', data.chief_complaint);
    if (data.diagnosis) formData.append('diagnosis', data.diagnosis);
    if (data.treatment_prescription) formData.append('treatment_prescription', data.treatment_prescription);
    if (data.lab_requests) formData.append('lab_requests', data.lab_requests);
    if (data.notes) formData.append('notes', data.notes);
    formData.append('document', data.document);
    const response = await axios.post(getApiUrl(`/doctor/patients/${patientId}/medical-records`), formData, { ...headers, headers: { ...headers.headers, 'Content-Type': 'multipart/form-data' } });
    return response.data;
  } else {
    const response = await axios.post(getApiUrl(`/doctor/patients/${patientId}/medical-records`), {
      doctor_id: data.doctor_id,
      appointment_id: data.appointment_id,
      visit_date: data.visit_date,
      chief_complaint: data.chief_complaint || '',
      diagnosis: data.diagnosis || '',
      treatment_prescription: data.treatment_prescription || '',
      lab_requests: data.lab_requests || '',
      notes: data.notes || ''
    }, headers);
    return response.data;
  }
};

export const updatePatientMedicalRecord = async (patientId: string, recordId: string, data: {
  chief_complaint?: string;
  diagnosis?: string;
  treatment_prescription?: string;
  lab_requests?: string;
  notes?: string;
  document?: any;
}) => {
  const headers = await getAuthHeaders();
  if (data.document) {
    const formData = new FormData();
    if (data.chief_complaint) formData.append('chief_complaint', data.chief_complaint);
    if (data.diagnosis) formData.append('diagnosis', data.diagnosis);
    if (data.treatment_prescription) formData.append('treatment_prescription', data.treatment_prescription);
    if (data.lab_requests) formData.append('lab_requests', data.lab_requests);
    if (data.notes) formData.append('notes', data.notes);
    formData.append('document', data.document);
    const response = await axios.put(getApiUrl(`/doctor/patients/${patientId}/medical-records/${recordId}`), formData, { ...headers, headers: { ...headers.headers, 'Content-Type': 'multipart/form-data' } });
    return response.data;
  } else {
    const response = await axios.put(getApiUrl(`/doctor/patients/${patientId}/medical-records/${recordId}`), {
      chief_complaint: data.chief_complaint,
      diagnosis: data.diagnosis,
      treatment_prescription: data.treatment_prescription,
      lab_requests: data.lab_requests,
      notes: data.notes
    }, headers);
    return response.data;
  }
};
