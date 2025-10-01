import { useCallback, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../../../services/api';

export type CalendarView = 'day' | 'week' | 'month';

export interface AdminDoctorSummary {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
}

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
  const [selectedDoctorId, setSelectedDoctorId] = useState<string | 'ALL'>('ALL');
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [view, setView] = useState<CalendarView>('week');
  const [searchTerm, setSearchTerm] = useState('');
  const [isReassignOpen, setIsReassignOpen] = useState(false);
  const [isBookingOpen, setIsBookingOpen] = useState(false);

  // Doctors for filters and reassignments
  const { data: doctors = [], isLoading: loadingDoctors } = useQuery<AdminDoctorSummary[]>({
    queryKey: ['admin-appt-doctors'],
    queryFn: async () => {
      const { data } = await api.get('/admin/users', { params: { role: 'DOCTOR' } });
      return data as AdminDoctorSummary[];
    }
  });

  // Appointments - placeholder wiring; backend admin endpoint to be added
  const { data: appointments = [], isLoading: loadingAppointments } = useQuery<AdminAppointment[]>({
    queryKey: ['admin-appt-appointments', selectedDoctorId, selectedDate.toDateString(), view],
    queryFn: async () => {
      const { data } = await api.get('/admin/appointments', {
        params: {
          doctorId: selectedDoctorId !== 'ALL' ? selectedDoctorId : undefined,
          date: selectedDate.toISOString().split('T')[0],
          view,
        },
      });
      return data as AdminAppointment[];
    }
  });

  const filteredDoctors = useMemo(() => {
    if (!searchTerm) return doctors;
    const term = searchTerm.toLowerCase();
    return doctors.filter(d => 
      d.first_name.toLowerCase().includes(term) ||
      d.last_name.toLowerCase().includes(term) ||
      d.email.toLowerCase().includes(term)
    );
  }, [doctors, searchTerm]);

  const handleChangeView = useCallback((next: CalendarView) => setView(next), []);
  const handleChangeDate = useCallback((next: Date) => setSelectedDate(next), []);
  const handleChangeDoctor = useCallback((id: string | 'ALL') => setSelectedDoctorId(id), []);

  return {
    // data
    doctors: filteredDoctors,
    appointments,
    loadingDoctors,
    loadingAppointments,

    // ui state
    selectedDoctorId,
    selectedDate,
    view,
    searchTerm,
    isReassignOpen,
    isBookingOpen,

    // handlers
    setSearchTerm,
    setIsReassignOpen,
    setIsBookingOpen,
    handleChangeView,
    handleChangeDate,
    handleChangeDoctor,
  };
}


