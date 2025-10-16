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

export const fetchPatientActivity = async () => {
  const headers = await getAuthHeaders();
  const response = await axios.get(getApiUrl('/patient/activity'), headers);
  return response.data;
};

export const fetchPatientHealthTips = async () => {
  const headers = await getAuthHeaders();
  const response = await axios.get(getApiUrl('/patient/health-tips'), headers);
  return response.data;
};

export const fetchPatientAppointments = async () => {
  const headers = await getAuthHeaders();
  const response = await axios.get(getApiUrl('/patient/appointments'), headers);
  return response.data;
};

export const bookAppointment = async (params: {
  doctorUserId: string;
  appointmentDate: string; // YYYY-MM-DD
  appointmentTime: string; // HH:mm
  reasonForVisit?: string;
}) => {
  const headers = await getAuthHeaders();
  const response = await axios.post(getApiUrl('/patient/appointments'), params, headers);
  return response.data;
};

export const cancelAppointment = async (appointmentId: string) => {
  const headers = await getAuthHeaders();
  const response = await axios.delete(getApiUrl(`/patient/appointments/${appointmentId}`), headers);
  return response.data;
};

export const fetchDoctors = async () => {
  const headers = await getAuthHeaders();
  const response = await axios.get(getApiUrl('/patient/doctors'), headers);
  console.log('fetchDoctors: Raw response:', response.data);
  // Backend returns { doctors: [...] }, extract the doctors array
  const doctors = response.data.doctors || [];
  console.log('fetchDoctors: Extracted doctors:', doctors);
  return doctors;
};

// Fetch a doctor's appointments for a specific date (YYYY-MM-DD)
// Used to derive availability/time slots client-side when a dedicated availability API is not present
export const fetchDoctorAppointmentsForDate = async (
  doctorUserId: string,
  date: string
) => {
  const headers = await getAuthHeaders();
  const params = { doctorUserId, date } as any;
  const response = await axios.get(getApiUrl('/doctor/appointments'), { ...headers, params });
  return response.data;
};

export const fetchPatientWalkInHistory = async () => {
  const headers = await getAuthHeaders();
  const response = await axios.get(getApiUrl('/queue/patient/walk-in-history'), headers);
  return response.data;
};

// --- Queue (Patient) ---
export const patientCheckInToAppointment = async (appointmentId: string) => {
  const headers = await getAuthHeaders();
  const response = await axios.post(getApiUrl(`/queue/patient/check-in`), { appointmentId }, headers);
  return response.data;
};

export const patientJoinWalkInQueue = async (doctorUserId: string, reasonForVisit?: string) => {
  const headers = await getAuthHeaders();
  const response = await axios.post(getApiUrl(`/queue/patient/walk-in`), { doctorUserId, reasonForVisit }, headers);
  return response.data;
};

export const getPatientQueueStatus = async () => {
  const headers = await getAuthHeaders();
  const response = await axios.get(getApiUrl(`/queue/patient/status`), headers);
  return response.data;
};

export const getPatientQueueList = async () => {
  const headers = await getAuthHeaders();
  const response = await axios.get(getApiUrl(`/queue/patient/queue-list`), headers);
  return response.data;
};

export const getDoctorQueueForPatients = async (doctorId: string) => {
  const headers = await getAuthHeaders();
  const response = await axios.get(getApiUrl(`/queue/doctor/${doctorId}/queue-for-patients`), headers);
  return response.data;
};

export const patientLeaveQueue = async () => {
  const headers = await getAuthHeaders();
  const response = await axios.post(getApiUrl(`/queue/patient/leave`), {}, headers);
  return response.data;
};
