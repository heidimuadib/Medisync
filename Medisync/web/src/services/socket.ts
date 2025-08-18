import { io } from 'socket.io-client';

const URL = 'http://localhost:4000'; // Your backend URL

export const socket = io(URL, {
  autoConnect: false,
  auth: (cb) => {
    cb({ token: localStorage.getItem('token') });
  }
});
