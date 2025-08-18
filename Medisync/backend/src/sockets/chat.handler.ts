import { Server, Socket } from 'socket.io';

export default function registerChatHandlers(io: Server, socket: Socket) {
  socket.on('chat:join', ({ roomId }) => {
    socket.join(`chat:dm:${roomId}`);
  });

  socket.on('chat:leave', ({ roomId }) => {
    socket.leave(`chat:dm:${roomId}`);
  });

  socket.on('chat:message', ({ roomId, message }) => {
    io.to(`chat:dm:${roomId}`).emit('chat:message', { roomId, message, ts: Date.now() });
  });
}
