import { useCallback } from 'react';
import { Alert } from 'react-native';
import { usePatientAppointmentActions } from './usePatientAppointmentActions';
import { BaseAppointment } from '../types/appointment.types';

export const useAppointmentHandlers = () => {
  const {
    cancelWithReason,
    showAppointmentDetails,
    confirmAction
  } = usePatientAppointmentActions();

  const handleAppointmentPress = useCallback((appointment: BaseAppointment) => {
    showAppointmentDetails(appointment as any);
  }, [showAppointmentDetails]);

  const handleAppointmentAction = useCallback((action: string, appointment: BaseAppointment) => {
    switch (action) {
      case 'cancel':
        cancelWithReason(appointment as any);
        break;
      case 'reschedule':
        Alert.alert(
          'Reschedule Appointment',
          'Reschedule functionality will be implemented in the booking modal.',
          [{ text: 'OK' }]
        );
        break;
      case 'checkin':
        confirmAction('checkin', appointment as any);
        break;
      default:
        // No action taken for unknown actions
        break;
    }
  }, [cancelWithReason, confirmAction]);

  return {
    handleAppointmentPress,
    handleAppointmentAction
  };
};
