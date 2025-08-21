import axios from 'axios';

const API_BASE_URL = 'http://localhost:3001/api';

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
  const response = await axios.get(`${API_BASE_URL}/doctor/appointments`, headers);
  return response.data;
};

export const fetchDoctorQueue = async () => {
  const headers = await getAuthHeaders();
  const response = await axios.get(`${API_BASE_URL}/doctor/queue`, headers);
  return response.data;
};
