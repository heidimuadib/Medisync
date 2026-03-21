import { useEffect } from 'react';
import { useSocket } from '../../../context/SocketContext';
import { useAuth } from '../../../context/AuthContext';
import { UserRole } from '../types/queue.types';

export const useQueueSocket = (userRole: UserRole) => {
  const { socket } = useSocket();
  const { user } = useAuth();

  useEffect(() => {
    if (!socket || !user?.id) return;


    // Join appropriate socket room based on user role
    if (userRole === UserRole.DOCTOR) {
      socket.emit('queue:join', { doctorId: user.id });
    } else if (userRole === UserRole.PATIENT) {
      socket.emit('queue:patient:join', { patientUserId: user.id });
      socket.emit('notifications:join', { userId: user.id });
    } else if (userRole === UserRole.STAFF) {
      // Staff joins global rooms for updates across all doctors
      socket.emit('staff:join');
      socket.emit('join', { room: 'staff:all' });
      socket.emit('queue:join', { role: 'staff' });
    }

    return () => {
      if (userRole === UserRole.DOCTOR) {
        socket.emit('queue:leave', { doctorId: user.id });
      } else if (userRole === UserRole.PATIENT) {
        socket.emit('queue:patient:leave', { patientUserId: user.id });
        socket.emit('notifications:leave', { userId: user.id });
      } else if (userRole === UserRole.STAFF) {
        socket.emit('staff:leave');
        socket.emit('leave', { room: 'staff:all' });
        socket.emit('queue:leave', { role: 'staff' });
      }
    };
  }, [socket, user?.id, userRole]);

  return {
    socket,
    isConnected: !!socket,
  };
};
