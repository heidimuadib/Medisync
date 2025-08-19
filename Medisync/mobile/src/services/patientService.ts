import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

const API_BASE_URL = 'http://192.168.58.86:3001/api'; // Ensure this matches your backend IP

const getAuthHeaders = async () => {
  const token = await SecureStore.getItemAsync('access_token');
  return {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };
};

export const fetchPatientActivity = async () => {
  const headers = await getAuthHeaders();
  const response = await axios.get(`${API_BASE_URL}/patient/activity`, headers);
  return response.data;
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
