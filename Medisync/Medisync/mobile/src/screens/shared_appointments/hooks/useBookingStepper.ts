import { useCallback, useMemo, useState } from 'react';
import { Doctor } from '../types';

export type BookingStep = 'doctor' | 'datetime' | 'confirm';

export interface BookingState {
  currentStep: BookingStep;
  selectedDoctor: Doctor | null;
  selectedDate: string | null;
  reasonForVisit: string;
  selectedPatientId?: string;
  initialPatientInfo?: {
    email?: string;
    firstName?: string;
    middleName?: string;
    lastName?: string;
    phone?: string;
    address?: string;
    gender?: string;
    dateOfBirth?: string;
  };
}

export interface UseBookingStepperReturn {
  state: BookingState;
  goTo: (step: BookingStep) => void;
  next: () => void;
  back: () => void;
  setDoctor: (doctor: Doctor | null) => void;
  setDate: (date: string | null) => void;
  setReason: (reason: string) => void;
  setSelectedPatientId: (patientId: string | undefined) => void;
  canProceed: boolean;
  reset: () => void;
}

export const useBookingStepper = (initial?: Partial<BookingState>): UseBookingStepperReturn => {
  const [state, setState] = useState<BookingState>({
    currentStep: 'doctor',
    selectedDoctor: null,
    selectedDate: null,
    reasonForVisit: '',
    ...initial,
  });

  const goTo = useCallback((step: BookingStep) => {
    setState(prev => ({ ...prev, currentStep: step }));
  }, []);

  const next = useCallback(() => {
    setState(prev => {
      const order: BookingStep[] = ['doctor', 'datetime', 'confirm'];
      const idx = order.indexOf(prev.currentStep);
      return { ...prev, currentStep: order[Math.min(idx + 1, order.length - 1)] };
    });
  }, []);

  const back = useCallback(() => {
    console.log('🔍 DEBUG: useBookingStepper back() called');
    setState(prev => {
      const order: BookingStep[] = ['doctor', 'datetime', 'confirm'];
      const idx = order.indexOf(prev.currentStep);
      const newStep = order[Math.max(idx - 1, 0)];
      console.log('🔍 DEBUG: Moving from step', prev.currentStep, 'to step', newStep);
      return { ...prev, currentStep: newStep };
    });
  }, []);

  const setDoctor = useCallback((doctor: Doctor | null) => {
    setState(prev => ({ ...prev, selectedDoctor: doctor }));
  }, []);

  const setDate = useCallback((date: string | null) => {
    setState(prev => ({ ...prev, selectedDate: date }));
  }, []);

  const setReason = useCallback((reason: string) => {
    setState(prev => ({ ...prev, reasonForVisit: reason }));
  }, []);

  const setSelectedPatientId = useCallback((patientId: string | undefined) => {
    setState(prev => ({ ...prev, selectedPatientId: patientId }));
  }, []);

  const reset = useCallback(() => {
    setState({
      currentStep: 'doctor',
      selectedDoctor: null,
      selectedDate: null,
      reasonForVisit: '',
      selectedPatientId: undefined,
    });
  }, []);

  const canProceed = useMemo(() => {
    switch (state.currentStep) {
      case 'doctor':
        return !!state.selectedDoctor;
      case 'datetime':
        return !!state.selectedDate;
      case 'confirm':
        return !!state.selectedDoctor && !!state.selectedDate;
      default:
        return false;
    }
  }, [state.currentStep, state.selectedDoctor, state.selectedDate]);

  return {
    state,
    goTo,
    next,
    back,
    setDoctor,
    setDate,
    setReason,
    setSelectedPatientId,
    canProceed,
    reset,
  };
};
