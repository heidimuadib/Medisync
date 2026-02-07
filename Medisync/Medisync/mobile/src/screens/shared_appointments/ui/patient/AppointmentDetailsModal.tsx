import React, { useState, useMemo } from 'react';
import { Alert } from 'react-native';
import { useNavigation, NavigationContext } from '@react-navigation/native';
import { PatientAppointment, Patient } from '../../types/appointment.types';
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
  const navigation = React.useContext(NavigationContext) as any;
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelLoading, setCancelLoading] = useState(false);
  const { patients, selectedPatient, getPrimaryPatient } = usePatient();
  
  // Convert PatientAppointment patient format to Patient format for base component
  const patient = useMemo((): Patient | undefined => {
    if (!appointment?.patient) return undefined;
    
    const p = appointment.patient;
    const match = (patients || []).find(pt => 
      (pt.first_name || '').toLowerCase() === (p.first_name || '').toLowerCase() &&
      (pt.last_name || '').toLowerCase() === (p.last_name || '').toLowerCase()
    );
    const resolvedId = match?.id || selectedPatient?.id || getPrimaryPatient()?.id || '';
    return {
      id: resolvedId,
      userId: '',
      firstName: p.first_name || '',
      lastName: p.last_name || '',
      email: '',
      phoneNumber: '',
      dateOfBirth: p.date_of_birth,
      gender: p.gender as any,
      address: p.address,
      relationshipToUser: p.relationship_to_user,
      primaryUserFirstName: p.primaryUserFirstName,
      primaryUserLastName: p.primaryUserLastName,
    };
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

  const handleReschedule = async () => {
    if (!appointment) return;
    
    Alert.alert(
      'Reschedule Appointment',
      'To reschedule, we will cancel your current appointment and help you book a new one. Proceed?',
      [
        { text: 'No', style: 'cancel' },
        { 
          text: 'Yes, Reschedule', 
          style: 'default',
          onPress: async () => {
            setCancelLoading(true);
            try {
              // Cancel current appointment if not already cancelled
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
                // We use a timeout to ensure the modal close animation finishes or doesn't conflict
                setTimeout(() => {
                  navigation.navigate('PatientBooking' as never, { 
                    initialDoctor: appointment.doctor,
                    selectedPatient: patient 
                  } as any);
                }, 100);
              } else {
                Alert.alert('Error', 'Unable to navigate to booking screen.');
              }
              
            } catch (err) {
              Alert.alert('Error', 'Failed to initiate rescheduling. Please try again.');
            } finally {
              setCancelLoading(false);
            }
          }
        }
      ]
    );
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
    </>
  );
};

export default AppointmentDetailsModal;
