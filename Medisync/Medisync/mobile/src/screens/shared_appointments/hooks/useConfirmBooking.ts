import { useCallback, useState } from 'react';
import { appointmentService } from '../services';
import { BookingState } from './useBookingStepper';
import { useAppointmentContext } from '../context/AppointmentContext';

export interface UseConfirmBookingReturn {
  submitting: boolean;
  error: string | undefined;
  submit: () => Promise<void>;
}

export const useConfirmBooking = (
  getState: () => BookingState,
  onSuccess?: (appointment?: any) => void,
  onOptimisticUpdate?: (appointment: any) => void,
  appointmentTarget?: 'SELF' | 'DEPENDENT',
  primaryPatientInfo?: {
    firstName?: string;
    middleName?: string;
    lastName?: string;
    phone?: string;
    gender?: string;
    dateOfBirth?: string;
    address?: string;
  },
  onError?: (message: string) => void
): UseConfirmBookingReturn => {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);
  const { replaceAppointment, refreshAppointments } = useAppointmentContext();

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
        // Include patient info in optimistic state to prevent "No patient info" flash
        patient: state.initialPatientInfo ? {
          firstName: state.initialPatientInfo.firstName,
          lastName: state.initialPatientInfo.lastName,
          email: state.initialPatientInfo.email,
        } : undefined,
      };
      
      onOptimisticUpdate && onOptimisticUpdate(optimisticAppointment);

      // If this flow is triggered from staff (state.initialPatientInfo present implies staff modal),
      // call the staff API to auto-approve; else use patient booking API.
      let result: any;
      if (state.initialPatientInfo) {
        const staffPayload: any = {
          patientEmail: state.initialPatientInfo.email as string,
          target: appointmentTarget || 'SELF',
          doctorUserId: bookingData.doctorUserId,
          doctorId: bookingData.doctorId,
          appointmentDate: bookingData.appointmentDate,
          reasonForVisit: bookingData.reasonForVisit,
        };

        // Add primary patient info
        if (appointmentTarget === 'SELF') {
          staffPayload.primary_first_name = state.initialPatientInfo.firstName;
          staffPayload.primary_middle_name = (state.initialPatientInfo as any).middleName;
          staffPayload.primary_last_name = state.initialPatientInfo.lastName;
          staffPayload.primary_phone = state.initialPatientInfo.phone;
          staffPayload.primary_gender = (state.initialPatientInfo as any).gender;
          staffPayload.primary_dob = (state.initialPatientInfo as any).dateOfBirth;
          staffPayload.primary_address = state.initialPatientInfo.address;
        } else if (appointmentTarget === 'DEPENDENT') {
          // Add primary patient info (guardian)
          if (primaryPatientInfo) {
            staffPayload.primary_first_name = primaryPatientInfo.firstName;
            staffPayload.primary_middle_name = (primaryPatientInfo as any).middleName;
            staffPayload.primary_last_name = primaryPatientInfo.lastName;
            staffPayload.primary_phone = primaryPatientInfo.phone;
            staffPayload.primary_gender = primaryPatientInfo.gender;
            staffPayload.primary_dob = primaryPatientInfo.dateOfBirth;
            staffPayload.primary_address = primaryPatientInfo.address;
          }
          
          // Add dependent patient info
          staffPayload.dependent_first_name = state.initialPatientInfo.firstName;
          staffPayload.dependent_middle_name = (state.initialPatientInfo as any).middleName;
          staffPayload.dependent_last_name = state.initialPatientInfo.lastName;
          staffPayload.dependent_phone = state.initialPatientInfo.phone;
          staffPayload.dependent_gender = (state.initialPatientInfo as any).gender;
          staffPayload.dependent_dob = (state.initialPatientInfo as any).dateOfBirth;
          staffPayload.dependent_address = state.initialPatientInfo.address;
          staffPayload.dependent_relationship = (state.initialPatientInfo as any).relationship || 'SON';
        }

        result = await appointmentService.staffCreateAppointment(staffPayload);
      } else {
        result = await appointmentService.bookAppointment(bookingData as any);
      }
      
      if ((result as any)?.success === false) {
        throw new Error((result as any)?.message || 'Booking failed');
      }
      
      // Auto-join to queue ONLY if appointment is for today AND is APPROVED
      // Patient-booked appointments start as PENDING (need staff approval first)
      // Staff-created appointments are auto-approved by the backend, so they will pass this check
      const appointment = (result as any)?.appointment;
      if (appointment && appointment.appointmentDate) {
        const appointmentDate = new Date(appointment.appointmentDate);
        const today = new Date();
        const isToday = appointmentDate.toDateString() === today.toDateString();
        const isApproved = appointment.status === 'APPROVED';
        
        if (isToday && isApproved && appointment.doctor && appointment.doctor.userId) {
          // Import joinWalkInQueueAsStaff dynamically to avoid circular imports
          const { joinWalkInQueueAsStaff } = await import('../../shared_queueing/services/queue.service');
          
          try {
            // Determine the target type based on appointment data
            const target = appointment.patientType || (appointment.dependent_first_name ? 'DEPENDENT' : 'SELF');
            
            // Prepare extra fields for dependent appointments
            let extraFields = {};
            if (target === 'DEPENDENT' && appointment.dependent_first_name) {
              extraFields = {
                dependent_first_name: appointment.dependent_first_name,
                dependent_last_name: appointment.dependent_last_name,
                dependent_relationship: appointment.dependent_relationship || 'SON',
              };
            }
            
            // Run auto-join in background without awaiting it to keep booking fast
            joinWalkInQueueAsStaff(
              appointment.doctor.userId,
              appointment.patientEmail || appointment.patient?.email,
              appointment.reasonForVisit || 'Auto-joined from appointment',
              target,
              extraFields
            ).catch(err => console.log('Auto-join background error:', err));
          } catch (error) {
            console.log('Auto-join preparation failed:', error);
          }
        }
      }
      
      if ((result as any)?.appointment && optimisticAppointment.id) {
        // Normalize the response to ensure nested patient/doctor objects are handled
        const normalized = appointmentService.normalizePatientAppointment?.((result as any).appointment) || (result as any).appointment;
        replaceAppointment(optimisticAppointment.id, normalized);
        // Instant trigger of background refresh to sync everything
        refreshAppointments();
      }
      
      onSuccess && onSuccess((result as any)?.appointment);
    } catch (err: any) {
      const errorMessage = err?.message || 'Failed to book appointment';
      setError(errorMessage);
      onError && onError(errorMessage);
    } finally {
      setSubmitting(false);
    }
  }, [getState, onSuccess, onError, replaceAppointment, refreshAppointments, appointmentTarget, primaryPatientInfo]);

  return { submitting, error, submit };
};
