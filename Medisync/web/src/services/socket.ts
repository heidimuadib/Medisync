import { io } from 'socket.io-client';

// Use the local IP from environment variables or fallback to localhost
const URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:4000';

export const socket = io(URL, {
  autoConnect: false,
  auth: (cb) => {
    cb({ token: localStorage.getItem('token') });
  }
});
