import { useEffect, useCallback } from 'react';
import { useSocket } from '../../../context/SocketContext';
import { useAppointmentContext } from '../context';

export const useAppointmentSocket = () => {
  const { socket, isConnected } = useSocket();
  const { refreshAppointments } = useAppointmentContext();

  const handleAppointmentCreated = useCallback((data: any) => {
    console.log('🔄 [STAFF] Refreshing appointments due to new appointment:', data);
    // Trigger refresh of appointments list
    refreshAppointments();
  }, [refreshAppointments]);

  const handleAppointmentUpdated = useCallback((data: any) => {
    console.log('🔄 Refreshing appointments due to appointment update:', data);
    // Trigger refresh of appointments list
    refreshAppointments();
  }, [refreshAppointments]);

  const handleAppointmentCancelled = useCallback((data: any) => {
    console.log('🔄 Refreshing appointments due to appointment cancellation:', data);
    // Trigger refresh of appointments list
    refreshAppointments();
  }, [refreshAppointments]);

  const handleNewBooking = useCallback((data: any) => {
    console.log('🔄 Refreshing appointments due to new booking:', data);
    // Trigger refresh for doctors when they receive new bookings
    refreshAppointments();
  }, [refreshAppointments]);

  const handlePendingApproval = useCallback((data: any) => {
    console.log('🔄 [STAFF] Refreshing appointments due to pending approval:', data);
    // Trigger refresh for staff when new appointments need approval
    refreshAppointments();
  }, [refreshAppointments]);

  useEffect(() => {
    if (!socket || !isConnected) return;

    // Set up appointment event listeners
    socket.on('appointment:created', handleAppointmentCreated);
    socket.on('appointment:updated', handleAppointmentUpdated);
    socket.on('appointment:cancelled', handleAppointmentCancelled);
    socket.on('appointment:new_booking', handleNewBooking);
    socket.on('appointment:pending_approval', handlePendingApproval);

    return () => {
      // Clean up listeners
      socket.off('appointment:created', handleAppointmentCreated);
      socket.off('appointment:updated', handleAppointmentUpdated);
      socket.off('appointment:cancelled', handleAppointmentCancelled);
      socket.off('appointment:new_booking', handleNewBooking);
      socket.off('appointment:pending_approval', handlePendingApproval);
    };
  }, [socket, isConnected, handleAppointmentCreated, handleAppointmentUpdated, handleAppointmentCancelled, handleNewBooking, handlePendingApproval]);

  return {
    isConnected,
  };
};
