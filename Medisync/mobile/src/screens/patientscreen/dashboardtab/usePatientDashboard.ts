import { useCallback, useMemo, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import axios from 'axios';
import { useAuth } from '../../../context/AuthContext';
import { usePatient } from '../../../context/PatientContext';
import { getApiUrl } from '../../../utils/networkConfig';
import { secureStorage } from '../../../utils/secureStorage';

type ActionType = 'queue' | 'booking';
type PendingAction = () => void | Promise<void>;

type PatientSelectorPatient = {
  id: string;
  first_name: string;
  last_name: string;
  relationship_to_user: string;
};

const MEDICATIONS_MOCK = [
  { id: '1', name: 'Amoxicillin 500mg', time: '8:00 AM', status: 'taken' },
  { id: '2', name: 'Vitamin D3 1000IU', time: '12:00 PM', status: 'upcoming' },
] as const;

async function fetchProfileCompletionStatus() {
  const token = await secureStorage.getItem('access_token');
  const { data } = await axios.get(getApiUrl('/auth/me'), {
    headers: { Authorization: `Bearer ${token}` },
  });
  return Boolean(data?.profile_completed);
}

export function usePatientDashboard() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const {
    selectedPatient,
    hasMultiplePatients,
    checkProfileCompletion: checkPatientProfileCompletion,
  } = usePatient();

  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showPatientSelector, setShowPatientSelector] = useState(false);
  const [modalActionType, setModalActionType] = useState<ActionType>('queue');
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);

  const multiplePatients = hasMultiplePatients();

  const handleNotificationsPress = useCallback(() => {
    console.log('Notifications pressed');
  }, []);

  const openPatientSelector = useCallback(() => {
    setShowPatientSelector(true);
  }, []);

  const closePatientSelector = useCallback(() => {
    setShowPatientSelector(false);
    setPendingAction(null);
  }, []);

  const ensurePatientProfileIsComplete = useCallback(async (
    actionType: ActionType,
  ): Promise<boolean> => {
    if (!selectedPatient) {
      console.error('No patient selected');
      return false;
    }

    try {
      const isComplete = await checkPatientProfileCompletion(selectedPatient.id);
      if (!isComplete) {
        setModalActionType(actionType);
        setShowProfileModal(true);
        return false;
      }
      return true;
    } catch (error) {
      console.error('Error checking profile completion:', error);
      setModalActionType(actionType);
      setShowProfileModal(true);
      return false;
    }
  }, [checkPatientProfileCompletion, selectedPatient]);

  const handleActionWithPatientSelection = useCallback(
    (actionType: ActionType, action: PendingAction) => {
      if (multiplePatients) {
        setModalActionType(actionType);
        setPendingAction(() => action);
        setShowPatientSelector(true);
        return;
      }

      action();
    },
    [multiplePatients],
  );

  const handlePatientSelected = useCallback(
    async (patient: PatientSelectorPatient) => {
      setShowPatientSelector(false);

      try {
        const isComplete = await checkPatientProfileCompletion(patient.id);
        if (!isComplete) {
          setShowProfileModal(true);
          return;
        }

        if (pendingAction) {
          await Promise.resolve(pendingAction());
          setPendingAction(null);
        }
      } catch (error) {
        console.error('Error checking profile completion:', error);
        setShowProfileModal(true);
      }
    },
    [checkPatientProfileCompletion, pendingAction],
  );

  const handleJoinQueue = useCallback(() => {
    const action = async () => {
      try {
        const profileCompleted = await fetchProfileCompletionStatus();
        if (!profileCompleted) {
          setModalActionType('queue');
          setShowProfileModal(true);
          return;
        }
        navigation.navigate('Queue');
      } catch (error) {
        console.error('Error joining queue:', error);
        setModalActionType('queue');
        setShowProfileModal(true);
      }
    };

    handleActionWithPatientSelection('queue', action);
  }, [handleActionWithPatientSelection, navigation]);

  const handleViewQueue = useCallback(() => {
    const action = async () => {
      try {
        const profileCompleted = await fetchProfileCompletionStatus();
        if (!profileCompleted) {
          setModalActionType('queue');
          setShowProfileModal(true);
          return;
        }
        navigation.navigate('Queue');
      } catch (error) {
        console.error('Error viewing queue:', error);
        setModalActionType('queue');
        setShowProfileModal(true);
      }
    };

    handleActionWithPatientSelection('queue', action);
  }, [handleActionWithPatientSelection, navigation]);

  const handleReschedule = useCallback(() => {
    handleActionWithPatientSelection('booking', () => {
      navigation.navigate('Appointments');
    });
  }, [handleActionWithPatientSelection, navigation]);

  const handleViewAppointment = useCallback(async () => {
    const isComplete = await ensurePatientProfileIsComplete('booking');
    if (isComplete) {
      navigation.navigate('Appointments');
    }
  }, [ensurePatientProfileIsComplete, navigation]);

  const handleCompleteProfile = useCallback(() => {
    if (!selectedPatient) return;

    navigation.navigate('PatientProfileSettingsScreen', {
      patientId: selectedPatient.id,
      patientName: `${selectedPatient.first_name} ${selectedPatient.last_name}`,
    });
  }, [navigation, selectedPatient]);

  const handleLogMedicine = useCallback(() => {
    console.log('Log medicine pressed');
  }, []);

  const navigateToPatientManagement = useCallback(() => {
    navigation.navigate('PatientManagementScreen');
  }, [navigation]);

  const closeProfileModal = useCallback(() => {
    setShowProfileModal(false);
  }, []);

  const medications = useMemo(() => MEDICATIONS_MOCK.map((med) => ({ ...med })), []);

  return {
    user,
    selectedPatient,
    multiplePatients,
    showProfileModal,
    closeProfileModal,
    modalActionType,
    showPatientSelector,
    openPatientSelector,
    closePatientSelector,
    handlePatientSelected,
    handleNotificationsPress,
    handleJoinQueue,
    handleViewQueue,
    handleReschedule,
    handleViewAppointment,
    handleCompleteProfile,
    handleLogMedicine,
    navigateToPatientManagement,
    medications,
  };
}

export type UsePatientDashboardReturn = ReturnType<typeof usePatientDashboard>;
