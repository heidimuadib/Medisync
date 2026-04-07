import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../../../services/api';
import { appointmentService } from '../../../services/appointment.service';
import { AppointmentStatus, StaffAppointment } from '../../../types/appointment.types';
import { useAdminDoctors, AdminDoctorSummary } from '../../adminsharedqueueingandappointment/hooks/useAdminDoctors';
import { useSocket } from '../../../context/SocketContext';
export type { AdminDoctorSummary };

export interface AdminAppointment {
  id: string;
  doctor_id: string;
  patient_id: string;
  start_time: string;
  end_time: string;
  status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW' | 'IN_PROGRESS';
  title?: string;
}

export function useAdminAppointments() {
  const queryClient = useQueryClient();
  const { socket, isConnected } = useSocket();
  const [selectedDoctorId, setSelectedDoctorId] = useState<string | 'ALL'>('ALL');
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedStatus, setSelectedStatus] = useState<AppointmentStatus | 'ALL'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [isReassignOpen, setIsReassignOpen] = useState(false);
  const [isBookingOpen, setIsBookingOpen] = useState(false);

  // Doctors for filters and reassignments
  const { doctors: doctorsFromHook, isLoading: loadingDoctors } = useAdminDoctors();

  // Listen for real-time user status changes (activate/deactivate) to refresh appointments
  useEffect(() => {
    if (!socket || !isConnected) return;

    const handleDataChanged = () => {
      queryClient.invalidateQueries({ queryKey: ['admin-appt-appointments'] });
    };

    socket.on('user:status_changed', handleDataChanged);
    socket.on('appointment:created', handleDataChanged);
    socket.on('appointment:updated', handleDataChanged);
    socket.on('appointment:global_update', handleDataChanged);
    
    return () => {
      socket.off('user:status_changed', handleDataChanged);
      socket.off('appointment:created', handleDataChanged);
      socket.off('appointment:updated', handleDataChanged);
      socket.off('appointment:global_update', handleDataChanged);
    };
  }, [socket, isConnected, queryClient]);
  const doctors: AdminDoctorSummary[] = (doctorsFromHook ?? []) as AdminDoctorSummary[];

  // Calculate date range - for calendar view use current month, but we'll also fetch a wider range
  // to catch appointments outside the current month
  const dateRange = useMemo(() => {
    const today = new Date(selectedDate);
    const start = new Date(today);
    const end = new Date(today);

    // Get start of current month
    start.setDate(1);
    start.setHours(0, 0, 0, 0);

    // Get end of current month
    end.setMonth(today.getMonth() + 1);
    end.setDate(0); // Last day of month
    end.setHours(23, 59, 59, 999);

    return {
      dateFrom: start.toISOString().split('T')[0],
      dateTo: end.toISOString().split('T')[0],
    };
  }, [selectedDate]);

  // For fetching all appointments (not limited to current month)
  // We'll fetch a wider range (past 6 months to future 12 months)
  const extendedDateRange = useMemo(() => {
    const today = new Date();
    const start = new Date(today);
    const end = new Date(today);

    // Start from 6 months ago
    start.setMonth(today.getMonth() - 6);
    start.setDate(1);
    start.setHours(0, 0, 0, 0);

    // End at 12 months in the future
    end.setMonth(today.getMonth() + 12);
    end.setDate(0); // Last day of that month
    end.setHours(23, 59, 59, 999);

    return {
      dateFrom: start.toISOString().split('T')[0],
      dateTo: end.toISOString().split('T')[0],
    };
  }, []);

  // Appointments - dynamically fetch from appointments DB table
  // Using extended date range to fetch appointments from past 6 months to future 12 months
  // This ensures appointments outside current month are visible in all views
  const { data: appointmentsResponse, isLoading: loadingAppointments, error: appointmentsError, refetch: refetchAppointments } = useQuery<StaffAppointment[]>({
    queryKey: ['admin-appt-appointments', selectedDoctorId, selectedStatus, extendedDateRange.dateFrom, extendedDateRange.dateTo],
    queryFn: async () => {
      try {
        // selectedDoctorId is the user ID from /admin/users endpoint
        // Backend now supports doctorUserId parameter to filter by user ID
        // This is more reliable than using doctorName which has matching issues

        // Fetch appointments using extended date range to catch appointments outside current month
        // This ensures appointments from other months are visible in "All Appointments" and "Summary" views
        const response = await appointmentService.getStaffAppointments(
          {
            ...(selectedDoctorId !== 'ALL' && { doctorUserId: selectedDoctorId }), // Pass user ID - backend filters by d.user_id
            ...(selectedStatus !== 'ALL' && { status: selectedStatus as AppointmentStatus }), // Pass status filter if not 'ALL'
            // Use extended date range to get appointments from past 6 months to future 12 months
            dateFrom: extendedDateRange.dateFrom,
            dateTo: extendedDateRange.dateTo,
          },
          1, // page
          1000 // limit - get all appointments in the date range
        );

        return response.appointments || [];
      } catch (error: any) {
        console.error('Failed to fetch appointments:', error);

        // Fallback: try direct API call
        try {
          const params: any = {
            dateFrom: extendedDateRange.dateFrom,
            dateTo: extendedDateRange.dateTo,
          };
          if (selectedDoctorId !== 'ALL') {
            params.doctorUserId = selectedDoctorId; // Use user ID for filtering
          }
          if (selectedStatus !== 'ALL') {
            params.status = selectedStatus;
          }

          const { data } = await api.get('/staff/appointments', { params });

          // Handle both array and object response formats
          if (Array.isArray(data)) {
            // If array, normalize each appointment
            const normalized = data.map((appt: any) => ({
              ...appt,
              appointmentDate: appt.appointment_date || appt.appointmentDate,
              patient: appt.patient || {
                firstName: appt.patient_first_name,
                lastName: appt.patient_last_name,
                email: appt.patient_email,
                phoneNumber: appt.patient_phone,
              },
              doctor: appt.doctor || {
                firstName: appt.doctor_first_name,
                lastName: appt.doctor_last_name,
                specialization: appt.doctor_specialization,
                id: appt.doctor_id,
              },
            }));
            return normalized;
          } else if (data.appointments) {
            return data.appointments;
          } else if (data && typeof data === 'object') {
            // Try to find appointments in the response object
            const appointments = data.appointments || data.data || data;
            if (Array.isArray(appointments)) {
              return appointments;
            }
          }

          return [];
        } catch (fallbackError: any) {
          console.error('Fallback fetch also failed:', fallbackError);
          return [];
        }
      }
    },
    enabled: !loadingDoctors, // Wait for doctors to load first
    refetchOnWindowFocus: true, // Refetch when window gains focus
    staleTime: 30000, // Consider data stale after 30 seconds
  });

  const appointments = appointmentsResponse || [];

  const filteredDoctors = useMemo(() => {
    if (!searchTerm) return doctors;
    const term = searchTerm.toLowerCase();
    return doctors.filter(d =>
      d.first_name.toLowerCase().includes(term) ||
      d.last_name.toLowerCase().includes(term) ||
      (d.email ?? '').toLowerCase().includes(term)
    );
  }, [doctors, searchTerm]);

  const handleChangeDate = useCallback((next: Date) => setSelectedDate(next), []);
  const handleChangeDoctor = useCallback((id: string | 'ALL') => setSelectedDoctorId(id), []);
  const handleChangeStatus = useCallback((status: AppointmentStatus | 'ALL') => setSelectedStatus(status), []);

  return {
    // data
    doctors: filteredDoctors,
    appointments,
    loadingDoctors,
    loadingAppointments,

    // ui state
    selectedDoctorId,
    selectedDate,
    selectedStatus,
    searchTerm,
    isReassignOpen,
    isBookingOpen,

    // handlers
    setSearchTerm,
    setIsReassignOpen,
    setIsBookingOpen,
    handleChangeDate,
    handleChangeDoctor,
    handleChangeStatus,

    // refetch function for manual refresh
    refetchAppointments,
  };
}


