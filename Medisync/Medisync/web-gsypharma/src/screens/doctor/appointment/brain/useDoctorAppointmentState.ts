import { useState, useMemo, useEffect, useCallback } from 'react';
import { type DoctorAppointment } from './types';
import api from '../../../../api';
import socket from '../../../../socket';

export const useDoctorAppointmentState = () => {
  const [viewMode, setViewMode] = useState<'queue' | 'calendar'>('queue');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [filterMode, setFilterMode] = useState<'TODAY' | 'UPCOMING' | 'COMPLETED'>('TODAY');
  const [appointments, setAppointments] = useState<DoctorAppointment[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Modal State for Staff-style monthly view
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [focusedDate, setFocusedDate] = useState<Date | null>(null);

  const fetchAppointments = useCallback(async () => {
    // Only show loading if we really need to fetch
    setLoading(true);
    try {
      const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
      const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
      
      const dateFrom = startOfMonth.toISOString().split('T')[0];
      const dateTo = endOfMonth.toISOString().split('T')[0];

      const response = await api.get('/doctor/appointments', {
        params: { dateFrom, dateTo, limit: 500 }
      });
      const rawAppointments = response.data.appointments || [];
      
      const mappedAppointments: DoctorAppointment[] = rawAppointments.map((a: any) => {
        const rawDate = a.appointmentDate || a.date || '';
        const aptDate = rawDate.split(/[T ]/)[0];
        
        return {
          id: a.id,
          patientId: a.patient?.id || '',
          patientName: `${a.patient?.firstName || ''} ${a.patient?.lastName || ''}`.trim() || 'Unknown',
          date: aptDate,
          time: a.appointmentTime || 'Scheduled',
          status: (a.status || 'APPROVED').toUpperCase(),
          reason: a.reasonForVisit || 'No reason provided.',
          type: a.type || 'IN_PERSON',
          patientInfo: {
            id: a.patient?.id || '',
            name: `${a.patient?.firstName || ''} ${a.patient?.lastName || ''}`.trim() || 'Unknown',
            age: a.patient?.dateOfBirth ? new Date().getFullYear() - new Date(a.patient.dateOfBirth).getFullYear() : 0,
            gender: a.patient?.gender || 'Unspecified',
            bloodType: 'N/A',
            phone: a.patient?.phoneNumber || 'N/A',
            email: a.patient?.email || 'N/A',
            lastVisit: 'Recent',
            allergies: []
          }
        };
      });

      setAppointments(mappedAppointments);
    } catch (error) {
      console.error('❌ Failed to fetch doctor appointments:', error);
    } finally {
      setLoading(false);
    }
  }, [currentDate.getMonth(), currentDate.getFullYear()]); // KEY FIX: Only re-cache when month changes

  // Re-fetch only when the month or year changes
  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  // Socket with Debounce
  useEffect(() => {
    socket.connect();
    
    let debounceTimer: ReturnType<typeof setTimeout>;
    const handleUpdate = () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        fetchAppointments();
      }, 1000); // 1s cooldown for socket updates
    };
    
    socket.on('appointment:updated', handleUpdate);
    socket.on('queue:updated', handleUpdate);
    socket.on('queue:global_update', handleUpdate);
    
    return () => {
      clearTimeout(debounceTimer);
      socket.off('appointment:updated', handleUpdate);
      socket.off('queue:updated', handleUpdate);
      socket.off('queue:global_update', handleUpdate);
    };
  }, [fetchAppointments]);

  const filteredAppointments = useMemo(() => {
    // If in calendar mode, show everything for the month
    if (viewMode === 'calendar') return appointments;

    const localDateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(currentDate.getDate()).padStart(2, '0')}`;
    
    switch (filterMode) {
      case 'UPCOMING':
        // Show all approved/scheduled appointments for this month regardless of selected day
        return appointments.filter(a => ['APPROVED', 'PENDING', 'SCHEDULED', 'RESCHEDULED'].includes(a.status));
      case 'COMPLETED':
        // Show all completed appointments for the month
        return appointments.filter(a => a.status === 'COMPLETED');
      case 'TODAY':
      default:
        // Default behavior: filter by date
        return appointments.filter(a => a.date === localDateStr);
    }
  }, [appointments, viewMode, currentDate, filterMode]);

  const stats = useMemo(() => {
    const localDateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(currentDate.getDate()).padStart(2, '0')}`;
    const todaysAppts = appointments.filter(a => a.date === localDateStr);

    return {
      total: appointments.length, 
      upcoming: appointments.filter(a => ['APPROVED', 'PENDING', 'SCHEDULED', 'RESCHEDULED'].includes(a.status)).length,
      completed: appointments.filter(a => a.status === 'COMPLETED').length,
    };
  }, [appointments, currentDate]);

  // Initialize selectedId once filtered appointments are loaded
  useEffect(() => {
    if (filteredAppointments.length > 0) {
      // Keep existing selection if it's still in the list
      if (selectedId && filteredAppointments.some(a => a.id === selectedId)) {
         return;
      }
      const active = filteredAppointments.find(a => a.status === 'IN_PROGRESS');
      setSelectedId(active ? active.id : filteredAppointments[0].id);
    } else {
      setSelectedId(null);
    }
  }, [filteredAppointments, selectedId]);

  const selectedAppointment = useMemo(() => 
    filteredAppointments.find(a => a.id === selectedId) || null
  , [filteredAppointments, selectedId]);

  const handleStartConsultation = async (id: string) => {
    try {
      setLoading(true);
      await api.post(`/doctor/appointments/${id}/start-consultation`);
      await fetchAppointments();
    } catch (e) {
      console.error('Failed to start consultation', e);
    } finally {
      setLoading(false);
    }
  };

  const handleEndConsultation = async (id: string) => {
    try {
      setLoading(true);
      await api.post(`/doctor/appointments/${id}/end-consultation`);
      await fetchAppointments();
    } catch (e) {
      console.error('Failed to end consultation', e);
    } finally {
      setLoading(false);
    }
  };

  // Smart Date Focus removed to prevent bounce loops
  
  return {
    viewMode,
    setViewMode,
    currentDate,
    setCurrentDate,
    appointments: filteredAppointments, // Send filtered to components
    selectedId,
    setSelectedId,
    selectedAppointment,
    stats,
    filterMode,
    setFilterMode,
    isModalOpen,
    setIsModalOpen,
    focusedDate,
    setFocusedDate,
    handleStartConsultation,
    handleEndConsultation,
    loading,
    refresh: fetchAppointments
  };
};
