import { useCallback, useState } from 'react';
import { Alert } from 'react-native';
import { bookAppointment as bookAppointmentService } from '../../../../services/patientService';

export type BookingStep = 'doctor' | 'datetime' | 'confirm';

export interface Doctor {
  id: string;
  name: string;
  specialization: string;
}

export interface UseBookingLogicProps {
  onBookingComplete: () => void;
  onBookingError: (error: string) => void;
}

export interface UseBookingLogicReturn {
  // State
  bookingStep: BookingStep;
  selectedDoctor: Doctor | null;
  selectedDate: Date | null;
  selectedTime: string | null;
  reason: string;
  isLoading: boolean;

  // Actions
  setBookingStep: (step: BookingStep) => void;
  setSelectedDoctor: (doctor: Doctor | null) => void;
  setSelectedDate: (date: Date | null) => void;
  setSelectedTime: (time: string | null) => void;
  setReason: (reason: string) => void;
  
  // Booking flow
  handleDoctorSelect: (doctor: Doctor) => void;
  handleDateSelect: (date: Date) => void;
  handleTimeSelect: (time: string) => void;
  handleNext: () => void;
  handleBack: () => void;
  handleConfirmBooking: () => Promise<void>;
  resetBooking: () => void;

  // Validation
  canProceedToNext: () => boolean;
  canProceedToConfirm: () => boolean;
  getCompletedSteps: () => BookingStep[];
}

function isFutureDateTime(date: Date | null, time: string | null): boolean {
  if (!date || !time) return false;
  if (!/^[0-9]{2}:[0-9]{2}$/.test(time)) return false; // must be HH:mm
  const [hours, minutes] = time.split(':').map(Number);
  if (isNaN(hours) || isNaN(minutes)) return false;
  const dateTime = new Date(date);
  dateTime.setHours(hours, minutes, 0, 0);
  return dateTime.getTime() > Date.now();
}

function combineDateAndTime(date: Date, time: string): string {
  const [hours, minutes] = time.split(':').map(Number);
  const combined = new Date(date);
  combined.setHours(hours, minutes, 0, 0);
  return combined.toISOString();
}

export function useBookingLogic({
  onBookingComplete,
  onBookingError
}: UseBookingLogicProps): UseBookingLogicReturn {
  
  const [bookingStep, setBookingStep] = useState<BookingStep>('doctor');
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [reason, setReason] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const handleDoctorSelect = useCallback((doctor: Doctor) => {
    setSelectedDoctor(doctor);
    setBookingStep('datetime');
  }, []);

  const handleDateSelect = useCallback((date: Date) => {
    console.log('Date selected:', date.toISOString());
    setSelectedDate(date);
    setSelectedTime(null); // Reset time when date changes
  }, []);

  const handleTimeSelect = useCallback((time: string) => {
    console.log('Time selected:', time);
    setSelectedTime(time);
  }, []);

  const canProceedToConfirm = useCallback(() => {
    return (
      selectedDoctor !== null &&
      selectedDate instanceof Date &&
      !isNaN(selectedDate.getTime()) &&
      typeof selectedTime === 'string' &&
      selectedTime.length === 5 &&
      isFutureDateTime(selectedDate, selectedTime)
    );
  }, [selectedDoctor, selectedDate, selectedTime]);

  const handleNext = useCallback(() => {
    console.log('handleNext called:', {
      bookingStep,
      selectedDoctor: selectedDoctor?.name,
      selectedDate: selectedDate?.toISOString(),
      selectedTime,
      canProceed: canProceedToConfirm()
    });
    
    if (bookingStep === 'datetime' && canProceedToConfirm()) {
      console.log('Proceeding to confirm step');
      setBookingStep('confirm');
    } else {
      console.log('Cannot proceed to next step');
    }
  }, [bookingStep, canProceedToConfirm, selectedDoctor, selectedDate, selectedTime]);

  const handleBack = useCallback(() => {
    if (bookingStep === 'datetime') {
      setBookingStep('doctor');
    } else if (bookingStep === 'confirm') {
      setBookingStep('datetime');
    }
  }, [bookingStep]);

  const canProceedToNext = useCallback(() => {
    switch (bookingStep) {
      case 'doctor':
        return selectedDoctor !== null;
      case 'datetime':
        return selectedDate !== null && selectedTime !== null;
      case 'confirm':
        return true;
      default:
        return false;
    }
  }, [bookingStep, selectedDoctor, selectedDate, selectedTime]);

  const getCompletedSteps = useCallback((): BookingStep[] => {
    const completed: BookingStep[] = [];
    if (selectedDoctor) completed.push('doctor');
    if (selectedDate && selectedTime) completed.push('datetime');
    return completed;
  }, [selectedDoctor, selectedDate, selectedTime]);

  const handleConfirmBooking = useCallback(async () => {
    if (!canProceedToConfirm()) {
      Alert.alert('Missing Information', 'Please select doctor, date, and time');
      return;
    }

    setIsLoading(true);
    try {
      // Send appointmentDate and appointmentTime as separate fields
      await bookAppointmentService({
        doctorUserId: selectedDoctor!.id,
        appointmentDate: selectedDate!.toISOString().slice(0, 10), // "YYYY-MM-DD"
        appointmentTime: selectedTime!, // "HH:mm"
        reasonForVisit: reason || undefined,
      });
      Alert.alert('Success', 'Appointment booked successfully!');
      onBookingComplete();
      resetBooking();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Booking failed';
      onBookingError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [canProceedToConfirm, onBookingComplete, onBookingError, selectedDoctor, selectedDate, selectedTime, reason]);

  const resetBooking = useCallback(() => {
    setBookingStep('doctor');
    setSelectedDoctor(null);
    setSelectedDate(null);
    setSelectedTime(null);
    setReason('');
    setIsLoading(false);
  }, []);

  return {
    // State
    bookingStep,
    selectedDoctor,
    selectedDate,
    selectedTime,
    reason,
    isLoading,

    // Actions
    setBookingStep,
    setSelectedDoctor,
    setSelectedDate,
    setSelectedTime,
    setReason,

    // Booking flow
    handleDoctorSelect,
    handleDateSelect,
    handleTimeSelect,
    handleNext,
    handleBack,
    handleConfirmBooking,
    resetBooking,

    // Validation
    canProceedToNext,
    canProceedToConfirm,
    getCompletedSteps
  };
}
