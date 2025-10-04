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
  onSuccess?: (appointment?: any) => void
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

      console.log('Booking appointment with data:', bookingData);
      console.log('Selected doctor:', state.selectedDoctor);
      console.log('Doctor userId being sent:', bookingData.doctorUserId);
      console.log('Doctor id being sent:', state.selectedDoctor.id);

      const result = await appointmentService.bookAppointment(bookingData as any);
      
      if ((result as any)?.success === false) {
        throw new Error((result as any)?.message || 'Booking failed');
      }
      onSuccess && onSuccess((result as any)?.appointment);
    } catch (err: any) {
      console.error('Booking error:', err);
      setError(err?.message || 'Failed to book appointment');
    } finally {
      setSubmitting(false);
    }
  }, [getState, onSuccess]);

  return { submitting, error, submit };
};
