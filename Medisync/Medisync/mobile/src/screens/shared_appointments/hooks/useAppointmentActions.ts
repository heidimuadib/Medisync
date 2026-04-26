import { useState, useCallback } from 'react';
import { Alert } from 'react-native';
import {
  BaseAppointment,
  DoctorAppointment,
  PatientAppointment,
  StaffAppointment,
  AppointmentStatus,
  AppointmentError,
  UseAppointmentActionsReturn,
  UserRole
} from '../types/appointment.types';
import { appointmentService } from '../services/appointment.service';
import { canPerformAction, AppointmentAction } from '../permissions/rolePermissions';
import { useToast } from '../../../context/ToastContext';
import { useAppointmentContext } from '../context/AppointmentContext';

// Base appointment actions hook
export const useAppointmentActions = (userRole: UserRole): UseAppointmentActionsReturn => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<AppointmentError | null>(null);
  const { showToast } = useToast();
  const { updateAppointment } = useAppointmentContext();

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

  // Update appointment status
  const updateStatus = useCallback(async (appointmentId: string, status: AppointmentStatus) => {
    if (!canPerformAction(userRole, AppointmentAction.VIEW)) {
      throw new Error('Insufficient permissions');
    }

    return handleAction(
      async () => {
        // This would need to be implemented based on the specific endpoint
        // For now, we'll use a generic approach
        throw new Error('Update status not implemented for this role');
      },
      `Appointment status updated to ${status.toLowerCase()}`,
      'Failed to update appointment status'
    );
  }, [handleAction, userRole]);

  // Add notes to appointment
  const addNotes = useCallback(async (appointmentId: string, notes: string) => {
    if (!canPerformAction(userRole, AppointmentAction.ADD_NOTES)) {
      throw new Error('Insufficient permissions');
    }

    if (!notes.trim()) {
      Alert.alert('Error', 'Notes cannot be empty');
      return;
    }

    return handleAction(
      async () => {
        switch (userRole) {
          case UserRole.DOCTOR:
            return await appointmentService.addDoctorNotes(appointmentId, notes);
          case UserRole.STAFF:
            // Staff can add notes through approval/rejection
            throw new Error('Staff notes should be added through approval/rejection process');
          default:
            throw new Error('Cannot add notes with current role');
        }
      },
      'Notes added successfully',
      'Failed to add notes'
    );
  }, [handleAction, userRole]);

  // Cancel appointment
  const cancelAppointment = useCallback(async (appointmentId: string, reason?: string) => {
    if (!canPerformAction(userRole, AppointmentAction.CANCEL)) {
      throw new Error('Insufficient permissions');
    }

    return handleAction(
      async () => {
        let result;
        switch (userRole) {
          case UserRole.PATIENT:
            result = await appointmentService.cancelPatientAppointment(appointmentId, reason);
            break;
          case UserRole.STAFF:
            result = await appointmentService.cancelStaffAppointment(appointmentId, reason);
            break;
          default:
            throw new Error('Cannot cancel appointment with current role');
        }
        updateAppointment(appointmentId, { status: AppointmentStatus.CANCELLED });
        return result;
      },
      'Appointment cancelled',
      'Failed to cancel appointment'
    );
  }, [handleAction, userRole]);

  // Reschedule appointment
  const rescheduleAppointment = useCallback(async (appointmentId: string, newDate: string, newTime: string) => {
    if (!canPerformAction(userRole, AppointmentAction.RESCHEDULE)) {
      throw new Error('Insufficient permissions');
    }

    return handleAction(
      async () => {
        switch (userRole) {
          case UserRole.PATIENT:
            return await appointmentService.rescheduleAppointment(appointmentId, newDate, newTime);
          case UserRole.STAFF:
            // Staff might be able to reschedule on behalf of patients
            return await appointmentService.rescheduleAppointment(appointmentId, newDate, newTime);
          default:
            throw new Error('Cannot reschedule appointment with current role');
        }
      },
      'Appointment rescheduled',
      'Failed to reschedule appointment'
    );
  }, [handleAction, userRole]);

  // Approve appointment (Staff only)
  const approveAppointment = useCallback(async (appointmentId: string, notes?: string) => {
    if (!canPerformAction(userRole, AppointmentAction.APPROVE)) {
      throw new Error('Insufficient permissions');
    }

    return handleAction(
      async () => {
        if (userRole !== UserRole.STAFF) {
          throw new Error('Only staff can approve appointments');
        }
        const result = await appointmentService.approveAppointment(appointmentId, notes);
        updateAppointment(appointmentId, { status: AppointmentStatus.APPROVED });
        return result;
      },
      'Appointment approved successfully',
      'Failed to approve appointment'
    );
  }, [handleAction, userRole]);

  // Reject appointment (Staff only)
  const rejectAppointment = useCallback(async (appointmentId: string, reason: string) => {
    console.log('🔍 useAppointmentActions.rejectAppointment called:', { appointmentId, reason, userRole });
    
    if (!canPerformAction(userRole, AppointmentAction.REJECT)) {
      throw new Error('Insufficient permissions');
    }

    return handleAction(
      async () => {
        if (userRole !== UserRole.STAFF) {
          throw new Error('Only staff can reject appointments');
        }
        const result = await appointmentService.rejectAppointment(appointmentId, reason);
        updateAppointment(appointmentId, { status: AppointmentStatus.REJECTED });
        return result;
      },
      'Appointment rejected',
      'Failed to reject appointment'
    );
  }, [handleAction, userRole]);

  // Start consultation (Doctor only)
  const startConsultation = useCallback(async (appointmentId: string) => {
    if (!canPerformAction(userRole, AppointmentAction.START_CONSULTATION)) {
      throw new Error('Insufficient permissions');
    }

    return handleAction(
      async () => {
        if (userRole !== UserRole.DOCTOR) {
          throw new Error('Only doctors can start consultations');
        }
        return await appointmentService.startConsultation(appointmentId);
      },
      'Consultation started',
      'Failed to start consultation'
    );
  }, [handleAction, userRole]);

  // End consultation (Doctor only)
  const endConsultation = useCallback(async (appointmentId: string) => {
    if (!canPerformAction(userRole, AppointmentAction.END_CONSULTATION)) {
      throw new Error('Insufficient permissions');
    }

    return handleAction(
      async () => {
        if (userRole !== UserRole.DOCTOR) {
          throw new Error('Only doctors can end consultations');
        }
        return await appointmentService.endConsultation(appointmentId);
      },
      'Consultation completed',
      'Failed to end consultation'
    );
  }, [handleAction, userRole]);

  // Check in to appointment (Patient only)
  const checkIn = useCallback(async (appointmentId: string) => {
    if (!canPerformAction(userRole, AppointmentAction.CHECK_IN)) {
      throw new Error('Insufficient permissions');
    }

    return handleAction(
      async () => {
        if (userRole !== UserRole.PATIENT) {
          throw new Error('Only patients can check in');
        }
        return await appointmentService.checkInToAppointment(appointmentId);
      },
      'Checked in successfully',
      'Failed to check in'
    );
  }, [handleAction, userRole]);

  // Mark as no-show (Doctor and Staff)
  const markNoShow = useCallback(async (appointmentId: string) => {
    if (!canPerformAction(userRole, AppointmentAction.MARK_NO_SHOW)) {
      throw new Error('Insufficient permissions');
    }

    return handleAction(
      async () => {
        switch (userRole) {
          case UserRole.DOCTOR:
            return await appointmentService.markNoShow(appointmentId);
          case UserRole.STAFF:
            // Staff might have a different endpoint for marking no-show
            throw new Error('Staff no-show marking not implemented');
          default:
            throw new Error('Cannot mark no-show with current role');
        }
      },
      'Patient marked as no-show',
      'Failed to mark as no-show'
    );
  }, [handleAction, userRole]);

  return {
    updateStatus,
    addNotes,
    cancelAppointment,
    rescheduleAppointment,
    approveAppointment,
    rejectAppointment,
    startConsultation,
    endConsultation,
    checkIn,
    markNoShow,
    loading,
    error,
  };
};

