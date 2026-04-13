import { useState, useMemo, useEffect } from 'react';
import { type DoctorAppointment, type AppointmentStatus } from './types';
import api from '../../../../api';
import socket from '../../../../socket';

export const useDoctorAppointmentState = () => {
  const [viewMode, setViewMode] = useState<'queue' | 'calendar'>('queue');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [appointments, setAppointments] = useState<DoctorAppointment[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchAppointments = async () => {
    setLoading(true);
    try {
      // Get first and last day of the currently viewed month
      const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
      const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
      
      const dateFrom = startOfMonth.toISOString().split('T')[0];
      const dateTo = endOfMonth.toISOString().split('T')[0];

      const response = await api.get('/doctor/appointments', {
        params: { 
          dateFrom, 
          dateTo,
          limit: 500 
        }
      });
      const rawAppointments = response.data.appointments || [];
      
      const mappedAppointments: DoctorAppointment[] = rawAppointments.map((a: any) => {
        const aptDate = a.appointmentDate || a.date || '';
        return {
          id: a.id,
          patientId: a.patient?.id || '',
          patientName: `${a.patient?.firstName || ''} ${a.patient?.lastName || ''}`.trim() || 'Unknown',
          date: aptDate,
          time: a.appointmentTime || 'Scheduled',
          status: a.status.toUpperCase(),
          reason: a.reasonForVisit || 'No reason provided.',
          type: a.type || 'IN_PERSON',
          patientInfo: {
            id: a.patient?.id || '',
            name: `${a.patient?.firstName || ''} ${a.patient?.lastName || ''}`.trim() || 'Unknown',
            age: a.patient?.dateOfBirth ? new Date().getFullYear() - new Date(a.patient.dateOfBirth).getFullYear() : 0,
            gender: a.patient?.gender || 'Unspecified',
            bloodType: 'N/A',
            lastVisit: 'Recent',
            allergies: []
          }
        };
      });

      console.log(`🩺 [DOCTOR DEBUG] Found ${mappedAppointments.length} appointments for ${startOfMonth.toLocaleString('default', { month: 'long' })}.`);
      setAppointments(mappedAppointments);
    } catch (error) {
      console.error('❌ Failed to fetch doctor appointments:', error);
    } finally {
      setLoading(false);
    }
  };

  // Re-fetch whenever the month changes in the calendar/view
  useEffect(() => {
    fetchAppointments();
  }, [currentDate.getMonth(), currentDate.getFullYear()]);

  useEffect(() => {
    socket.connect();
    const handleUpdate = () => fetchAppointments();
    
    socket.on('appointment:updated', handleUpdate);
    socket.on('queue:updated', handleUpdate);
    socket.on('queue:global_update', handleUpdate);
    
    return () => {
      socket.off('appointment:updated', handleUpdate);
      socket.off('queue:updated', handleUpdate);
      socket.off('queue:global_update', handleUpdate);
    };
  }, []);

  const filteredAppointments = useMemo(() => {
    // If in queue view, only show the appointments for the currently selected date
    if (viewMode === 'queue') {
       // Get current date string in local time, safely handling timezone shifting
      const localDateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(currentDate.getDate()).padStart(2, '0')}`;
      return appointments.filter(a => a.date === localDateStr);
    }
    return appointments;
  }, [appointments, viewMode, currentDate]);

  // Compute stats based ONLY on the filtered day's appointments for accuracy in Queue view
  const stats = useMemo(() => {
    // Only count for the CURRENTLY SELECTED date so the UI feels consistent
    return {
      total: filteredAppointments.length, 
      upcoming: filteredAppointments.filter(a => ['APPROVED', 'PENDING', 'SCHEDULED', 'RESCHEDULED'].includes(a.status)).length,
      completed: filteredAppointments.filter(a => a.status === 'COMPLETED').length,
    };
  }, [filteredAppointments]);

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
    handleStartConsultation,
    handleEndConsultation,
    loading,
    refresh: fetchAppointments
  };
};
