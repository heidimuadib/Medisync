import React, { useMemo } from 'react';
import { Alert, Platform } from 'react-native';
import { QueueStatus, QueueType, Patient } from '../../types/queue.types';
import QueueDetailsModalBase, { QueueAction } from '../shared/QueueDetailsModalBase';
import { fetchLatestPatientVitals } from '../../../../services/staffService';

interface PatientDetailsModalProps {
  visible: boolean;
  patient: any | null;
  onClose: () => void;
  onStartConsultation: (patient: any) => void;
  onMarkCompleted: (patient: any) => void;
  onMarkArrived: (patient: any) => void;
}

export default function PatientDetailsModal({ 
  visible, 
  patient, 
  onClose, 
  onStartConsultation,
  onMarkCompleted,
  onMarkArrived 
}: PatientDetailsModalProps) {
  if (!patient) return null;

  // Convert doctor queue patient format to Patient format
  const patientData = useMemo((): Patient | undefined => {
    if (!patient?.patient) return undefined;
    const p = patient.patient;
    return {
      id: patient.patientId || p.id || '',
      userId: (p as any).userId || patient.patientId || p.id || '',
      primaryPatientId: (p as any).primaryPatientId,
      firstName: p.firstName || '',
      lastName: p.lastName || '',
      email: p.email || '',
      phoneNumber: p.phoneNumber,
      address: p.address,
      dateOfBirth: p.dateOfBirth,
      gender: p.gender as any,
      relationshipToUser: p.relationshipToUser,
      primaryUserFirstName: p.primaryUserFirstName,
      primaryUserLastName: p.primaryUserLastName,
      primaryUserEmail: p.primaryUserEmail,
      primaryUserPhone: p.primaryUserPhone,
      primaryUserAddress: p.primaryUserAddress,
      primaryUserDOB: p.primaryUserDOB,
      primaryUserGender: p.primaryUserGender,
    };
  }, [patient]);

  // Determine queue status
  const queueStatus = useMemo((): QueueStatus => {
    if (patient.status === 'CALLING') return QueueStatus.CALLING;
    if (patient.status === 'ARRIVED') return QueueStatus.ARRIVED;
    if (patient.status === 'SERVING') return QueueStatus.SERVING;
    return QueueStatus.WAITING;
  }, [patient.status]);

  // Determine queue type
  const queueType = useMemo((): QueueType | undefined => {
    const isWalkIn = !patient.appointment_id || 
                    patient.type === QueueType.WALK_IN || 
                    patient.queue_type === 'walk-in' ||
                    patient.queue_type === 'walk_in';
    return isWalkIn ? QueueType.WALK_IN : QueueType.SCHEDULED;
  }, [patient]);

  const handleStartConsultation = () => {
    const message = `Start consultation with ${patient.patient_name || 'Patient'}?`;
    if (Platform.OS === 'web') {
      if ((window as any).confirm(message)) {
        onStartConsultation(patient);
        onClose();
      }
    } else {
      Alert.alert(
        'Start Consultation',
        message,
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Start', 
            onPress: () => {
              onStartConsultation(patient);
              onClose();
            }
          }
        ]
      );
    }
  };

  const handleMarkCompleted = () => {
    const message = `Mark consultation with ${patient.patient_name || 'Patient'} as completed?`;
    if (Platform.OS === 'web') {
      if ((window as any).confirm(message)) {
        onMarkCompleted(patient);
        onClose();
      }
    } else {
      Alert.alert(
        'Mark as Completed',
        message,
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Mark Completed', 
            onPress: () => {
              onMarkCompleted(patient);
              onClose();
            }
          }
        ]
      );
    }
  };

  const handleMarkArrived = () => {
    const message = `Mark ${patient.patient_name || 'Patient'} as arrived?`;
    if (Platform.OS === 'web') {
      if ((window as any).confirm(message)) {
        onMarkArrived(patient);
        onClose();
      }
    } else {
      Alert.alert(
        'Mark as Arrived',
        message,
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Mark Arrived', 
            onPress: () => {
              onMarkArrived(patient);
              onClose();
            }
          }
        ]
      );
    }
  };

  const isCalling = patient.status === 'CALLING';
  const isArrived = patient.status === 'ARRIVED';
  const isServing = patient.status === 'SERVING';

  const actions = useMemo((): QueueAction[] => {
    if (!isServing) {
      return [
        {
          label: 'Start Consultation',
          icon: 'play-arrow',
          variant: 'primary',
          onPress: handleStartConsultation,
        },
      ];
    }
    
    return [
      {
        label: 'Mark as Completed',
        icon: 'check-circle',
        variant: 'success',
        onPress: handleMarkCompleted,
      },
    ];
  }, [isServing, handleStartConsultation, handleMarkCompleted]);

  return (
    <QueueDetailsModalBase
      visible={visible}
      onClose={onClose}
      patient={patientData}
      showPatientInfo={true}
      showDoctorInfo={false}
      queueNumber={patient.queueNumber || patient.queue_number}
      status={queueStatus}
      queueType={queueType}
      reasonForVisit={patient.reasonForVisit || patient.reason_for_visit}
      checkInTime={patient.checkInTime || patient.check_in_time}
      consultationStartTime={patient.consultation_start_time}
      consultationEndTime={patient.consultation_end_time}
      actions={actions}
      title="Patient Details"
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
  );
}
