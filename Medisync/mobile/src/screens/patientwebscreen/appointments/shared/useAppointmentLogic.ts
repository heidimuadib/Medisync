import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Platform } from 'react-native';
import axios from 'axios';
import { getApiUrl } from '../../../../utils/networkConfig';
import { fetchPatientAppointments as fetchAppointmentsService } from '../../../../services/patientService';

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
  activeTab: 'upcoming' | 'past';
  showBookingModal: boolean;
  doctorList: Doctor[];
  selectedDoctor: Doctor | null;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  reason: string;
  bookingStep: BookingStep;

  // setters
  setActiveTab: (tab: 'upcoming' | 'past') => void;
  setShowBookingModal: (value: boolean) => void;
  setSelectedDoctor: (doctor: Doctor | null) => void;
  setDate: (value: string) => void;
  setTime: (value: string) => void;
  setReason: (value: string) => void;
  setBookingStep: (step: BookingStep) => void;

  // actions
  handleBook: () => Promise<void>;
  handleCancel: (id: string) => Promise<void>;
  resetBooking: () => void;

  // formatters
  formatAppointmentTime: (appointmentTime: string) => string;
  formatAppointmentDate: (appointmentTime: string) => string;
};

const getWebToken = (): string | null => {
  try {
    if (Platform.OS === 'web') {
      return (
        (typeof sessionStorage !== 'undefined' && sessionStorage.getItem('access_token')) ||
        (typeof localStorage !== 'undefined' && localStorage.getItem('access_token')) ||
        null
      );
    }
  } catch {
    // ignore storage errors
  }
  return null;
};

export function useAppointmentLogic(): UseAppointmentLogicReturn {
  const [loading, setLoading] = useState<boolean>(true);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past'>('upcoming');
  const [showBookingModal, setShowBookingModal] = useState<boolean>(false);
  const [doctorList, setDoctorList] = useState<Doctor[]>([]);
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [date, setDate] = useState<string>('');
  const [time, setTime] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [bookingStep, setBookingStep] = useState<BookingStep>('doctor');

  const authHeaders = useMemo(() => {
    const token = getWebToken();
    return token
      ? {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      : undefined;
  }, []);

  const fetchDoctors = useCallback(async (): Promise<Doctor[]> => {
    try {
      const resp = await axios.get(getApiUrl('/users/doctors'), authHeaders);
      const list = Array.isArray(resp.data) ? resp.data : [];
      return list.map((d: any) => ({
        id: d.id,
        name: d.name || `Dr. ${d.first_name ?? ''} ${d.last_name ?? ''}`.trim(),
        specialization: d.specialization || 'General Medicine',
      }));
    } catch (error) {
      console.error('Failed to fetch doctors:', error);
      return [];
    }
  }, [authHeaders]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [apps, doctors] = await Promise.all([
          fetchAppointmentsService().catch(() => []),
          fetchDoctors(),
        ]);
        setAppointments(Array.isArray(apps) ? (apps as Appointment[]) : []);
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
      await axios.post(
        getApiUrl('/patient/appointments'),
        {
          doctorUserId: selectedDoctor.id,
          appointmentDate: date,
          appointmentTime: time,
          reasonForVisit: reason || undefined,
        },
        authHeaders
      );
      Alert.alert('Booked', 'Appointment booked successfully');
      // refresh list
      const apps = await fetchAppointmentsService().catch(() => []);
      setAppointments(Array.isArray(apps) ? (apps as Appointment[]) : []);
      setSelectedDoctor(null);
      setDate('');
      setTime('');
      setReason('');
      setShowBookingModal(false);
      setBookingStep('doctor');
    } catch (e: any) {
      Alert.alert('Failed', e?.response?.data?.message || e?.message || 'Booking failed');
    }
  }, [authHeaders, date, reason, selectedDoctor?.id, time]);

  const handleCancel = useCallback(async (id: string) => {
    try {
      await axios.delete(getApiUrl(`/patient/appointments/${id}`), authHeaders);
      setAppointments(prev => prev.filter(a => a.id !== id));
    } catch (e: any) {
      Alert.alert('Failed', e?.response?.data?.message || e?.message || 'Cancel failed');
    }
  }, [authHeaders]);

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
    activeTab,
    showBookingModal,
    doctorList,
    selectedDoctor,
    date,
    time,
    reason,
    bookingStep,
    setActiveTab,
    setShowBookingModal,
    setSelectedDoctor,
    setDate,
    setTime,
    setReason,
    setBookingStep,
    handleBook,
    handleCancel,
    resetBooking,
    formatAppointmentTime,
    formatAppointmentDate,
  };
}


