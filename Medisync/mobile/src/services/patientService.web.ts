import axios from 'axios';
import { getApiUrl } from '../utils/networkConfig';

// Use dynamic API URL for web

const getAuthHeaders = async () => {
  const token = localStorage.getItem('access_token');
  console.log('Getting auth headers, token:', token ? 'exists' : 'missing');
  return {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };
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
    throw error;
  }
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
