import { Server, Socket } from 'socket.io';

export default function registerQueueHandlers(io: Server, socket: Socket) {
  socket.on('queue:join', ({ doctorId }) => {
    socket.join(`queue:doctor:${doctorId}`);
  });

  socket.on('queue:leave', ({ doctorId }) => {
    socket.leave(`queue:doctor:${doctorId}`);
  });

  // Example of how you might emit a queue update
  // This would be called from a service, not directly from a client event
  // socket.on('queue:update', ({ doctorId, queueData }) => {
  //   io.to(`queue:doctor:${doctorId}`).emit('queue:updated', queueData);
  // });
}
