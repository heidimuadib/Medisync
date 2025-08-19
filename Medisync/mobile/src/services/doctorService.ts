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

export const fetchDoctorAppointments = async () => {
  const headers = await getAuthHeaders();
  const response = await axios.get(`${API_BASE_URL}/doctor/appointments`, headers);
  return response.data;
};

export const fetchDoctorQueue = async () => {
  const headers = await getAuthHeaders();
  const response = await axios.get(`${API_BASE_URL}/doctor/queue`, headers);
  return response.data;
};
