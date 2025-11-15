import React, { useState, useMemo } from 'react';
import { Alert } from 'react-native';
import { PatientAppointment, Patient } from '../../types/appointment.types';
import AppointmentDetailsModalBase, { AppointmentAction } from '../shared/AppointmentDetailsModalBase';
import ReasonPromptModal from '../shared/ReasonPromptModal';
import { usePatient } from '../../../../context/PatientContext';
import { fetchLatestPatientVitalsForPatient } from '../../../../services/patientService';

interface AppointmentDetailsModalProps {
  appointment: PatientAppointment | null;
  visible: boolean;
  onClose: () => void;
  onStatusUpdate?: (appointmentId: string, newStatus: string, reason?: string) => void;
  isUpdatingStatus?: string | null;
}

const AppointmentDetailsModal: React.FC<AppointmentDetailsModalProps> = ({ 
  appointment, 
  visible, 
  onClose, 
  onStatusUpdate,
  isUpdatingStatus
}) => {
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

  const actions = useMemo((): AppointmentAction[] => {
    if (!appointment) return [];
    
    const canCancel = appointment.canCancel || ['APPROVED', 'PENDING', 'SCHEDULED'].includes(appointment.status);
    const isLoading = isUpdatingStatus === appointment.id || cancelLoading;

    if (canCancel) {
      return [
        {
          label: 'Cancel Appointment',
          icon: 'cancel',
          variant: 'error',
          onPress: () => setShowCancelModal(true),
          isLoading,
        },
      ];
    }

    return [];
  }, [appointment, isUpdatingStatus, cancelLoading]);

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
        showLatestVitals={true}
        fetchLatestVitals={async (patientId: string) => {
          try {
            const res = await fetchLatestPatientVitalsForPatient(patientId);
            return res?.vitals || null;
          } catch {
            return null;
          }
        }}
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
