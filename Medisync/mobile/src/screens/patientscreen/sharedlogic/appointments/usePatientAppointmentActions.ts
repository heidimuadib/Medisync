import { useState, useCallback } from 'react';
import { Alert, Platform } from 'react-native';
import {
  PatientAppointment,
  PatientAppointmentError,
  UsePatientAppointmentActionsReturn,
  PatientAppointmentActions,
  AppointmentBookingData
} from './types';
import { patientAppointmentService } from './appointmentService';

export const usePatientAppointmentActions = (): UsePatientAppointmentActionsReturn => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<PatientAppointmentError | null>(null);

  // Cancel appointment with confirmation
  const cancelAppointment = useCallback(async (appointmentId: string, reason?: string) => {
    try {
      setLoading(true);
      setError(null);

      const result = await patientAppointmentService.cancelAppointment(appointmentId, reason);
      
      if (Platform.OS === 'web') {
        // Web-specific success handling
        console.log('Appointment cancelled successfully:', result);
      } else {
        // Mobile-specific success handling
        Alert.alert('Success', 'Appointment cancelled successfully');
      }

      return result;
    } catch (err) {
      const error = err as PatientAppointmentError;
      setError(error);
      
      if (Platform.OS === 'web') {
        console.error('Error cancelling appointment:', error);
      } else {
        Alert.alert('Error', error.message);
      }
      
      throw error;
    } finally {
      setLoading(false);
    }
  }, []);

  // Cancel appointment with user input for reason
  const cancelWithReason = useCallback((appointment: PatientAppointment) => {
    if (Platform.OS === 'web') {
      const reason = prompt('Please provide a reason for cancellation (optional):');
      if (reason !== null) {
        cancelAppointment(appointment.id, reason);
      }
    } else {
      Alert.prompt(
        'Cancel Appointment',
        'Please provide a reason for cancellation (optional):',
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Confirm', 
            onPress: (reason) => cancelAppointment(appointment.id, reason)
          }
        ],
        'plain-text'
      );
    }
  }, [cancelAppointment]);

  // Reschedule appointment
  const rescheduleAppointment = useCallback(async (
    appointmentId: string, 
    newDate: string, 
    newTime: string
  ) => {
    try {
      setLoading(true);
      setError(null);

      const result = await patientAppointmentService.rescheduleAppointment(appointmentId, newDate, newTime);
      
      if (Platform.OS === 'web') {
        console.log('Appointment rescheduled successfully:', result);
      } else {
        Alert.alert('Success', 'Appointment rescheduled successfully');
      }

      return result;
    } catch (err) {
      const error = err as PatientAppointmentError;
      setError(error);
      
      if (Platform.OS === 'web') {
        console.error('Error rescheduling appointment:', error);
      } else {
        Alert.alert('Error', error.message);
      }
      
      throw error;
    } finally {
      setLoading(false);
    }
  }, []);

  // Check in to appointment
  const checkIn = useCallback(async (appointmentId: string) => {
    try {
      setLoading(true);
      setError(null);

      const result = await patientAppointmentService.checkInToAppointment(appointmentId);
      
      if (Platform.OS === 'web') {
        console.log('Checked in successfully:', result);
      } else {
        Alert.alert('Success', 'Checked in successfully');
      }

      return result;
    } catch (err) {
      const error = err as PatientAppointmentError;
      setError(error);
      
      if (Platform.OS === 'web') {
        console.error('Error checking in:', error);
      } else {
        Alert.alert('Error', error.message);
      }
      
      throw error;
    } finally {
      setLoading(false);
    }
  }, []);

  // Add notes to appointment
  const addNotes = useCallback(async (appointmentId: string, notes: string) => {
    try {
      setLoading(true);
      setError(null);

      const result = await patientAppointmentService.addAppointmentNotes(appointmentId, notes);
      
      if (Platform.OS === 'web') {
        console.log('Notes added successfully:', result);
      } else {
        Alert.alert('Success', 'Notes added successfully');
      }

      return result;
    } catch (err) {
      const error = err as PatientAppointmentError;
      setError(error);
      
      if (Platform.OS === 'web') {
        console.error('Error adding notes:', error);
      } else {
        Alert.alert('Error', error.message);
      }
      
      throw error;
    } finally {
      setLoading(false);
    }
  }, []);

  // Add notes with user input
  const addNotesWithInput = useCallback((appointment: PatientAppointment) => {
    if (Platform.OS === 'web') {
      const notes = prompt('Add notes for this appointment:', appointment.notes || '');
      if (notes !== null) {
        addNotes(appointment.id, notes);
      }
    } else {
      Alert.prompt(
        'Add Notes',
        'Add notes for this appointment:',
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Save', 
            onPress: (notes) => addNotes(appointment.id, notes || '')
          }
        ],
        'plain-text',
        appointment.notes || ''
      );
    }
  }, [addNotes]);

  // Book new appointment
  const bookNewAppointment = useCallback(async (appointmentData: AppointmentBookingData) => {
    try {
      setLoading(true);
      setError(null);

      const result = await patientAppointmentService.bookAppointment(appointmentData);
      
      if (Platform.OS === 'web') {
        console.log('Appointment booked successfully:', result);
      } else {
        Alert.alert('Success', 'Appointment booked successfully');
      }

      return result;
    } catch (err) {
      const error = err as PatientAppointmentError;
      setError(error);
      
      if (Platform.OS === 'web') {
        console.error('Error booking appointment:', error);
      } else {
        Alert.alert('Error', error.message);
      }
      
      throw error;
    } finally {
      setLoading(false);
    }
  }, []);

  // Get available actions for an appointment
  const getAvailableActions = useCallback((appointment: PatientAppointment) => {
    const actions: string[] = [];

    switch (appointment.status) {
      case 'SCHEDULED':
        if (appointment.canCancel) {
          actions.push('cancel');
        }
        if (appointment.canReschedule) {
          actions.push('reschedule');
        }
        if (appointment.canCheckIn) {
          actions.push('checkin');
        }
        actions.push('notes');
        break;
      case 'IN_PROGRESS':
        actions.push('notes');
        break;
      case 'COMPLETED':
        actions.push('notes');
        break;
      case 'CANCELLED':
        // No actions available for cancelled appointments
        break;
      case 'NO_SHOW':
        // No actions available for no-show appointments
        break;
    }

    return actions;
  }, []);

  // Show appointment details
  const showAppointmentDetails = useCallback((appointment: PatientAppointment) => {
    const firstName = (appointment as any)?.doctor?.first_name || (appointment as any)?.doctor?.firstName || '';
    const lastName = (appointment as any)?.doctor?.last_name || (appointment as any)?.doctor?.lastName || '';
    const details = `
Doctor: ${[firstName, lastName].filter(Boolean).join(' ')}
Date: ${appointment.appointmentDate || '—'}
Time: ${appointment.appointmentTime || '—'}
Status: ${appointment.status || '—'}
Reason: ${appointment.reasonForVisit || 'Not specified'}
${appointment.notes ? `Notes: ${appointment.notes}` : ''}
${appointment.queueNumber ? `Queue Number: ${appointment.queueNumber}` : ''}
    `.trim();

    if (Platform.OS === 'web') {
      alert(details);
    } else {
      Alert.alert('Appointment Details', details);
    }
  }, []);

  // Confirm action with user
  const confirmAction = useCallback((action: string, appointment: PatientAppointment) => {
    const actionMessages: Record<string, string> = {
      cancel: 'Are you sure you want to cancel this appointment?',
      reschedule: 'Do you want to reschedule this appointment?',
      checkin: 'Do you want to check in to this appointment?',
      notes: 'Do you want to add notes to this appointment?'
    };

    const message = actionMessages[action];
    if (!message) return;

    if (Platform.OS === 'web') {
      if (confirm(message)) {
        switch (action) {
          case 'cancel':
            cancelWithReason(appointment);
            break;
          case 'reschedule':
            // This would typically open a reschedule modal
            console.log('Reschedule appointment:', appointment.id);
            break;
          case 'checkin':
            checkIn(appointment.id);
            break;
          case 'notes':
            addNotesWithInput(appointment);
            break;
        }
      }
    } else {
      Alert.alert(
        'Confirm Action',
        message,
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Confirm', 
            onPress: () => {
              switch (action) {
                case 'cancel':
                  cancelWithReason(appointment);
                  break;
                case 'reschedule':
                  // This would typically open a reschedule modal
                  console.log('Reschedule appointment:', appointment.id);
                  break;
                case 'checkin':
                  checkIn(appointment.id);
                  break;
                case 'notes':
                  addNotesWithInput(appointment);
                  break;
              }
            }
          }
        ]
      );
    }
  }, [cancelWithReason, checkIn, addNotesWithInput]);

  return {
    cancelAppointment,
    cancelWithReason,
    rescheduleAppointment,
    checkIn,
    addNotes,
    addNotesWithInput,
    bookNewAppointment,
    getAvailableActions,
    showAppointmentDetails,
    confirmAction,
    loading,
    error
  };
};

