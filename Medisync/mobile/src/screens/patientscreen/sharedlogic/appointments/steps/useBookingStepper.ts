import { useCallback, useMemo, useState } from 'react';
import { BookingState, BookingStep, UseBookingStepperReturn } from './types';
import { Doctor } from '../types';

export const useBookingStepper = (initial?: Partial<BookingState>): UseBookingStepperReturn => {
  const [state, setState] = useState<BookingState>({
    currentStep: 'doctor',
    selectedDoctor: null,
    selectedDate: null,
    selectedTime: null,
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
    setState(prev => {
      const order: BookingStep[] = ['doctor', 'datetime', 'confirm'];
      const idx = order.indexOf(prev.currentStep);
      return { ...prev, currentStep: order[Math.max(idx - 1, 0)] };
    });
  }, []);

  const setDoctor = useCallback((doctor: Doctor | null) => {
    setState(prev => ({ ...prev, selectedDoctor: doctor }));
  }, []);

  const setDate = useCallback((date: string | null) => {
    setState(prev => ({ ...prev, selectedDate: date, selectedTime: date ? prev.selectedTime : null }));
  }, []);

  const setTime = useCallback((time: string | null) => {
    setState(prev => ({ ...prev, selectedTime: time }));
  }, []);

  const setReason = useCallback((reason: string) => {
    setState(prev => ({ ...prev, reasonForVisit: reason }));
  }, []);

  const canProceed = useMemo(() => {
    switch (state.currentStep) {
      case 'doctor':
        return !!state.selectedDoctor;
      case 'datetime':
        return !!state.selectedDate && !!state.selectedTime;
      case 'confirm':
        return true;
      default:
        return false;
    }
  }, [state]);

  return { state, goTo, next, back, setDoctor, setDate, setTime, setReason, canProceed };
};


