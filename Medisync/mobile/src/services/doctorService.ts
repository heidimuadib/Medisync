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

export const fetchDoctorAppointments = async () => {
  const headers = await getAuthHeaders();
  const response = await axios.get(getApiUrl('/doctor/appointments'), headers);
  return response.data;
};

export const fetchDoctorQueue = async (doctorId: string) => {
  const headers = await getAuthHeaders();
  const response = await axios.get(getApiUrl(`/queue/doctor/${doctorId}`), headers);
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
