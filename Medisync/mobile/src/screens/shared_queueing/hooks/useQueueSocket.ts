import { useEffect } from 'react';
import { useSocket } from '../../../context/SocketContext';
import { useAuth } from '../../../context/AuthContext';
import { UserRole } from '../types/queue.types';

export const useQueueSocket = (userRole: UserRole) => {
  const { socket } = useSocket();
  const { user } = useAuth();

  useEffect(() => {
    if (!socket || !user?.id) return;

    console.log('useQueueSocket: Joining socket room for user:', user.id, 'role:', userRole);

    // Join appropriate socket room based on user role
    if (userRole === UserRole.DOCTOR) {
      console.log('useQueueSocket: Joining doctor room:', user.id);
      socket.emit('queue:join', { doctorId: user.id });
    } else if (userRole === UserRole.PATIENT) {
      console.log('useQueueSocket: Joining patient room:', user.id);
      socket.emit('queue:patient:join', { patientUserId: user.id });
      socket.emit('notifications:join', { userId: user.id });
    }

    return () => {
      if (userRole === UserRole.DOCTOR) {
        socket.emit('queue:leave', { doctorId: user.id });
      } else if (userRole === UserRole.PATIENT) {
        socket.emit('queue:patient:leave', { patientUserId: user.id });
        socket.emit('notifications:leave', { userId: user.id });
      }
    };
  }, [socket, user?.id, userRole]);

  return {
    socket,
    isConnected: !!socket,
  };
};
