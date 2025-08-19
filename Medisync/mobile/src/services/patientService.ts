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
