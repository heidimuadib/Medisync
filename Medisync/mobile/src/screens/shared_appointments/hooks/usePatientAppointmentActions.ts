import { useState, useCallback } from 'react';
import { Alert } from 'react-native';
import { PatientAppointment, AppointmentStatus, AppointmentError } from '../types/appointment.types';
import { appointmentService } from '../services/appointment.service';

interface UsePatientAppointmentActionsReturn {
  cancelWithReason: (appointment: PatientAppointment) => void;
  addNotesWithInput: (appointment: PatientAppointment) => void;
  showAppointmentDetails: (appointment: PatientAppointment) => void;
  confirmAction: (action: string, appointment: PatientAppointment) => void;
  loading: boolean;
  error: AppointmentError | null;
}

export const usePatientAppointmentActions = (): UsePatientAppointmentActionsReturn => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<AppointmentError | null>(null);

  // Generic action handler
  const handleAction = useCallback(async (
    action: () => Promise<any>,
    successMessage?: string,
    errorMessage?: string
  ) => {
    try {
      setLoading(true);
      setError(null);
      
      const result = await action();
      
      if (successMessage) {
        Alert.alert('Success', successMessage);
      }
      
      return result;
    } catch (err) {
      const error = err as AppointmentError;
      setError(error);
      console.error('Patient appointment action error:', error);
      
      const message = errorMessage || error.message || 'An error occurred';
      Alert.alert('Error', message);
      
      throw error;
    } finally {
      setLoading(false);
    }
  }, []);

  // Cancel appointment with reason
  const cancelWithReason = useCallback((appointment: PatientAppointment) => {
    Alert.prompt(
      'Cancel Appointment',
      'Please provide a reason for cancellation:',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async (reason?: string) => {
            if (!reason || !reason.trim()) {
              Alert.alert('Error', 'Please provide a reason for cancellation');
              return;
            }

            try {
              await handleAction(
                async () => {
                  return await appointmentService.cancelPatientAppointment(appointment.id, reason);
                },
                'Appointment cancelled successfully',
                'Failed to cancel appointment'
              );
            } catch (error) {
              console.error('Error cancelling appointment:', error);
            }
          }
        }
      ],
      'plain-text'
    );
  }, [handleAction]);

  // Add notes with input
  const addNotesWithInput = useCallback((appointment: PatientAppointment) => {
    Alert.prompt(
      'Add Notes',
      'Add notes to this appointment:',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Add',
          onPress: async (notes?: string) => {
            if (!notes || !notes.trim()) {
              Alert.alert('Error', 'Please enter some notes');
              return;
            }

            try {
              await handleAction(
                async () => {
                  // For now, we'll use a generic approach since addPatientNotes might not exist
                  // This could be implemented as a generic update or through a specific endpoint
                  throw new Error('Adding patient notes is not yet implemented');
                },
                'Notes added successfully',
                'Failed to add notes'
              );
            } catch (error) {
              console.error('Error adding notes:', error);
            }
          }
        }
      ],
      'plain-text'
    );
  }, [handleAction]);

  // Show appointment details
  const showAppointmentDetails = useCallback((appointment: PatientAppointment) => {
    const details = `
Doctor: ${appointment.doctor.firstName} ${appointment.doctor.lastName}
Date: ${appointment.appointmentDate}
Status: ${appointment.status}
Reason: ${appointment.reasonForVisit || 'Not specified'}
Notes: ${appointment.notes || 'None'}
    `.trim();

    Alert.alert('Appointment Details', details, [{ text: 'OK' }]);
  }, []);

  // Confirm action
  const confirmAction = useCallback((action: string, appointment: PatientAppointment) => {
    const actionMessages = {
      checkin: {
        title: 'Check In',
        message: 'Are you sure you want to check in for this appointment?',
        confirmText: 'Check In'
      },
      reschedule: {
        title: 'Reschedule',
        message: 'Are you sure you want to reschedule this appointment?',
        confirmText: 'Reschedule'
      }
    };

    const actionConfig = actionMessages[action as keyof typeof actionMessages];
    if (!actionConfig) {
      Alert.alert('Error', 'Unknown action');
      return;
    }

    Alert.alert(
      actionConfig.title,
      actionConfig.message,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: actionConfig.confirmText,
          onPress: async () => {
            try {
              await handleAction(
                async () => {
                  switch (action) {
                    case 'checkin':
                      return await appointmentService.checkInToAppointment(appointment.id);
                    case 'reschedule':
                      // For now, just show a message that rescheduling is not implemented
                      throw new Error('Rescheduling is not yet implemented');
                    default:
                      throw new Error('Unknown action');
                  }
                },
                `${actionConfig.title} successful`,
                `Failed to ${action.toLowerCase()}`
              );
            } catch (error) {
              console.error(`Error performing ${action}:`, error);
            }
          }
        }
      ]
    );
  }, [handleAction]);

  return {
    cancelWithReason,
    addNotesWithInput,
    showAppointmentDetails,
    confirmAction,
    loading,
    error
  };
};
