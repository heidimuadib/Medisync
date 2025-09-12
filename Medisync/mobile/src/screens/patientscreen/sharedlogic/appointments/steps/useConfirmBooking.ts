import { useCallback, useState } from 'react';
import { patientAppointmentService } from '../../appointments/appointmentService';
import { UseConfirmBookingReturn, BookingState } from './types';

export const useConfirmBooking = (
  getState: () => BookingState,
  onSuccess?: (appointment?: any) => void
): UseConfirmBookingReturn => {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);

  const submit = useCallback(async () => {
    const state = getState();
    if (!state.selectedDoctor || !state.selectedDate || !state.selectedTime) {
      setError('Please complete all steps');
      return;
    }
    try {
      setSubmitting(true);
      setError(undefined);
      // Ensure backend-compatible time format HH:mm:ss
      const rawTime = state.selectedTime;
      const formattedTime = /\d{2}:\d{2}:\d{2}/.test(rawTime)
        ? rawTime
        : `${rawTime}:00`;

      const result = await patientAppointmentService.bookAppointment({
        doctorUserId: state.selectedDoctor.userId || state.selectedDoctor.id,
        appointmentDate: state.selectedDate,
        appointmentTime: formattedTime,
        reasonForVisit: state.reasonForVisit || undefined,
      } as any);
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


