import axios from 'axios';

// Creating an axios instance pointing to your Node.js/PostgreSQL backend
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'https://gsy-pharma.onrender.com/api', // Production backend on Render
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Optional: Add interceptors here to automatically attach JWT tokens to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
