import { useState, useCallback } from 'react';
import { Alert } from 'react-native';
import { PatientAppointment, AppointmentStatus, AppointmentError } from '../types/appointment.types';
import { appointmentService } from '../services/appointment.service';
import { useAppointmentContext } from '../context/AppointmentContext';
import { useToast } from '../../../context/ToastContext';

interface UsePatientAppointmentActionsReturn {
  cancelWithReason: (appointment: PatientAppointment) => void;
  showAppointmentDetails: (appointment: PatientAppointment) => void;
  confirmAction: (action: string, appointment: PatientAppointment) => void;
  loading: boolean;
  error: AppointmentError | null;
}

export const usePatientAppointmentActions = (): UsePatientAppointmentActionsReturn => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<AppointmentError | null>(null);
  const { updateAppointment, refreshAppointments } = useAppointmentContext();
  const { showToast } = useToast();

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
        showToast(successMessage, 'success');
      }
      
      return result;
    } catch (err) {
      const error = err as AppointmentError;
      setError(error);
      
      const message = errorMessage || error.message || 'An error occurred';
      showToast(message, 'error');
      
      throw error;
    } finally {
      setLoading(false);
    }
  }, [showToast]);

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
                   const result = await appointmentService.cancelPatientAppointment(appointment.id, reason);
                   // OPTIMISTIC UPDATE: Update local status immediately
                   updateAppointment(appointment.id, { status: AppointmentStatus.CANCELLED });
                   // Silent background refresh to sync with server
                   refreshAppointments();
                   return result;
                },
                'Appointment cancelled successfully',
                'Failed to cancel appointment'
              );
            } catch (error) {
              // console.error('Error cancelling appointment:', error); // Removed
            }
          }
        }
      ],
      'plain-text'
    );
  }, [handleAction]);


  // Show appointment details - this will be handled by the parent component
  const showAppointmentDetails = useCallback((appointment: PatientAppointment) => {
    // This function is now just a placeholder - the actual modal will be shown by the parent component
    // The parent component should handle showing the AppointmentDetailsModal
    console.log('showAppointmentDetails called for appointment:', appointment.id);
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
              // console.error(`Error performing ${action}:`, error); // Removed
            }
          }
        }
      ]
    );
  }, [handleAction]);

  return {
    cancelWithReason,
    showAppointmentDetails,
    confirmAction,
    loading,
    error
  };
};
