import { useCallback, useState } from 'react';
import { appointmentService } from '../services';
import { BookingState } from './useBookingStepper';

export interface UseConfirmBookingReturn {
  submitting: boolean;
  error: string | undefined;
  submit: () => Promise<void>;
}

export const useConfirmBooking = (
  getState: () => BookingState,
  onSuccess?: (appointment?: any) => void,
  onOptimisticUpdate?: (appointment: any) => void
): UseConfirmBookingReturn => {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);

  const submit = useCallback(async () => {
    const state = getState();
    if (!state.selectedDoctor || !state.selectedDate) {
      setError('Please complete all steps');
      return;
    }
    try {
      setSubmitting(true);
      setError(undefined);

      const bookingData = {
        doctorUserId: state.selectedDoctor.userId || state.selectedDoctor.id,
        doctorId: state.selectedDoctor.id,
        appointmentDate: state.selectedDate,
        reasonForVisit: state.reasonForVisit || undefined,
      };

      // Optimistic update - immediately add to UI
      const optimisticAppointment = {
        id: `temp-${Date.now()}`,
        doctor: state.selectedDoctor,
        appointmentDate: state.selectedDate,
        status: 'PENDING',
        reasonForVisit: state.reasonForVisit,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        canCancel: true,
        canReschedule: false,
        canCheckIn: false,
      };
      
      onOptimisticUpdate && onOptimisticUpdate(optimisticAppointment);

      const result = await appointmentService.bookAppointment(bookingData as any);
      if ((result as any)?.success === false) {
        throw new Error((result as any)?.message || 'Booking failed');
      }
      onSuccess && onSuccess((result as any)?.appointment);
    } catch (err: any) {
      setError(err?.message || 'Failed to book appointment');
    } finally {
      setSubmitting(false);
    }
  }, [getState, onSuccess]);

  return { submitting, error, submit };
};
