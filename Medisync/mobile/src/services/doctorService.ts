import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import Constants from 'expo-constants';

const expoHost = Constants?.expoConfig?.hostUri?.split(':')[0];
const API_BASE_URL = (expoHost
  ? `http://${expoHost}:3001/api`
  : Platform.select({
      android: 'http://10.0.2.2:3001/api',
      ios: 'http://localhost:3001/api',
      default: 'http://localhost:3001/api',
    })) as string;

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

export const updateAppointmentStatus = async (appointmentId: string, status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW' | 'IN_PROGRESS') => {
  const headers = await getAuthHeaders();
  const response = await axios.patch(`${API_BASE_URL}/doctor/appointments/${appointmentId}/status`, { status }, headers);
  return response.data;
};
