import { useState, useCallback } from 'react';
import { Alert } from 'react-native';
import {
  AppointmentStatus,
  UseAppointmentActionsReturn,
  AppointmentError,
  DoctorAppointment
} from './types';
import { appointmentService } from './appointmentService';

export const useAppointmentActions = (): UseAppointmentActionsReturn => {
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
      console.error('Appointment action error:', error);
      
      const message = errorMessage || error.message || 'An error occurred';
      Alert.alert('Error', message);
      
      throw error;
    } finally {
      setLoading(false);
    }
  }, []);

  // Update appointment status
  const updateStatus = useCallback(async (appointmentId: string, status: AppointmentStatus) => {
    return handleAction(
      () => appointmentService.updateAppointmentStatus(appointmentId, status),
      `Appointment status updated to ${status.toLowerCase()}`,
      'Failed to update appointment status'
    );
  }, [handleAction]);

  // Add notes to appointment
  const addNotes = useCallback(async (appointmentId: string, notes: string) => {
    if (!notes.trim()) {
      Alert.alert('Error', 'Notes cannot be empty');
      return;
    }

    return handleAction(
      () => appointmentService.addAppointmentNotes(appointmentId, notes),
      'Notes added successfully',
      'Failed to add notes'
    );
  }, [handleAction]);

  // Start consultation
  const startConsultation = useCallback(async (appointmentId: string) => {
    return handleAction(
      () => appointmentService.startConsultation(appointmentId),
      'Consultation started',
      'Failed to start consultation'
    );
  }, [handleAction]);

  // End consultation
  const endConsultation = useCallback(async (appointmentId: string) => {
    return handleAction(
      () => appointmentService.endConsultation(appointmentId),
      'Consultation completed',
      'Failed to end consultation'
    );
  }, [handleAction]);

  // Mark as no-show
  const markNoShow = useCallback(async (appointmentId: string) => {
    return handleAction(
      () => appointmentService.markNoShow(appointmentId),
      'Patient marked as no-show',
      'Failed to mark as no-show'
    );
  }, [handleAction]);

  // Cancel appointment
  const cancelAppointment = useCallback(async (appointmentId: string, reason?: string) => {
    return handleAction(
      () => appointmentService.cancelAppointment(appointmentId, reason),
      'Appointment cancelled',
      'Failed to cancel appointment'
    );
  }, [handleAction]);

  return {
    updateStatus,
    addNotes,
    startConsultation,
    endConsultation,
    markNoShow,
    cancelAppointment,
    loading,
    error,
  };
};

// Hook for appointment management with confirmation dialogs
export const useAppointmentManagement = () => {
  const actions = useAppointmentActions();

  // Update status with confirmation
  const updateStatusWithConfirmation = useCallback(async (
    appointment: DoctorAppointment,
    newStatus: AppointmentStatus
  ) => {
    const statusMessages = {
      [AppointmentStatus.SCHEDULED]: 'Mark as scheduled?',
      [AppointmentStatus.IN_PROGRESS]: 'Start consultation?',
      [AppointmentStatus.COMPLETED]: 'Mark consultation as completed?',
      [AppointmentStatus.CANCELLED]: 'Cancel this appointment?',
      [AppointmentStatus.NO_SHOW]: 'Mark patient as no-show?',
    };

    const message = statusMessages[newStatus];
    if (!message) return;

    Alert.alert(
      'Confirm Action',
      message,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          style: newStatus === AppointmentStatus.CANCELLED ? 'destructive' : 'default',
          onPress: () => actions.updateStatus(appointment.id, newStatus),
        },
      ]
    );
  }, [actions]);

  // Add notes with input dialog
  const addNotesWithInput = useCallback(async (appointment: DoctorAppointment) => {
    Alert.prompt(
      'Add Notes',
      'Enter notes for this appointment:',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Add',
          onPress: (notes) => {
            if (notes && notes.trim()) {
              actions.addNotes(appointment.id, notes.trim());
            }
          },
        },
      ],
      'plain-text',
      appointment.notes || ''
    );
  }, [actions]);

  // Cancel appointment with reason
  const cancelWithReason = useCallback(async (appointment: DoctorAppointment) => {
    Alert.prompt(
      'Cancel Appointment',
      'Enter reason for cancellation (optional):',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Cancel Appointment',
          style: 'destructive',
          onPress: (reason) => actions.cancelAppointment(appointment.id, reason),
        },
      ],
      'plain-text'
    );
  }, [actions]);

  // Quick actions based on current status
  const getAvailableActions = useCallback((appointment: DoctorAppointment) => {
    const actions = [];

    switch (appointment.status) {
      case AppointmentStatus.SCHEDULED:
        actions.push(
          { key: 'start', label: 'Start Consultation', action: () => updateStatusWithConfirmation(appointment, AppointmentStatus.IN_PROGRESS) },
          { key: 'cancel', label: 'Cancel', action: () => cancelWithReason(appointment) },
          { key: 'noShow', label: 'Mark No-Show', action: () => updateStatusWithConfirmation(appointment, AppointmentStatus.NO_SHOW) }
        );
        break;
      case AppointmentStatus.IN_PROGRESS:
        actions.push(
          { key: 'complete', label: 'Complete Consultation', action: () => updateStatusWithConfirmation(appointment, AppointmentStatus.COMPLETED) },
          { key: 'notes', label: 'Add Notes', action: () => addNotesWithInput(appointment) }
        );
        break;
      case AppointmentStatus.COMPLETED:
        actions.push(
          { key: 'notes', label: 'Add Notes', action: () => addNotesWithInput(appointment) }
        );
        break;
      case AppointmentStatus.CANCELLED:
      case AppointmentStatus.NO_SHOW:
        // No actions available for cancelled or no-show appointments
        break;
    }

    return actions;
  }, [updateStatusWithConfirmation, cancelWithReason, addNotesWithInput]);

  return {
    ...actions,
    updateStatusWithConfirmation,
    addNotesWithInput,
    cancelWithReason,
    getAvailableActions,
  };
};

// Hook for appointment search
export const useAppointmentSearch = () => {
  const [searchResults, setSearchResults] = useState<DoctorAppointment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<AppointmentError | null>(null);

  const searchAppointments = useCallback(async (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const results = await appointmentService.searchAppointments(query);
      setSearchResults(results);
    } catch (err) {
      const error = err as AppointmentError;
      setError(error);
      console.error('Search error:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const clearSearch = useCallback(() => {
    setSearchResults([]);
    setError(null);
  }, []);

  return {
    searchResults,
    loading,
    error,
    searchAppointments,
    clearSearch,
  };
};
