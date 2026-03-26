import { useCallback, useMemo, useState, useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import axios from 'axios';
import { useAuth } from '../../../context/AuthContext';
import { usePatient } from '../../../context/PatientContext';
import { useSocket } from '../../../context/SocketContext';

// Web navigation hook (only imported on web)
let useNavigate: any = null;
if (Platform.OS === 'web') {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    useNavigate = require('react-router-dom').useNavigate;
  } catch (e) {
    // react-router-dom not available
  }
}
import { getApiUrl } from '../../../utils/networkConfig';
import { secureStorage } from '../../../utils/secureStorage';
import { queueService } from '../../shared_queueing/services/queue.service';
import { appointmentService } from '../../shared_appointments/services/appointment.service';
import { useQueueContext } from '../../shared_queueing/context/QueueContext';
import { useWebNav } from '../../../navigation/web/WebNavContext';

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
  // Platform-aware navigation
  const nativeNavigation = Platform.OS !== 'web' ? (useNavigation() as any) : null;
  const webNavigate = Platform.OS === 'web' && useNavigate ? useNavigate() : null;
  const { setActiveScreen } = useWebNav();
  
  const navigate = useCallback((screen: string, params?: any) => {
    if (Platform.OS === 'web') {
      const webRoutes: Record<string, any> = {
        'Queue': 'queue',
        'Appointments': 'appointments',
        'Profile': 'profile',
        'PatientProfileSettingsScreen': 'profile',
        'PatientManagementScreen': 'home', // Or whatever screen handles this on web
      };
      
      const targetScreen = webRoutes[screen] || screen.toLowerCase();
      setActiveScreen(targetScreen);
      
      // If react-router-dom is present, also update the URL for consistency
      if (webNavigate) {
        const urlRoutes: Record<string, string> = {
          'Queue': '/queue',
          'Appointments': '/appointments',
          'Profile': '/profile',
        };
        webNavigate(urlRoutes[screen] || `/${screen.toLowerCase()}`, { state: params });
      }
    } else if (nativeNavigation) {
      if (screen === 'Queue') {
        (nativeNavigation as any).navigate('Queue');
      } else if (screen === 'Appointments') {
        if (params?.screen) {
          (nativeNavigation as any).navigate('Appointments', { screen: params.screen, params: params.params });
        } else {
          (nativeNavigation as any).navigate('Appointments');
        }
      } else {
        (nativeNavigation as any).navigate(screen, params);
      }
    }
  }, [nativeNavigation, webNavigate, setActiveScreen]);

  const { user } = useAuth();
  const { socket, isConnected } = useSocket();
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

  const { patientData, loading: queueLoading, refreshQueue: globalRefreshQueue } = useQueueContext();
  const queueStatus = patientData.status;
  const [appointments, setAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Load queue status - now handled by context, but we can trigger a refresh if needed
  const refreshQueue = useCallback(async () => {
    return globalRefreshQueue(true);
  }, [globalRefreshQueue]);

  // Load appointments (APPROVED and PENDING)
  const refreshAppointments = useCallback(async () => {
    try {
      // Fetch all upcoming appointments (APPROVED and PENDING status)
      const [approvedRes, pendingRes] = await Promise.all([
        appointmentService.getPatientAppointments({ status: 'APPROVED' }, 1, 20),
        appointmentService.getPatientAppointments({ status: 'PENDING' }, 1, 20),
      ]);
      const allAppointments = [
        ...(approvedRes.appointments || []),
        ...(pendingRes.appointments || []),
      ];
      console.log('[Dashboard] Loaded appointments:', allAppointments.length, allAppointments);
      setAppointments(allAppointments);
    } catch (error) {
      console.error('Error loading appointments:', error);
      setAppointments([]);
    }
  }, []);

  // Listen for real-time queue updates - handled globally in QueueContext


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

    // Fallback polling every 30 seconds to ensure data is fresh (reduced from 5s to prevent reload loop)
    const intervalId = setInterval(() => {
      if (mounted) {
        refreshQueue();
      }
    }, 30000);

    return () => {
      mounted = false;
      clearInterval(intervalId);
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
        navigate('Queue');
      } catch (error) {
        console.error('Error joining queue:', error);
        setModalActionType('queue');
        setShowProfileModal(true);
      }
    };

    handleActionWithPatientSelection('queue', action);
  }, [handleActionWithPatientSelection, navigate]);

  const handleViewQueue = useCallback(() => {
    const action = async () => {
      try {
        const profileCompleted = await fetchProfileCompletionStatus();
        if (!profileCompleted) {
          setModalActionType('queue');
          setShowProfileModal(true);
          return;
        }
        navigate('Queue');
      } catch (error) {
        console.error('Error viewing queue:', error);
        setModalActionType('queue');
        setShowProfileModal(true);
      }
    };

    handleActionWithPatientSelection('queue', action);
  }, [handleActionWithPatientSelection, navigate]);

  const handleProfilePress = useCallback(() => {
    navigate('Profile');
  }, [navigate]);

  const handleReschedule = useCallback(() => {
    handleActionWithPatientSelection('booking', () => {
      // On native, we should go specifically to the booking flow if possible, 
      // but 'Appointments' tab with the list is a safe landing.
      // If we are "Booking Appointment" because there are no appointments,
      // we might want to go to the booking screen directly.
      if (!nextAppointment) {
        navigate('Appointments', { screen: 'PatientBooking', params: { fromDashboard: true } });
      } else {
        navigate('Appointments');
      }
    });
  }, [handleActionWithPatientSelection, navigate, nextAppointment]);

  const handleViewAppointment = useCallback(async () => {
    const isComplete = await ensurePatientProfileIsComplete('booking');
    if (isComplete) {
      navigate('Appointments');
    }
  }, [ensurePatientProfileIsComplete, navigate]);

  const handleCompleteProfile = useCallback(() => {
    if (!selectedPatient) return;

    navigate('PatientProfileSettingsScreen', {
      patientId: selectedPatient.id,
      patientName: `${selectedPatient.first_name} ${selectedPatient.last_name}`,
    });
  }, [navigate, selectedPatient]);

  const handleLogMedicine = useCallback(() => {
    console.log('Log medicine pressed');
  }, []);

  const navigateToPatientManagement = useCallback(() => {
    navigate('PatientManagementScreen');
  }, [navigate]);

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
    handleProfilePress,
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
