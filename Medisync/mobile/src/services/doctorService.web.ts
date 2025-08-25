import axios from 'axios';
import { getApiUrl } from '../utils/networkConfig';

// Use dynamic API URL for web

const getAuthHeaders = async () => {
  const token = localStorage.getItem('access_token');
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

export const fetchDoctorQueue = async () => {
  const headers = await getAuthHeaders();
  const response = await axios.get(getApiUrl('/doctor/queue'), headers);
  return response.data;
};
