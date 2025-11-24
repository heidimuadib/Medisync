import { useCallback, useMemo, useState, useEffect } from 'react';
import { useNavigation } from '@react-navigation/native';
import axios from 'axios';
import { useAuth } from '../../../context/AuthContext';
import { usePatient } from '../../../context/PatientContext';
import { getApiUrl } from '../../../utils/networkConfig';
import { secureStorage } from '../../../utils/secureStorage';
import { queueService } from '../../shared_queueing/services/queue.service';
import { appointmentService } from '../../shared_appointments/services/appointment.service';
// import { UserRole } from '../../shared_queueing/types/queue.types';

type ActionType = 'queue' | 'booking';
type PendingAction = () => void | Promise<void>;

type PatientSelectorPatient = {
  id: string;
  first_name: string;
  last_name: string;
  relationship_to_user: string;
};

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

  // --- Real Data Integration using Services directly ---
  const [queueStatus, setQueueStatus] = useState<any>(null);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Load queue status
  const refreshQueue = useCallback(async () => {
    try {
      const status = await queueService.getPatientQueueStatus();
      setQueueStatus(status);
    } catch (error) {
      console.error('Error loading queue status:', error);
      setQueueStatus(null);
    }
  }, []);

  // Load appointments
  const refreshAppointments = useCallback(async () => {
    try {
      const response = await appointmentService.getPatientAppointments({ status: 'SCHEDULED' }, 1, 20);
      setAppointments(response.appointments || []);
    } catch (error) {
      console.error('Error loading appointments:', error);
      setAppointments([]);
    }
  }, []);

  // Load data on mount - only once
  useEffect(() => {
    let mounted = true;

    const loadData = async () => {
      if (!mounted) return;
      setLoading(true);

      try {
        await Promise.all([
          refreshQueue(),
          refreshAppointments()
        ]);
      } catch (error) {
        console.error('Error loading dashboard data:', error);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    loadData();

    return () => {
      mounted = false;
    };
  }, []); // Empty deps - only run once on mount

  // Derive Next Appointment
  const nextAppointment = useMemo(() => {
    if (!appointments || appointments.length === 0) return null;

    const now = new Date();
    const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

    // Filter for future appointments (including today)
    const upcoming = appointments.filter(apt => {
      const aptDate = new Date(apt.appointmentDate);
      const aptMidnight = new Date(aptDate.getFullYear(), aptDate.getMonth(), aptDate.getDate()).getTime();

      // Check if date is today or future
      const isTodayOrFuture = aptMidnight >= todayMidnight;
      return isTodayOrFuture && apt.status !== 'CANCELLED' && apt.status !== 'COMPLETED';
    });

    // Sort by date ascending
    upcoming.sort((a, b) => new Date(a.appointmentDate).getTime() - new Date(b.appointmentDate).getTime());

    return upcoming[0] || null;
  }, [appointments]);

  // -----------------------------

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

  const refreshDashboard = useCallback(() => {
    refreshQueue();
    refreshAppointments();
  }, [refreshQueue, refreshAppointments]);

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
    // Real data exports
    queueStatus,
    nextAppointment,
    refreshDashboard,
  };
}

export type UsePatientDashboardReturn = ReturnType<typeof usePatientDashboard>;
