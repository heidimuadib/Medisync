import { useEffect, useCallback } from 'react';
import { useSocket } from '../../../context/SocketContext';
import { useAppointmentContext } from '../context';

export const useAppointmentSocket = () => {
  const { socket, isConnected } = useSocket();
  const { refreshAppointments } = useAppointmentContext();

  const handleAppointmentCreated = useCallback((data: any) => {
    // Trigger refresh of appointments list
    refreshAppointments();
  }, [refreshAppointments]);

  const handleAppointmentUpdated = useCallback((data: any) => {
    // Trigger refresh of appointments list
    refreshAppointments();
  }, [refreshAppointments]);

  const handleAppointmentCancelled = useCallback((data: any) => {
    // Trigger refresh of appointments list
    refreshAppointments();
  }, [refreshAppointments]);

  useEffect(() => {
    if (!socket || !isConnected) return;

    // Set up appointment event listeners
    socket.on('appointment:created', handleAppointmentCreated);
    socket.on('appointment:updated', handleAppointmentUpdated);
    socket.on('appointment:cancelled', handleAppointmentCancelled);

    return () => {
      // Clean up listeners
      socket.off('appointment:created', handleAppointmentCreated);
      socket.off('appointment:updated', handleAppointmentUpdated);
      socket.off('appointment:cancelled', handleAppointmentCancelled);
    };
  }, [socket, isConnected, handleAppointmentCreated, handleAppointmentUpdated, handleAppointmentCancelled]);

  return {
    isConnected,
  };
};
