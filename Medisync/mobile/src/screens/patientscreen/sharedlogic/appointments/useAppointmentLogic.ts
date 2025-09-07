import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Platform } from 'react-native';
import { fetchPatientAppointments as fetchAppointmentsService, fetchDoctors as fetchDoctorsService, bookAppointment as bookAppointmentService, cancelAppointment as cancelAppointmentService } from '../../../../services/patientService';
import { useAppointmentFormatting } from './useAppointmentFormatting';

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

  // Use the formatting hook
  const { formatAppointmentTime, formatAppointmentDate, separateAppointments } = useAppointmentFormatting();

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

  const refreshAppointments = useCallback(async () => {
    try {
      console.log('Refreshing appointments...');
      const apps = await fetchAppointmentsService().catch((error) => {
        console.error('Failed to fetch appointments:', error);
        return [];
      });
      
      // Validate that we got an array
      if (!Array.isArray(apps)) {
        console.warn('Appointments data is not an array:', apps);
        setAppointments([]);
        setPastAppointments([]);
        return;
      }
      
      const allAppointments = apps as Appointment[];
      console.log('Fetched appointments:', allAppointments);
      
      const { upcoming, past } = separateAppointments(allAppointments);
      console.log('Separated appointments - upcoming:', upcoming.length, 'past:', past.length);
      
      setAppointments(upcoming);
      setPastAppointments(past);
    } catch (e) {
      console.error('Error refreshing appointments:', e);
      Alert.alert('Error', 'Failed to refresh appointments');
      // Set empty arrays to prevent UI issues
      setAppointments([]);
      setPastAppointments([]);
    }
  }, [separateAppointments]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [apps, doctors] = await Promise.all([
          fetchAppointmentsService().catch((error) => {
            console.error('Failed to fetch appointments:', error);
            return [];
          }),
          fetchDoctors(),
        ]);
        
        // Validate appointments data
        const allAppointments = Array.isArray(apps) ? (apps as Appointment[]) : [];
        console.log('Initial load - appointments:', allAppointments);
        
        const { upcoming, past } = separateAppointments(allAppointments);
        setAppointments(upcoming);
        setPastAppointments(past);
        setDoctorList(doctors);
      } catch (e) {
        console.error('Error loading appointments/doctors:', e);
        Alert.alert('Error', 'Failed to load appointments');
        // Set empty arrays to prevent UI issues
        setAppointments([]);
        setPastAppointments([]);
        setDoctorList([]);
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
        // If the modal-driven booking flow is active, avoid double-alerting.
        if (showBookingModal) {
          return;
        }
        Alert.alert('Missing info', 'Please pick doctor, date and time');
        return;
      }
      
      console.log('Booking appointment with:', {
        doctorUserId: selectedDoctor.id,
        appointmentDate: date,
        appointmentTime: time,
        reasonForVisit: reason || undefined,
      });
      
      await bookAppointmentService({
        doctorUserId: selectedDoctor.id,
        appointmentDate: date,
        appointmentTime: time,
        reasonForVisit: reason || undefined,
      });
      
      Alert.alert('Booked', 'Appointment booked successfully');
      
      // Reset form
      setSelectedDoctor(null);
      setDate('');
      setTime('');
      setReason('');
      setShowBookingModal(false);
      setBookingStep('doctor');
      
      // Refresh appointments list
      await refreshAppointments();
    } catch (e: any) {
      console.error('Booking error:', e);
      Alert.alert('Failed', e?.response?.data?.message || e?.message || 'Booking failed');
    }
  }, [date, reason, selectedDoctor?.id, time, refreshAppointments, showBookingModal]);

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


