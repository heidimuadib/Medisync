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
        patientId: state.selectedPatientId,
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

      // If this flow is triggered from staff (state.initialPatientInfo present implies staff modal),
      // call the staff API to auto-approve; else use patient booking API.
      let result: any;
      if (state.initialPatientInfo) {
        result = await appointmentService.staffCreateAppointment({
          patientEmail: state.initialPatientInfo.email as string,
          firstName: state.initialPatientInfo.firstName,
          middleName: (state.initialPatientInfo as any).middleName,
          lastName: state.initialPatientInfo.lastName,
          phone: state.initialPatientInfo.phone,
          address: state.initialPatientInfo.address,
          gender: (state.initialPatientInfo as any).gender,
          dateOfBirth: (state.initialPatientInfo as any).dateOfBirth,
          doctorUserId: bookingData.doctorUserId,
          doctorId: bookingData.doctorId,
          appointmentDate: bookingData.appointmentDate,
          reasonForVisit: bookingData.reasonForVisit,
        } as any);
      } else {
        result = await appointmentService.bookAppointment(bookingData as any);
      }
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
