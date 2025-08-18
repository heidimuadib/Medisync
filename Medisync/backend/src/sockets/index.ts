import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';

export default function registerSocketHandlers(io: Server) {
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next();
      const payload = jwt.verify(token, config.jwt.accessSecret);
      (socket as any).data = { user: payload };
      next();
    } catch (e) {
      next();
    }
  });

  io.on('connection', (socket) => {
    socket.on('queue:join', ({ doctorId }) => socket.join(`queue:doctor:${doctorId}`));
    socket.on('queue:leave', ({ doctorId }) => socket.leave(`queue:doctor:${doctorId}`));
    socket.on('chat:join', ({ roomId }) => socket.join(`chat:dm:${roomId}`));
    socket.on('chat:leave', ({ roomId }) => socket.leave(`chat:dm:${roomId}`));
    socket.on('chat:message', ({ roomId, message }) => {
      io.to(`chat:dm:${roomId}`).emit('chat:message', { roomId, message, ts: Date.now() });
    });
  });
}

import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import registerChatHandlers from './chat.handler';
import registerQueueHandlers from './queue.handler';

export default function registerSocketHandlers(io: Server) {
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(); // Continue without authentication

      const payload = jwt.verify(token, config.jwtSecret);
      (socket as any).data = { user: payload };
      next();
    } catch (e) {
      // Don't emit an error, just don't authenticate
      next();
    }
  });

  io.on('connection', (socket: Socket) => {
    console.log('a user connected', socket.id);

    registerChatHandlers(io, socket);
    registerQueueHandlers(io, socket);

    socket.on('disconnect', () => {
      console.log('user disconnected', socket.id);
    });
  });
}
