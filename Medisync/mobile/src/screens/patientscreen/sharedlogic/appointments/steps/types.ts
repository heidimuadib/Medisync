import { Doctor, TimeSlot } from '../types';

export type BookingStep = 'doctor' | 'datetime' | 'confirm';

export interface BookingState {
  currentStep: BookingStep;
  selectedDoctor: Doctor | null;
  selectedDate: string | null; // YYYY-MM-DD
  selectedTime: string | null; // HH:mm
  reasonForVisit?: string;
}

export interface UseBookingStepperReturn {
  state: BookingState;
  goTo: (step: BookingStep) => void;
  next: () => void;
  back: () => void;
  setDoctor: (doctor: Doctor | null) => void;
  setDate: (date: string | null) => void;
  setTime: (time: string | null) => void;
  setReason: (reason: string) => void;
  canProceed: boolean;
}

export interface UseSelectDoctorReturn {
  doctors: Doctor[];
  loading: boolean;
  error?: string;
  refresh: () => Promise<void>;
}

export interface UseSelectDateTimeReturn {
  date: string | null;
  setDate: (date: string) => void;
  slots: TimeSlot[];
  loading: boolean;
  error?: string;
  fetchSlots: (doctorId: string, date: string) => Promise<void>;
}

export interface UseConfirmBookingReturn {
  submitting: boolean;
  error?: string;
  submit: () => Promise<void>;
}


