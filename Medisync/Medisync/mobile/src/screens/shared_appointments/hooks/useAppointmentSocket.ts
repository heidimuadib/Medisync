import { useEffect, useCallback } from 'react';
import { useSocket } from '../../../context/SocketContext';
import { useAppointmentContext } from '../context';
import { useAuth } from '../../../context/AuthContext';
import { UserRole, AppointmentStatus } from '../types/appointment.types';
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
    
    // Safety check: avoid double entry if this booking was created by the current user
    // (The booking flow already handles the optimistic and final state updates)
    const patientUserId = apt.patient?.userId || apt.patient_userId || apt.userId;
    if (user?.role === UserRole.PATIENT && patientUserId === user?.id && apt?.createdBy !== 'staff') {
      console.log('✨ Socket: Ignoring own booking to prevent duplicate card');
      return;
    }

    // PATIENT ISOLATION: Only apply optimistic context updates for appointments
    // belonging to the current patient. This prevents Patient B from briefly seeing
    // Patient A's appointment card/stats flash before the refresh corrects it.
    if (user?.role === UserRole.PATIENT && patientUserId && patientUserId !== user?.id) {
      console.log('✨ Socket: Ignoring appointment for different patient:', patientUserId);
      // Still do a background refresh to pick up any indirect changes (e.g. queue)
      setTimeout(() => onRefresh?.(), 500);
      return;
    }

    if (apt?.id) {
      const normalized = getNormalizedApt(apt) || apt;
      updateAppointment(normalized.id, normalized);
    }
    contextRefreshAppointments();
    // Small delay to allow server stats to re-calculate before we fetch them
    setTimeout(() => onRefresh?.(), 300);
  }, [contextRefreshAppointments, updateAppointment, onRefresh, getNormalizedApt, user?.id, user?.role]);

  const handleAppointmentUpdated = useCallback((data: any) => {
    console.log('🔄 Socket: Appointment Updated:', data);
    const apt = data?.appointment || data;

    // PATIENT ISOLATION: For patients, only apply optimistic context updates
    // if this appointment belongs to the current logged-in patient.
    // This prevents cross-patient "glancing" where Patient B briefly sees
    // Patient A's approval/status change before the server-filtered refresh corrects it.
    if (user?.role === UserRole.PATIENT) {
      const patientUserId = apt?.patient?.userId || apt?.patient_userId || apt?.userId;
      if (patientUserId && patientUserId !== user?.id) {
        console.log('🔄 Socket: Ignoring update for different patient:', patientUserId);
        // Still trigger a background refresh so the correct data loads from the server
        setTimeout(() => onRefresh?.(), 500);
        return;
      }
    }

    if (apt?.id) {
      const normalized = getNormalizedApt(apt) || apt;
      updateAppointment(normalized.id, normalized);
    }
    contextRefreshAppointments();
    setTimeout(() => onRefresh?.(), 300);
  }, [contextRefreshAppointments, updateAppointment, onRefresh, getNormalizedApt, user?.id, user?.role]);

  const handleAppointmentCancelled = useCallback((data: any) => {
    console.log('🛑 Socket: Appointment Cancelled:', data);
    const apt = data?.appointment || data;

    // PATIENT ISOLATION: Same guard as handleAppointmentUpdated
    if (user?.role === UserRole.PATIENT) {
      const patientUserId = apt?.patient?.userId || apt?.patient_userId || apt?.userId;
      if (patientUserId && patientUserId !== user?.id) {
        console.log('🛑 Socket: Ignoring cancellation for different patient:', patientUserId);
        setTimeout(() => onRefresh?.(), 600);
        return;
      }
    }

    if (apt?.id) {
      // If message has patient data, normalize it. Otherwise just update status
      // to avoid wiping out existing details in the context.
      const hasPatientData = !!(apt.patient || apt.patient_first_name || apt.first_name);
      if (hasPatientData) {
        const normalized = getNormalizedApt(apt) || apt;
        updateAppointment(normalized.id, { ...normalized, status: AppointmentStatus.CANCELLED });
      } else {
        updateAppointment(apt.id, { status: AppointmentStatus.CANCELLED });
      }
    }
    contextRefreshAppointments();
    setTimeout(() => onRefresh?.(), 600); // Cancellation stats often lag longer on backend
  }, [contextRefreshAppointments, updateAppointment, onRefresh, getNormalizedApt, user?.id, user?.role]);

  const handleNewBooking = useCallback((data: any) => {
    console.log('🆕 Socket: New Booking:', data);
    const apt = data?.appointment || data;
    
    // Safety check: avoid redundant refresh if this booking was created by the current user
    const patientUserId = apt?.patient?.userId || apt?.patient_userId || apt?.userId;
    if (user?.role === UserRole.PATIENT && patientUserId === user?.id && apt?.createdBy !== 'staff') {
      console.log('🆕 Socket: Ignoring own new booking refresh');
      return;
    }

    // PATIENT ISOLATION: Don't trigger refresh/context updates for other patients' bookings
    if (user?.role === UserRole.PATIENT && patientUserId && patientUserId !== user?.id) {
      console.log('🆕 Socket: Ignoring new booking for different patient:', patientUserId);
      return;
    }

    contextRefreshAppointments();
    onRefresh?.();
  }, [contextRefreshAppointments, onRefresh, user?.id, user?.role]);

  const handlePendingApproval = useCallback((data: any) => {
    contextRefreshAppointments();
    onRefresh?.();
  }, [contextRefreshAppointments, onRefresh]);

  const handleStaffAppointmentCreated = useCallback((data: any) => {
    console.log('🔥 Staff created appointment:', data);
    const apt = data?.appointment || data;
    if (apt?.id) {
      const normalized = getNormalizedApt(apt) || apt;
      updateAppointment(normalized.id, normalized);
    }
    contextRefreshAppointments();
    setTimeout(() => onRefresh?.(), 300);
  }, [contextRefreshAppointments, updateAppointment, getNormalizedApt, onRefresh]);

  useEffect(() => {
    if (!socket || !isConnected) return;

    const userRole = user?.role;

    // Room management
    if (userRole === UserRole.STAFF) {
      socket.emit('join', 'staff');
      socket.emit('join', 'appointments');
      socket.emit('join', 'staff:all');
    } else if (userRole === UserRole.PATIENT) {
      socket.emit('join', 'patient');
    }

    // Appointment events
    socket.on('appointment:updated', handleAppointmentUpdated);
    socket.on('appointment:status_changed', handleAppointmentUpdated);
    socket.on('appointment:cancelled', handleAppointmentCancelled);
    socket.on('appointment:cancel', handleAppointmentCancelled);
    socket.on('appointment:cancelled_by_patient', handleAppointmentCancelled);
    socket.on('appointment:patient_cancelled', handleAppointmentCancelled);
    socket.on('appointment:new', handleNewBooking);
    socket.on('booking:new', handleNewBooking);

    return () => {
      socket.off('appointment:updated', handleAppointmentUpdated);
      socket.off('appointment:status_changed', handleAppointmentUpdated);
      socket.off('appointment:cancelled', handleAppointmentCancelled);
      socket.off('appointment:cancel', handleAppointmentCancelled);
      socket.off('appointment:cancelled_by_patient', handleAppointmentCancelled);
      socket.off('appointment:patient_cancelled', handleAppointmentCancelled);
      socket.off('appointment:new', handleNewBooking);
      socket.off('booking:new', handleNewBooking);
    };
  }, [socket, isConnected, user?.role, handleAppointmentUpdated, handleAppointmentCancelled, handleNewBooking]);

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
    socket.on('appointment:global_update', handleAppointmentUpdated);
    // Refresh when a user is activated/deactivated by superadmin or merged
    socket.on('user:status_changed', handleAppointmentUpdated);
    socket.on('user:merged', handleAppointmentUpdated);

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
      socket.off('appointment:global_update', handleAppointmentUpdated);
      socket.off('user:status_changed', handleAppointmentUpdated);
      socket.off('user:merged', handleAppointmentUpdated);
    };
  }, [socket, isConnected, user?.id, user?.role, handleAppointmentCreated, handleAppointmentUpdated, handleAppointmentCancelled, handleNewBooking, handlePendingApproval, handleStaffAppointmentCreated]);

  return {
    isConnected,
  };
};
