import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'https://gsy-pharma.onrender.com';

export const socket = io(SOCKET_URL, {
  autoConnect: false,
  withCredentials: true,
  transports: ['polling', 'websocket'],
  auth: (cb) => {
    cb({ token: localStorage.getItem('token') });
  }
});

export default socket;
