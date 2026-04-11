import { useState, useMemo } from 'react';
import { MOCK_DOCTOR_APPOINTMENTS, type DoctorAppointment, type AppointmentStatus } from './types';

export const useDoctorAppointmentState = () => {
  const [viewMode, setViewMode] = useState<'queue' | 'calendar'>('queue');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [appointments, setAppointments] = useState<DoctorAppointment[]>(MOCK_DOCTOR_APPOINTMENTS);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Initialize selectedId once appointments are loaded
  useMemo(() => {
    if (!selectedId && appointments.length > 0) {
      const active = appointments.find(a => a.status === 'IN_PROGRESS');
      setSelectedId(active ? active.id : appointments[0].id);
    }
  }, [appointments, selectedId]);

  const selectedAppointment = useMemo(() => 
    appointments.find(a => a.id === selectedId) || null
  , [appointments, selectedId]);

  const stats = useMemo(() => ({
    total: appointments.length,
    upcoming: appointments.filter(a => a.status === 'APPROVED').length,
    completed: appointments.filter(a => a.status === 'COMPLETED').length,
  }), [appointments]);

  const updateStatus = (id: string, newStatus: AppointmentStatus) => {
    setAppointments(prev => prev.map(a => a.id === id ? { ...a, status: newStatus } : a));
  };

  const handleStartConsultation = (id: string) => {
    updateStatus(id, 'IN_PROGRESS');
  };

  const handleEndConsultation = (id: string) => {
    updateStatus(id, 'COMPLETED');
  };

  return {
    viewMode,
    setViewMode,
    currentDate,
    setCurrentDate,
    appointments,
    selectedId,
    setSelectedId,
    selectedAppointment,
    stats,
    handleStartConsultation,
    handleEndConsultation
  };
};
