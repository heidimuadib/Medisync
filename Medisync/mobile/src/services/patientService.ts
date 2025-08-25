import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { getApiUrl } from '../utils/networkConfig';

const expoHost = Constants?.expoConfig?.hostUri?.split(':')[0];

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
  const response = await axios.get(getApiUrl('/users/doctors'), headers);
  return response.data;
};
