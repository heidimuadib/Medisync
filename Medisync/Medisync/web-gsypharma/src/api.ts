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

// Response interceptor to handle 401 Unauthorized errors globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Clear token and redirect to login if unauthorized
      localStorage.removeItem('token');
      localStorage.removeItem('user'); // Also common to store user data
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
