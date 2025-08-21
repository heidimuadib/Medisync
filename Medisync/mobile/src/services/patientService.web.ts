import axios from 'axios';

const API_BASE_URL = 'http://localhost:3001/api';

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
    console.log('Fetching patient activity from:', `${API_BASE_URL}/patient/activity`);
    const headers = await getAuthHeaders();
    const response = await axios.get(`${API_BASE_URL}/patient/activity`, headers);
    console.log('Patient activity response:', response.data);
    return response.data;
  } catch (error) {
    console.error('Error fetching patient activity:', error);
    throw error;
  }
};

export const fetchPatientHealthTips = async () => {
  const headers = await getAuthHeaders();
  const response = await axios.get(`${API_BASE_URL}/patient/health-tips`, headers);
  return response.data;
};

export const fetchPatientAppointments = async () => {
  const headers = await getAuthHeaders();
  const response = await axios.get(`${API_BASE_URL}/patient/appointments`, headers);
  return response.data;
};
