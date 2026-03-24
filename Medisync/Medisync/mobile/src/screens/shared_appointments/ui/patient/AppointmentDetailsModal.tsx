import React, { useState, useMemo } from 'react';
import { Alert, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { PatientAppointment, Patient as AptPatient } from '../../types/appointment.types';
import AppointmentDetailsModalBase, { AppointmentAction } from '../shared/AppointmentDetailsModalBase';
import ReasonPromptModal from '../shared/ReasonPromptModal';
import { usePatient } from '../../../../context/PatientContext';

interface AppointmentDetailsModalProps {
  appointment: PatientAppointment | null;
  visible: boolean;
  onClose: () => void;
  onStatusUpdate?: (appointmentId: string, newStatus: string, reason?: string) => void;
  isUpdatingStatus?: string | null;
  onReschedule?: (appointment: PatientAppointment) => void;
}

const AppointmentDetailsModal: React.FC<AppointmentDetailsModalProps> = ({ 
  appointment, 
  visible, 
  onClose, 
  onStatusUpdate,
  isUpdatingStatus,
  onReschedule
}) => {
  const navigation = Platform.OS !== 'web' ? (useNavigation() as any) : null;
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelLoading, setCancelLoading] = useState(false);
  const { patients, selectedPatient, getPrimaryPatient } = usePatient() as any;
  
  // Convert PatientAppointment patient format to Patient format for base component
  const patient = useMemo((): any => {
    if (!appointment?.patient) return undefined;
    
    const p = appointment.patient as any;
    
    // Attempt to find the full patient record from the context if possible for extra details
    const pFN = p.firstName || p.first_name || '';
    const pLN = p.lastName || p.last_name || '';
    
    const match = (patients || []).find((pt: any) => 
      (pt.firstName || pt.first_name || '').toLowerCase() === pFN.toLowerCase() &&
      (pt.lastName || pt.last_name || '').toLowerCase() === pLN.toLowerCase()
    );
    
    const resolvedId = p.id || p.patientId || match?.id || selectedPatient?.id || getPrimaryPatient()?.id || '';
    
    const convertedPatient = {
      id: resolvedId,
      userId: p.userId || p.user_id || '',
      firstName: pFN,
      lastName: pLN,
      email: p.email || match?.email || '',
      phoneNumber: p.phoneNumber || p.phone_number || p.phone || match?.phoneNumber || match?.phone_number || '',
      dateOfBirth: (p.dateOfBirth || p.date_of_birth || match?.dateOfBirth || match?.date_of_birth) as any,
      gender: (p.gender || match?.gender) as any,
      address: p.address || match?.address,
      relationshipToUser: (p.relationshipToUser || p.relationship_to_user || match?.relationshipToUser || match?.relationship_to_user || 'SELF') as any,
      primaryUserFirstName: p.primaryUserFirstName || p.primary_user_first_name || match?.primaryUserFirstName,
      primaryUserLastName: p.primaryUserLastName || p.primary_user_last_name || match?.primaryUserLastName,
    } as any;

    return convertedPatient;
  }, [appointment, patients, selectedPatient, getPrimaryPatient]);

  const handleCancelAppointment = async (reason: string) => {
    setCancelLoading(true);
    try {
      if (onStatusUpdate) {
        await onStatusUpdate(appointment!.id, 'CANCELLED', reason);
      }
      setShowCancelModal(false);
    } catch (err) {
      Alert.alert('Cancellation Failed', 'Unable to cancel appointment. Please try again.');
    } finally {
      setCancelLoading(false);
    }
  };

  const [showRescheduleConfirm, setShowRescheduleConfirm] = useState(false);

  const handleReschedule = async () => {
    if (!appointment) return;
    setShowRescheduleConfirm(true);
  };

  const confirmReschedule = async () => {
    if (!appointment) return;
    
    setShowRescheduleConfirm(false);
    setCancelLoading(true);
    try {
      // Cancel current appointment if not already cancelled - mark as 'RESCHEDULED' so it disappears
      if (onStatusUpdate && 
          appointment.status !== 'CANCELLED' && 
          appointment.status !== 'RESCHEDULED' &&
          appointment.status !== 'REJECTED') {
        await onStatusUpdate(appointment.id, 'CANCELLED', 'Rescheduling');
      }
      
      onClose();
      
      if (onReschedule) {
        onReschedule(appointment);
      } else if (navigation) {
        // Navigate to booking with pre-filled doctor
        setTimeout(() => {
          navigation.navigate('PatientBooking' as never, { 
            initialDoctor: appointment.doctor,
            selectedPatient: patient 
          } as any);
        }, 100);
      }
      
    } catch (err) {
      Alert.alert('Error', 'Failed to initiate rescheduling. Please try again.');
    } finally {
      setCancelLoading(false);
    }
  };

  const actions = useMemo((): AppointmentAction[] => {
    if (!appointment) return [];
    
    const canCancel = appointment.canCancel || ['APPROVED', 'PENDING', 'SCHEDULED'].includes(appointment.status);
    const isLoading = isUpdatingStatus === appointment.id || cancelLoading;

    const actionButtons: AppointmentAction[] = [];

    // Add Reschedule button (if cancellable or already cancelled/rescheduled? No, usually only if active)
    // User asked for reschedule button next to cancel.
    // If it's already cancelled, maybe "Book Again"? But "Reschedule" usually implies active.
    // Let's show it for active appointments.
    if (canCancel) {
      actionButtons.push({
        label: 'Reschedule',
        icon: 'calendar',
        variant: 'primary', // Blue/Primary color
        onPress: handleReschedule,
        isLoading,
      });

      actionButtons.push({
        label: 'Cancel Appointment',
        icon: 'cancel',
        variant: 'error',
        onPress: () => setShowCancelModal(true),
        isLoading,
      });
    }

    return actionButtons;
  }, [appointment, isUpdatingStatus, cancelLoading, handleReschedule]);

  if (!appointment) return null;

  return (
    <>
      <AppointmentDetailsModalBase
        appointment={appointment}
        visible={visible}
        onClose={onClose}
        patient={patient}
        doctor={appointment.doctor}
        showPatientInfo={!!patient}
        showDoctorInfo={true}
        actions={actions}
        title="Appointment Details"
        subtitle="Review appointment information"
        showLatestVitals={false}
      />
      
      {/* Cancel Reason Modal */}
      <ReasonPromptModal
        visible={showCancelModal}
        title="Cancel Appointment"
        description="Please provide a reason for cancellation. This helps us improve our service."
        placeholder="Enter cancellation reason..."
        loading={cancelLoading}
        onCancel={() => !cancelLoading && setShowCancelModal(false)}
        onSubmit={handleCancelAppointment}
      />

      <ReasonPromptModal
        visible={showRescheduleConfirm}
        title="Reschedule Appointment"
        description="To reschedule, we will cancel your current appointment and help you book a new one. Do you want to proceed?"
        placeholder="Optional note (e.g. why rescheduling)"
        loading={cancelLoading}
        confirmLabel="Yes, Reschedule"
        cancelLabel="Keep it"
        onCancel={() => !cancelLoading && setShowRescheduleConfirm(false)}
        onSubmit={confirmReschedule}
      />
    </>
  );
};

export default AppointmentDetailsModal;
