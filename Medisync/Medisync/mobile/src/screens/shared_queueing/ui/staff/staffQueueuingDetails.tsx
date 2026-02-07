import React, { useMemo } from 'react';
import { QueueStatus, QueueType } from '../../types/queue.types';
import QueueDetailsModalBase, { QueueAction } from '../shared/QueueDetailsModalBase';
import { appointmentTheme } from '../../../shared_appointments/theme';
import { MaterialIcons } from '@expo/vector-icons';
import { fetchLatestPatientVitals } from '../../../../services/staffService';

interface QueueEntry {
  id: string;
  queueNumber: number | string;
  status: QueueStatus;
  type: QueueType;
  reasonForVisit?: string;
  createdAt: string;
  patientId?: string;
  patient: {
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    address?: string;
    relationshipToUser?: string;
    primaryUserFirstName?: string;
    primaryUserLastName?: string;
    primaryUserEmail?: string;
    primaryUserPhone?: string;
    primaryUserAddress?: string;
    primaryUserDOB?: string;
    primaryUserGender?: string;
    dateOfBirth?: string;
    gender?: string;
  };
  doctor?: {
    id: string;
    firstName?: string;
    lastName?: string;
    first_name?: string;
    last_name?: string;
    specialization?: string;
  };
  wasArrivedBeforeSkip?: boolean;
}

interface StaffQueueuingDetailsProps {
  visible: boolean;
  onClose: () => void;
  selectedEntry: QueueEntry | null;
  onMarkAsArrived: (queueEntryId: string) => void;
  onSkipPatient: (queueEntryId: string) => void;
  onCallPatient: (queueEntryId: string) => void;
  onRecallPatient: (queueEntryId: string) => void;
  onFinishConsultation: (queueEntryId: string) => void;
  onMarkAsDone: (queueEntryId: string) => void;
  onMarkAsNoShow: (queueEntryId: string) => void;
}

export default function StaffQueueuingDetails({
  visible,
  onClose,
  selectedEntry,
  onMarkAsArrived,
  onSkipPatient,
  onCallPatient,
  onRecallPatient,
  onFinishConsultation,
  onMarkAsDone,
  onMarkAsNoShow,
}: StaffQueueuingDetailsProps) {
  if (!selectedEntry) return null;

  // Convert QueueEntry patient to Patient format
  const patient = useMemo(() => {
    if (!selectedEntry.patient) return undefined;
    const p = selectedEntry.patient;
    return {
      id: (selectedEntry as any).patientId || (p as any).id || '',
      userId: (p as any).userId || (p as any).id || (selectedEntry as any).patientId || '',
      primaryPatientId: (p as any).primaryPatientId,
      firstName: p.firstName || '',
      lastName: p.lastName || '',
      email: p.email || '',
      phoneNumber: p.phone,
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
  }, [selectedEntry]);

  // Convert QueueEntry doctor to Doctor format
  const doctor = useMemo(() => {
    if (!selectedEntry.doctor) return undefined;
    const d = selectedEntry.doctor;
    return {
      id: d.id,
      userId: '',
      firstName: d.firstName || d.first_name || '',
      lastName: d.lastName || d.last_name || '',
      email: '',
      specialization: d.specialization,
    };
  }, [selectedEntry]);

  const actions = useMemo((): QueueAction[] => {
    if (!selectedEntry) return [];

    const handleAction = (callback: () => void) => {
      callback();
      onClose();
    };

    switch (selectedEntry.status) {
      case QueueStatus.WAITING:
        return [
          {
            label: 'Mark as Arrived',
            icon: 'check-circle',
            variant: 'success',
            onPress: () => handleAction(() => onMarkAsArrived(selectedEntry.id)),
          },
          {
            label: 'Skip',
            icon: 'skip-next',
            variant: 'warning',
            onPress: () => handleAction(() => onSkipPatient(selectedEntry.id)),
          },
        ];
      case QueueStatus.SKIPPED:
        return selectedEntry.wasArrivedBeforeSkip
          ? [
              {
                label: 'Call Patient',
                icon: 'phone',
                variant: 'primary',
                onPress: () => handleAction(() => onCallPatient(selectedEntry.id)),
              },
            ]
          : [
              {
                label: 'Mark as Arrived',
                icon: 'check-circle',
                variant: 'success',
                onPress: () => handleAction(() => onMarkAsArrived(selectedEntry.id)),
              },
            ];
      case QueueStatus.ARRIVED:
        return [
          {
            label: 'Call Patient',
            icon: 'phone',
            variant: 'primary',
            onPress: () => handleAction(() => onCallPatient(selectedEntry.id)),
          },
          {
            label: 'Skip',
            icon: 'skip-next',
            variant: 'warning',
            onPress: () => handleAction(() => onSkipPatient(selectedEntry.id)),
          },
        ];
      case QueueStatus.CALLING:
        return [
          {
            label: 'Recall',
            icon: 'refresh',
            variant: 'primary',
            onPress: () => handleAction(() => onRecallPatient(selectedEntry.id)),
          },
          {
            label: 'Skip',
            icon: 'skip-next',
            variant: 'warning',
            onPress: () => handleAction(() => onSkipPatient(selectedEntry.id)),
          },
        ];
      case QueueStatus.SERVING:
        return [
          {
            label: 'Finish Consultation',
            icon: 'check-circle',
            variant: 'success',
            onPress: () => handleAction(() => onFinishConsultation(selectedEntry.id)),
          },
          {
            label: 'Mark as Done',
            icon: 'done',
            variant: 'primary',
            onPress: () => handleAction(() => onMarkAsDone(selectedEntry.id)),
          },
        ];
      default:
        return [];
    }
  }, [selectedEntry, onMarkAsArrived, onSkipPatient, onCallPatient, onRecallPatient, onFinishConsultation, onMarkAsDone, onClose]);

  return (
    <QueueDetailsModalBase
      visible={visible}
      onClose={onClose}
      patient={patient}
      doctor={doctor}
      showPatientInfo={true}
      showDoctorInfo={!!doctor}
      queueNumber={selectedEntry.queueNumber}
      status={selectedEntry.status}
      queueType={selectedEntry.type}
      reasonForVisit={selectedEntry.reasonForVisit}
      createdAt={selectedEntry.createdAt}
      actions={actions}
      title="Queue Entry Details"
      subtitle="Review patient information and queue status"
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
