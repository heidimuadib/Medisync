import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Platform } from 'react-native';
import { fetchPatientAppointments as fetchAppointmentsService, fetchDoctors as fetchDoctorsService, bookAppointment as bookAppointmentService, cancelAppointment as cancelAppointmentService } from '../../../../services/patientService';

export type Appointment = {
  id: string;
  appointmentTime: string;
  appointmentReason?: string;
  doctorName?: string;
};

export type Doctor = {
  id: string;
  name: string;
  specialization: string;
};

export type BookingStep = 'doctor' | 'datetime' | 'confirm';

export type UseAppointmentLogicReturn = {
  // state
  loading: boolean;
  appointments: Appointment[];
  pastAppointments: Appointment[];
  activeTab: 'upcoming' | 'past';
  showBookingModal: boolean;
  showHistory: boolean;
  doctorList: Doctor[];
  selectedDoctor: Doctor | null;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  reason: string;
  bookingStep: BookingStep;

  // setters
  setActiveTab: (tab: 'upcoming' | 'past') => void;
  setShowBookingModal: (value: boolean) => void;
  setShowHistory: (value: boolean) => void;
  setSelectedDoctor: (doctor: Doctor | null) => void;
  setDate: (value: string) => void;
  setTime: (value: string) => void;
  setReason: (value: string) => void;
  setBookingStep: (step: BookingStep) => void;

  // actions
  handleBook: () => Promise<void>;
  handleCancel: (id: string) => Promise<void>;
  resetBooking: () => void;
  refreshAppointments: () => Promise<void>;

  // formatters
  formatAppointmentTime: (appointmentTime: string) => string;
  formatAppointmentDate: (appointmentTime: string) => string;
};

export function useAppointmentLogic(): UseAppointmentLogicReturn {
  const [loading, setLoading] = useState<boolean>(true);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [pastAppointments, setPastAppointments] = useState<Appointment[]>([]);
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past'>('upcoming');
  const [showBookingModal, setShowBookingModal] = useState<boolean>(false);
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const [doctorList, setDoctorList] = useState<Doctor[]>([]);
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [date, setDate] = useState<string>('');
  const [time, setTime] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [bookingStep, setBookingStep] = useState<BookingStep>('doctor');

  const fetchDoctors = useCallback(async (): Promise<Doctor[]> => {
    try {
      const resp = await fetchDoctorsService();
      const list = Array.isArray(resp) ? resp : [];
      return list.map((d: any) => ({
        id: d.id,
        name: d.name || `Dr. ${d.first_name ?? ''} ${d.last_name ?? ''}`.trim(),
        specialization: d.specialization || 'General Medicine',
      }));
    } catch (error) {
      console.error('Failed to fetch doctors:', error);
      return [];
    }
  }, []);

  const separateAppointments = useCallback((allAppointments: Appointment[]) => {
    const now = new Date();
    const upcoming: Appointment[] = [];
    const past: Appointment[] = [];

    allAppointments.forEach(appointment => {
      const appointmentDate = new Date(appointment.appointmentTime);
      if (appointmentDate >= now) {
        upcoming.push(appointment);
      } else {
        past.push(appointment);
      }
    });

    // Sort upcoming by date (earliest first)
    upcoming.sort((a, b) => new Date(a.appointmentTime).getTime() - new Date(b.appointmentTime).getTime());
    
    // Sort past by date (most recent first)
    past.sort((a, b) => new Date(b.appointmentTime).getTime() - new Date(a.appointmentTime).getTime());

    return { upcoming, past };
  }, []);

  const refreshAppointments = useCallback(async () => {
    try {
      const apps = await fetchAppointmentsService().catch(() => []);
      const allAppointments = Array.isArray(apps) ? (apps as Appointment[]) : [];
      const { upcoming, past } = separateAppointments(allAppointments);
      setAppointments(upcoming);
      setPastAppointments(past);
    } catch (e) {
      console.error('Error refreshing appointments:', e);
      Alert.alert('Error', 'Failed to refresh appointments');
    }
  }, [separateAppointments]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [apps, doctors] = await Promise.all([
          fetchAppointmentsService().catch(() => []),
          fetchDoctors(),
        ]);
        const allAppointments = Array.isArray(apps) ? (apps as Appointment[]) : [];
        const { upcoming, past } = separateAppointments(allAppointments);
        setAppointments(upcoming);
        setPastAppointments(past);
        setDoctorList(doctors);
      } catch (e) {
        console.error('Error loading appointments/doctors:', e);
        Alert.alert('Error', 'Failed to load appointments');
      } finally {
        setLoading(false);
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleBook = useCallback(async () => {
    try {
      if (!selectedDoctor?.id || !date || !time) {
        Alert.alert('Missing info', 'Please pick doctor, date and time');
        return;
      }
      await bookAppointmentService({
        doctorUserId: selectedDoctor.id,
        appointmentDate: date,
        appointmentTime: time,
        reasonForVisit: reason || undefined,
      });
      Alert.alert('Booked', 'Appointment booked successfully');
      // refresh list
      await refreshAppointments();
      setSelectedDoctor(null);
      setDate('');
      setTime('');
      setReason('');
      setShowBookingModal(false);
      setBookingStep('doctor');
    } catch (e: any) {
      Alert.alert('Failed', e?.response?.data?.message || e?.message || 'Booking failed');
    }
  }, [date, reason, selectedDoctor?.id, time]);

  const handleCancel = useCallback(async (id: string) => {
    try {
      await cancelAppointmentService(id);
      await refreshAppointments();
    } catch (e: any) {
      Alert.alert('Failed', e?.response?.data?.message || e?.message || 'Cancel failed');
    }
  }, [refreshAppointments]);

  const resetBooking = useCallback(() => {
    setShowBookingModal(false);
    setSelectedDoctor(null);
    setDate('');
    setTime('');
    setReason('');
    setBookingStep('doctor');
  }, []);

  const formatAppointmentTime = useCallback((appointmentTime: string) => {
    try {
      const d = new Date(appointmentTime);
      return d.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
    } catch {
      return appointmentTime;
    }
  }, []);

  const formatAppointmentDate = useCallback((appointmentTime: string) => {
    try {
      const d = new Date(appointmentTime);
      return d.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    } catch {
      return appointmentTime;
    }
  }, []);

  return {
    loading,
    appointments,
    pastAppointments,
    activeTab,
    showBookingModal,
    showHistory,
    doctorList,
    selectedDoctor,
    date,
    time,
    reason,
    bookingStep,
    setActiveTab,
    setShowBookingModal,
    setShowHistory,
    setSelectedDoctor,
    setDate,
    setTime,
    setReason,
    setBookingStep,
    handleBook,
    handleCancel,
    resetBooking,
    refreshAppointments,
    formatAppointmentTime,
    formatAppointmentDate,
  };
}