// Hook for appointment management with confirmation dialogs
export const useAppointmentManagement = (userRole: UserRole) => {
  const actions = useAppointmentActions(userRole);

  // Update status with confirmation
  const updateStatusWithConfirmation = useCallback(async (
    appointment: BaseAppointment,
    newStatus: AppointmentStatus
  ) => {
    const statusMessages: Record<AppointmentStatus, string> = {
      [AppointmentStatus.SCHEDULED]: 'Mark as scheduled?',
      [AppointmentStatus.IN_PROGRESS]: 'Start consultation?',
      [AppointmentStatus.COMPLETED]: 'Mark consultation as completed?',
      [AppointmentStatus.CANCELLED]: 'Cancel this appointment?',
      [AppointmentStatus.NO_SHOW]: 'Mark patient as no-show?',
      [AppointmentStatus.APPROVED]: 'Approve this appointment?',
      [AppointmentStatus.REJECTED]: 'Reject this appointment?',
      [AppointmentStatus.PENDING]: 'Mark as pending?',
      [AppointmentStatus.RESCHEDULED]: 'Mark as rescheduled?',
      [AppointmentStatus.EXPIRED]: 'Mark as expired?',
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
          style: [AppointmentStatus.CANCELLED, AppointmentStatus.REJECTED].includes(newStatus) ? 'destructive' : 'default',
          onPress: () => actions.updateStatus(appointment.id, newStatus),
        },
      ]
    );
  }, [actions]);

  // Add notes with input dialog
  const addNotesWithInput = useCallback(async (appointment: BaseAppointment) => {
    Alert.prompt(
      'Add Notes',
      'Enter notes for this appointment:',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Add',
          onPress: (notes: string | undefined) => {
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
  const cancelWithReason = useCallback(async (appointment: BaseAppointment) => {
    Alert.prompt(
      'Cancel Appointment',
      'Enter reason for cancellation (optional):',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Cancel Appointment',
          style: 'destructive',
          onPress: (reason: string | undefined) => actions.cancelAppointment(appointment.id, reason),
        },
      ],
      'plain-text'
    );
  }, [actions]);

  // Reject appointment with reason
  const rejectWithReason = useCallback(async (appointment: BaseAppointment) => {
    Alert.prompt(
      'Reject Appointment',
      'Enter reason for rejection:',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reject Appointment',
          style: 'destructive',
          onPress: (reason: string | undefined) => {
            if (reason && reason.trim()) {
              actions.rejectAppointment(appointment.id, reason.trim());
            } else {
              Alert.alert('Error', 'Reason is required for rejection');
            }
          },
        },
      ],
      'plain-text'
    );
  }, [actions]);

  // Quick actions based on current status and role
  const getAvailableActions = useCallback((appointment: BaseAppointment) => {
    const availableActions: Array<{ key: string; label: string; action: () => void }> = [];

    switch (userRole) {
      case UserRole.DOCTOR:
        switch (appointment.status) {
          case AppointmentStatus.SCHEDULED:
            availableActions.push(
              { key: 'start', label: 'Start Consultation', action: () => actions.startConsultation(appointment.id) },
              { key: 'noShow', label: 'Mark No-Show', action: () => actions.markNoShow(appointment.id) }
            );
            break;
          case AppointmentStatus.IN_PROGRESS:
            availableActions.push(
              { key: 'end', label: 'End Consultation', action: () => actions.endConsultation(appointment.id) },
              { key: 'notes', label: 'Add Notes', action: () => addNotesWithInput(appointment) }
            );
            break;
          case AppointmentStatus.COMPLETED:
            availableActions.push(
              { key: 'notes', label: 'Add Notes', action: () => addNotesWithInput(appointment) }
            );
            break;
        }
        break;

      case UserRole.PATIENT:
        switch (appointment.status) {
          case AppointmentStatus.SCHEDULED:
          case AppointmentStatus.PENDING:
            availableActions.push(
              { key: 'cancel', label: 'Cancel', action: () => cancelWithReason(appointment) },
              { key: 'reschedule', label: 'Reschedule', action: () => {/* Implement reschedule modal */} },
              { key: 'checkin', label: 'Check In', action: () => actions.checkIn(appointment.id) }
            );
            break;
        }
        break;

      case UserRole.STAFF:
        switch (appointment.status) {
          case AppointmentStatus.PENDING:
            availableActions.push(
              { key: 'approve', label: 'Approve', action: () => actions.approveAppointment(appointment.id) },
              { key: 'reject', label: 'Reject', action: () => rejectWithReason(appointment) }
            );
            break;
          case AppointmentStatus.SCHEDULED:
          case AppointmentStatus.APPROVED:
            availableActions.push(
              { key: 'reschedule', label: 'Reschedule', action: () => {/* Implement reschedule modal */} },
              { key: 'cancel', label: 'Cancel', action: () => cancelWithReason(appointment) },
              { key: 'notes', label: 'Add Notes', action: () => addNotesWithInput(appointment) }
            );
            break;
        }
        break;
    }

    return availableActions;
  }, [userRole, actions, addNotesWithInput, cancelWithReason, rejectWithReason]);

  return {
    ...actions,
    updateStatusWithConfirmation,
    addNotesWithInput,
    cancelWithReason,
    rejectWithReason,
    getAvailableActions,
  };
};

// Hook for appointment search
export const useAppointmentSearch = (userRole: UserRole) => {
  const [searchResults, setSearchResults] = useState<BaseAppointment[]>([]);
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
      const results = await appointmentService.searchAppointments(query, userRole);
      setSearchResults(results);
    } catch (err) {
      const error = err as AppointmentError;
      setError(error);
      console.error('Search error:', error);
    } finally {
      setLoading(false);
    }
  }, [userRole]);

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
