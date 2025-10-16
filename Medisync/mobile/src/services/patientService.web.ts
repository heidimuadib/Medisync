import axios from 'axios';
import { getApiUrl } from '../utils/networkConfig';

// Use dynamic API URL for web

const getAuthHeaders = async () => {
  const token = localStorage.getItem('access_token');
  console.log('Getting auth headers, token:', token ? 'exists' : 'missing');
  
  if (!token) {
    throw new Error('No access token found. Please log in again.');
  }
  
  return {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };
};

const handleApiError = (error: any) => {
  if (error.response?.status === 401) {
    // Clear invalid token and redirect to login
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    window.location.href = '/login';
    throw new Error('Session expired. Please log in again.');
  }
  throw error;
};

export const fetchPatientActivity = async () => {
  try {
    console.log('Fetching patient activity from:', getApiUrl('/patient/activity'));
    const headers = await getAuthHeaders();
    const response = await axios.get(getApiUrl('/patient/activity'), headers);
    console.log('Patient activity response:', response.data);
    return response.data;
  } catch (error) {
    console.error('Error fetching patient activity:', error);
    handleApiError(error);
  }
};

export const fetchPatientHealthTips = async () => {
  try {
    const headers = await getAuthHeaders();
    const response = await axios.get(getApiUrl('/patient/health-tips'), headers);
    return response.data;
  } catch (error) {
    console.error('Error fetching health tips:', error);
    handleApiError(error);
  }
};

export const fetchPatientAppointments = async () => {
  try {
    const headers = await getAuthHeaders();
    const response = await axios.get(getApiUrl('/patient/appointments'), headers);
    return response.data;
  } catch (error) {
    console.error('Error fetching appointments:', error);
    handleApiError(error);
  }
};

export const bookAppointment = async (params: {
  doctorUserId: string;
  appointmentDate: string; // YYYY-MM-DD
  appointmentTime: string; // HH:mm
  reasonForVisit?: string;
}) => {
  try {
    const headers = await getAuthHeaders();
    const response = await axios.post(getApiUrl('/patient/appointments'), params, headers);
    return response.data;
  } catch (error) {
    console.error('Error booking appointment:', error);
    handleApiError(error);
  }
};

export const cancelAppointment = async (appointmentId: string) => {
  try {
    const headers = await getAuthHeaders();
    const response = await axios.delete(getApiUrl(`/patient/appointments/${appointmentId}`), headers);
    return response.data;
  } catch (error) {
    console.error('Error canceling appointment:', error);
    handleApiError(error);
  }
};

export const fetchDoctors = async () => {
  try {
    const headers = await getAuthHeaders();
    const response = await axios.get(getApiUrl('/patient/doctors'), headers);
    console.log('fetchDoctors (web): Raw response:', response.data);
    // Backend returns { doctors: [...] }, extract the doctors array
    const doctors = response.data.doctors || [];
    console.log('fetchDoctors (web): Extracted doctors:', doctors);
    return doctors;
  } catch (error) {
    console.error('Error fetching doctors:', error);
    handleApiError(error);
  }
};

// Fetch a doctor's appointments for a specific date (YYYY-MM-DD)
export const fetchDoctorAppointmentsForDate = async (
  doctorUserId: string,
  date: string
) => {
  try {
    const headers = await getAuthHeaders();
    const params = { doctorUserId, date } as any;
    const response = await axios.get(getApiUrl('/doctor/appointments'), { ...headers, params });
    return response.data;
  } catch (error) {
    console.error('Error fetching doctor appointments for date:', error);
    handleApiError(error);
  }
};

export const fetchPatientWalkInHistory = async () => {
  try {
    const headers = await getAuthHeaders();
    const response = await axios.get(getApiUrl('/queue/patient/walk-in-history'), headers);
    return response.data;
  } catch (error) {
    console.error('Error fetching walk-in history:', error);
    handleApiError(error);
  }
};

// --- Queue (Patient) ---
export const patientCheckInToAppointment = async (appointmentId: string) => {
  try {
    const headers = await getAuthHeaders();
    const response = await axios.post(getApiUrl(`/queue/patient/check-in`), { appointmentId }, headers);
    return response.data;
  } catch (error) {
    console.error('Error patient check-in:', error);
    handleApiError(error);
  }
};

export const patientJoinWalkInQueue = async (doctorUserId: string, reasonForVisit?: string) => {
  try {
    const headers = await getAuthHeaders();
    const response = await axios.post(getApiUrl(`/queue/patient/walk-in`), { doctorUserId, reasonForVisit }, headers);
    return response.data;
  } catch (error) {
    console.error('Error patient walk-in:', error);
    handleApiError(error);
  }
};

export const getPatientQueueStatus = async () => {
  try {
    const headers = await getAuthHeaders();
    const response = await axios.get(getApiUrl(`/queue/patient/status`), headers);
    return response.data;
  } catch (error) {
    console.error('Error getting queue status:', error);
    handleApiError(error);
  }
};

export const getPatientQueueList = async () => {
  try {
    const headers = await getAuthHeaders();
    const response = await axios.get(getApiUrl(`/queue/patient/queue-list`), headers);
    return response.data;
  } catch (error) {
    console.error('Error getting queue list:', error);
    handleApiError(error);
  }
};

export const getDoctorQueueForPatients = async (doctorId: string) => {
  try {
    const headers = await getAuthHeaders();
    const response = await axios.get(getApiUrl(`/queue/doctor/${doctorId}/queue-for-patients`), headers);
    return response.data;
  } catch (error) {
    console.error('Error getting doctor queue for patients:', error);
    handleApiError(error);
  }
};

export const patientLeaveQueue = async () => {
  try {
    const headers = await getAuthHeaders();
    const response = await axios.post(getApiUrl(`/queue/patient/leave`), {}, headers);
    return response.data;
  } catch (error) {
    console.error('Error leaving queue:', error);
    handleApiError(error);
  }
};
