import React, { useState, useMemo } from 'react';
import { Alert } from 'react-native';
import { StaffAppointment } from '../../types/appointment.types';
import AppointmentDetailsModalBase, { AppointmentAction } from '../shared/AppointmentDetailsModalBase';
import { fetchLatestPatientVitals } from '../../../../services/staffService';
import ReasonPromptModal from '../shared/ReasonPromptModal';

interface AppointmentDetailsModalProps {
  appointment: StaffAppointment | null;
  visible: boolean;
  onClose: () => void;
  onStatusUpdate: (id: string, status: string, reason?: string) => void;
  isUpdatingStatus: string | null;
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
  
  const handleCancelAppointment = async (reason: string) => {
    setCancelLoading(true);
    try {
      onStatusUpdate(appointment!.id, 'CANCELLED', reason);
      setShowCancelModal(false);
    } catch (err) {
      Alert.alert('Cancellation Failed', 'Unable to cancel appointment. Please try again.');
    } finally {
      setCancelLoading(false);
    }
  };

  const [showRescheduleConfirm, setShowRescheduleConfirm] = useState(false);

  const confirmReschedule = async (reason: string) => {
    setShowRescheduleConfirm(false);
    onStatusUpdate(appointment!.id, 'RESCHEDULED', reason);
  };

  const actions = useMemo((): AppointmentAction[] => {
    if (!appointment) return [];
    
    const isLoading = isUpdatingStatus === appointment.id;

    switch (appointment.status) {
      case 'PENDING':
        return [
          {
            label: 'Approve',
            icon: 'check-circle',
            variant: 'success',
            onPress: () => onStatusUpdate(appointment.id, 'APPROVED'),
            isLoading,
          },
          {
            label: 'Reject',
            icon: 'cancel',
            variant: 'error',
            onPress: () => onStatusUpdate(appointment.id, 'REJECTED'),
            isLoading,
          },
        ];
      case 'APPROVED':
        return [
          {
            label: 'Reschedule',
            icon: 'schedule',
            variant: 'primary',
            onPress: () => setShowRescheduleConfirm(true),
            isLoading,
          },
          {
            label: 'Cancel',
            icon: 'close',
            variant: 'error',
            onPress: () => setShowCancelModal(true),
            isLoading: cancelLoading,
          },
        ];
      default:
        return [];
    }
  }, [appointment, isUpdatingStatus, cancelLoading, onStatusUpdate]);

  if (!appointment) return null;

  return (
    <>
      <AppointmentDetailsModalBase
        appointment={appointment}
      visible={visible}
        onClose={onClose}
        patient={appointment.patient}
        doctor={appointment.doctor}
        showPatientInfo={true}
        showDoctorInfo={true}
        actions={actions}
        title="Appointment Details"
        subtitle="Review appointment information"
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
      
      {/* Cancel Confirmation Modal */}
      <ReasonPromptModal
        visible={showCancelModal}
        title="Cancel Appointment"
        description="Please provide a reason for cancellation to help us improve our service."
        placeholder="Enter cancellation reason..."
        loading={cancelLoading}
        onCancel={() => !cancelLoading && setShowCancelModal(false)}
        onSubmit={handleCancelAppointment}
      />
      <ReasonPromptModal
        visible={showRescheduleConfirm}
        title="Reschedule Appointment"
        description="To reschedule, we will cancel the current appointment and help you book a new one. Proceed?"
        placeholder="Optional note for rescheduling..."
        loading={isUpdatingStatus === appointment.id}
        confirmLabel="Yes, Reschedule"
        cancelLabel="Keep it"
        onCancel={() => setShowRescheduleConfirm(false)}
        onSubmit={confirmReschedule}
      />
    </>
  );
};

export default React.memo(AppointmentDetailsModal);
