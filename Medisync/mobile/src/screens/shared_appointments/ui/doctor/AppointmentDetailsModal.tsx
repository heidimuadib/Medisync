import React, { useState, useMemo } from 'react';
import { Alert } from 'react-native';
import { DoctorAppointment } from '../../types/appointment.types';
import AppointmentDetailsModalBase, { AppointmentAction } from '../shared/AppointmentDetailsModalBase';
import ReasonPromptModal from '../shared/ReasonPromptModal';
import { fetchLatestPatientVitals } from '../../../../services/staffService';

interface AppointmentDetailsModalProps {
  appointment: DoctorAppointment | null;
  visible: boolean;
  onClose: () => void;
  onStatusUpdate?: (appointmentId: string, newStatus: string, reason?: string) => void;
  onAddNotes?: (appointmentId: string, notes: string) => void;
  isUpdatingStatus?: string | null;
}

const AppointmentDetailsModal: React.FC<AppointmentDetailsModalProps> = ({ 
  appointment, 
  visible, 
  onClose, 
  onStatusUpdate,
  onAddNotes,
  isUpdatingStatus
}) => {
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showNotesModal, setShowNotesModal] = useState(false);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [notesLoading, setNotesLoading] = useState(false);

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

  const handleAddNotes = async (notes: string) => {
    setNotesLoading(true);
    try {
      if (onAddNotes) {
        await onAddNotes(appointment!.id, notes);
      }
      setShowNotesModal(false);
    } catch (err) {
      Alert.alert('Failed', 'Unable to add notes. Please try again.');
    } finally {
      setNotesLoading(false);
    }
  };

  const handleStartConsultation = () => {
    if (onStatusUpdate) {
      onStatusUpdate(appointment!.id, 'IN_PROGRESS');
    }
  };

  const handleCompleteConsultation = () => {
    if (onStatusUpdate) {
      onStatusUpdate(appointment!.id, 'COMPLETED');
    }
  };

  const actions = useMemo((): AppointmentAction[] => {
    if (!appointment) return [];
    
    const isLoading = isUpdatingStatus === appointment.id;

    switch (appointment.status) {
      case 'SCHEDULED':
        return [
          {
            label: 'Start Consultation',
            icon: 'play-arrow',
            variant: 'primary',
            onPress: handleStartConsultation,
            isLoading,
          },
          {
            label: 'Cancel',
            icon: 'cancel',
            variant: 'error',
            onPress: () => setShowCancelModal(true),
            isLoading,
          },
        ];
      case 'IN_PROGRESS':
        return [
          {
            label: 'Complete Consultation',
            icon: 'check-circle',
            variant: 'success',
            onPress: handleCompleteConsultation,
            isLoading,
          },
          {
            label: 'Add Notes',
            icon: 'note-add',
            variant: 'secondary',
            onPress: () => setShowNotesModal(true),
            isLoading: notesLoading,
          },
        ];
      case 'COMPLETED':
        return [
          {
            label: 'Add Notes',
            icon: 'note-add',
            variant: 'secondary',
            onPress: () => setShowNotesModal(true),
            isLoading: notesLoading,
          },
        ];
      default:
        return [];
    }
  }, [appointment, isUpdatingStatus, notesLoading]);

  if (!appointment) return null;

  return (
    <>
      <AppointmentDetailsModalBase
        appointment={appointment}
        visible={visible}
        onClose={onClose}
        patient={appointment.patient}
        showPatientInfo={true}
        showDoctorInfo={false}
        actions={actions}
        title="Appointment Details"
        subtitle="Patient consultation information"
        showLatestVitals={true}
        fetchLatestVitals={async (patientId: string) => {
          try {
            const res = await fetchLatestPatientVitals(patientId);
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
        description="Please provide a reason for cancellation to help us improve our service."
        placeholder="Enter cancellation reason..."
        loading={cancelLoading}
        onCancel={() => !cancelLoading && setShowCancelModal(false)}
        onSubmit={handleCancelAppointment}
      />

      {/* Add Notes Modal */}
      <ReasonPromptModal
        visible={showNotesModal}
        title="Add Notes"
        description="Add consultation notes for this appointment."
        placeholder="Enter consultation notes..."
        loading={notesLoading}
        onCancel={() => !notesLoading && setShowNotesModal(false)}
        onSubmit={handleAddNotes}
      />
    </>
  );
};

export default AppointmentDetailsModal;
