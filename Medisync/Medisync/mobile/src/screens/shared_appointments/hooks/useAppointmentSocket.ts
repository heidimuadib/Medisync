import { useEffect, useCallback } from 'react';
import { useSocket } from '../../../context/SocketContext';
import { useAppointmentContext } from '../context';
import { useAuth } from '../../../context/AuthContext';
import { UserRole } from '../types/appointment.types';
import { appointmentService } from '../services/appointment.service';

export const useAppointmentSocket = (onRefresh?: () => void) => {
  const { socket, isConnected } = useSocket();
  const { user } = useAuth();
  const { 
    refreshAppointments: contextRefreshAppointments,
    updateAppointment 
  } = useAppointmentContext();

  const getNormalizedApt = useCallback((apt: any) => {
    if (!apt) return null;
    if (user?.role === UserRole.STAFF) {
      return appointmentService.normalizeStaffAppointment(apt);
    } else if (user?.role === UserRole.DOCTOR) {
      return appointmentService.normalizeDoctorAppointment(apt);
    } else {
      return appointmentService.normalizePatientAppointment(apt);
    }
  }, [user?.role]);

  const handleAppointmentCreated = useCallback((data: any) => {
    console.log('✨ Socket: Appointment Created:', data);
    const apt = data?.appointment || data;
    if (apt?.id) {
      const normalized = getNormalizedApt(apt) || apt;
      updateAppointment(normalized.id, normalized);
    }
    contextRefreshAppointments();
    onRefresh?.();
  }, [contextRefreshAppointments, updateAppointment, onRefresh, getNormalizedApt]);

  const handleAppointmentUpdated = useCallback((data: any) => {
    console.log('🔄 Socket: Appointment Updated:', data);
    const apt = data?.appointment || data;
    if (apt?.id) {
      const normalized = getNormalizedApt(apt) || apt;
      updateAppointment(normalized.id, normalized);
    }
    contextRefreshAppointments();
    onRefresh?.();
  }, [contextRefreshAppointments, updateAppointment, onRefresh, getNormalizedApt]);

  const handleAppointmentCancelled = useCallback((data: any) => {
    console.log('🛑 Socket: Appointment Cancelled:', data);
    const apt = data?.appointment || data;
    if (apt?.id) {
      const normalized = getNormalizedApt(apt) || apt;
      updateAppointment(normalized.id, { ...normalized, status: 'CANCELLED' });
    }
    contextRefreshAppointments();
    onRefresh?.();
  }, [contextRefreshAppointments, updateAppointment, onRefresh, getNormalizedApt]);

  const handleNewBooking = useCallback((data: any) => {
    console.log('🆕 Socket: New Booking:', data);
    const apt = data?.appointment || data;
    if (apt?.id) {
      const normalized = getNormalizedApt(apt) || apt;
      updateAppointment(normalized.id, normalized);
    }
    contextRefreshAppointments();
    onRefresh?.();
  }, [contextRefreshAppointments, updateAppointment, onRefresh, getNormalizedApt]);

  const handlePendingApproval = useCallback((data: any) => {
    contextRefreshAppointments();
    onRefresh?.();
  }, [contextRefreshAppointments, onRefresh]);

  const handleStaffAppointmentCreated = useCallback((data: any) => {
    console.log('🔥 Staff created appointment:', data);
    contextRefreshAppointments();
    onRefresh?.();
  }, [contextRefreshAppointments, onRefresh]);

  useEffect(() => {
    if (!socket || !isConnected || !user?.id) return;

    // Join user-specific appointment room for targeted updates
    socket.emit('appointment:join', { userId: user.id });

    // Role-specific room joining
    if (user.role === UserRole.STAFF) {
      console.log('👥 Joining Staff Appointment Rooms');
      socket.emit('staff:join');
      socket.emit('join', { room: 'staff' });
      socket.emit('join', { room: 'staff:all' });
      socket.emit('join', { room: 'appointments' });
      socket.emit('appointment:join', { role: 'staff' });
    } else if (user.role === UserRole.DOCTOR) {
      console.log('👨‍⚕️ Joining Doctor Appointment Rooms');
      socket.emit('doctor:join');
      socket.emit('appointment:join', { doctorId: user.id });
    }

    // Set up appointment event listeners
    socket.on('appointment:created', handleAppointmentCreated);
    socket.on('appointment:updated', handleAppointmentUpdated);
    socket.on('appointment:approved', handleAppointmentUpdated);
    socket.on('appointment:status_changed', handleAppointmentUpdated);
    socket.on('appointment:cancelled', handleAppointmentCancelled);
    socket.on('appointment:cancel', handleAppointmentCancelled);
    socket.on('appointment:new_booking', handleNewBooking);
    socket.on('appointment:pending_approval', handlePendingApproval);
    socket.on('appointment:staff_created', handleStaffAppointmentCreated);
    // Refresh when a user is activated/deactivated by superadmin
    socket.on('user:status_changed', handleAppointmentUpdated);

    return () => {
      // Leave user-specific appointment room
      socket.emit('appointment:leave', { userId: user.id });
      // Leave staff:all room for staff role
      if (user.role === UserRole.STAFF) {
        socket.emit('staff:leave');
      }
      // Clean up listeners
      socket.off('appointment:created', handleAppointmentCreated);
      socket.off('appointment:updated', handleAppointmentUpdated);
      socket.off('appointment:approved', handleAppointmentUpdated);
      socket.off('appointment:cancelled', handleAppointmentCancelled);
      socket.off('appointment:cancel', handleAppointmentCancelled);
      socket.off('appointment:new_booking', handleNewBooking);
      socket.off('appointment:pending_approval', handlePendingApproval);
      socket.off('appointment:staff_created', handleStaffAppointmentCreated);
      socket.off('user:status_changed', handleAppointmentUpdated);
    };
  }, [socket, isConnected, user?.id, user?.role, handleAppointmentCreated, handleAppointmentUpdated, handleAppointmentCancelled, handleNewBooking, handlePendingApproval, handleStaffAppointmentCreated]);

  return {
    isConnected,
  };
};
