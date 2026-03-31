import React, { useMemo, useState } from 'react';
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
  onMarkAsArrived: (queueEntryId: string) => Promise<boolean | void> | void;
  onSkipPatient: (queueEntryId: string) => Promise<boolean | void> | void;
  onCallPatient: (queueEntryId: string) => Promise<boolean | void> | void;
  onRecallPatient: (queueEntryId: string) => Promise<boolean | void> | void;
  onMarkAsNoShow: (queueEntryId: string) => Promise<boolean | void> | void;
  onRemovePatient: (queueEntryId: string) => void;
  onRejoinPatient?: (queueEntryId: string) => Promise<boolean | void> | void;
}

export default function StaffQueueuingDetails({
  visible,
  onClose,
  selectedEntry,
  onMarkAsArrived,
  onSkipPatient,
  onCallPatient,
  onRecallPatient,
  onMarkAsNoShow,
  onRemovePatient,
  onRejoinPatient,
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

  const [loadingAction, setLoadingAction] = useState<string | null>(null);

  const actions = useMemo((): QueueAction[] => {
    if (!selectedEntry) return [];

    const handleAction = async (actionId: string, callback: (id: string) => Promise<boolean | void> | void) => {
      if (loadingAction) return; // prevent duplicate clicks
      try {
        setLoadingAction(actionId);
        const success = await callback(selectedEntry.id);
        if (success !== false) {
          onClose();
        }
      } finally {
        setLoadingAction(null);
      }
    };

    const handleRemoveAction = () => {
      if (loadingAction) return;
      onRemovePatient(selectedEntry.id);
      onClose();
    };

    const removeAction: QueueAction = {
      label: 'Remove from Queue',
      icon: 'delete',
      variant: 'error',
      onPress: handleRemoveAction,
      isLoading: false, 
      isDisabled: !!loadingAction,
    };

    switch (selectedEntry.status) {
      case QueueStatus.WAITING:
        return [
          {
            label: 'Mark as Arrived',
            icon: 'check-circle',
            variant: 'success',
            onPress: () => handleAction('arrived', onMarkAsArrived),
            isLoading: loadingAction === 'arrived',
            isDisabled: !!loadingAction,
          },
          {
            label: 'Skip',
            icon: 'skip-next',
            variant: 'warning',
            onPress: () => handleAction('skip', onSkipPatient),
            isLoading: loadingAction === 'skip',
            isDisabled: !!loadingAction,
          },
          removeAction,
        ];
      case QueueStatus.SKIPPED:
        return [
          ...(selectedEntry.wasArrivedBeforeSkip
            ? [
                {
                  label: 'Call Patient',
                  icon: 'phone',
                  variant: 'primary' as const,
                  onPress: () => handleAction('call', onCallPatient),
                  isLoading: loadingAction === 'call',
                  isDisabled: !!loadingAction,
                },
              ]
            : [
                {
                  label: 'Mark as Arrived',
                  icon: 'check-circle',
                  variant: 'success' as const,
                  onPress: () => handleAction('arrived', onMarkAsArrived),
                  isLoading: loadingAction === 'arrived',
                  isDisabled: !!loadingAction,
                },
              ]),
          ...(onRejoinPatient ? [
            {
              label: 'Rejoin Queue',
              icon: 'refresh',
              variant: 'primary' as const,
              onPress: () => handleAction('rejoin', onRejoinPatient),
              isLoading: loadingAction === 'rejoin',
              isDisabled: !!loadingAction,
            }
          ] : []),
          removeAction,
        ];
      case QueueStatus.ARRIVED:
        return [
          {
            label: 'Call Patient',
            icon: 'phone',
            variant: 'primary',
            onPress: () => handleAction('call', onCallPatient),
            isLoading: loadingAction === 'call',
            isDisabled: !!loadingAction,
          },
          {
            label: 'Skip',
            icon: 'skip-next',
            variant: 'warning',
            onPress: () => handleAction('skip', onSkipPatient),
            isLoading: loadingAction === 'skip',
            isDisabled: !!loadingAction,
          },
          removeAction,
        ];
      case QueueStatus.CALLING:
        return [
          {
            label: 'Recall',
            icon: 'refresh',
            variant: 'primary',
            onPress: () => handleAction('recall', onRecallPatient),
            isLoading: loadingAction === 'recall',
            isDisabled: !!loadingAction,
          },
          {
            label: 'Skip',
            icon: 'skip-next',
            variant: 'warning',
            onPress: () => handleAction('skip', onSkipPatient),
            isLoading: loadingAction === 'skip',
            isDisabled: !!loadingAction,
          },
          removeAction,
        ];
      case QueueStatus.SERVING:
        return [removeAction];
      default:
        return [];
    }
  }, [selectedEntry, onMarkAsArrived, onSkipPatient, onCallPatient, onRecallPatient, onRemovePatient, onClose, loadingAction]);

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
