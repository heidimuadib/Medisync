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
  // Platform-aware navigation
  const nativeNavigation = Platform.OS !== 'web' ? useNavigation() : null;
  const webNavigate = Platform.OS === 'web' && useNavigate ? useNavigate() : null;
  
  const navigate = useCallback((screen: string, params?: any) => {
    if (Platform.OS === 'web' && webNavigate) {
      // Web routes are lowercase with dashes
      const webRoutes: Record<string, string> = {
        'Queue': '/queue',
        'Appointments': '/appointments',
        'PatientProfileSettingsScreen': '/profile',
        'PatientManagementScreen': '/patient-management',
      };
      webNavigate(webRoutes[screen] || `/${screen.toLowerCase()}`, { state: params });
    } else if (nativeNavigation) {
      (nativeNavigation as any).navigate(screen, params);
    }
  }, [nativeNavigation, webNavigate]);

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

  // --- Real Data Integration using Services directly ---
  const [queueStatus, setQueueStatus] = useState<any>(null);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Track last socket update to prevent stale reads
  const lastSocketUpdateRef = useRef<number>(0);

  // Load queue status
  const refreshQueue = useCallback(async () => {
    try {
      const status = await queueService.getPatientQueueStatus();
      
      // If we recently received a socket update (within 5s) saying we ARE in queue,
      // but the fetch says we ARE NOT, trust the socket update (DB might be lagging)
      if (!status?.joined && Date.now() - lastSocketUpdateRef.current < 5000) {
        console.log('[Dashboard] Ignoring stale empty read (trusting socket)');
        return;
      }
      
      setQueueStatus(status);
    } catch (error) {
      console.error('Error loading queue status:', error);
      // Only clear status if we're not in the "sticky" window
      if (Date.now() - lastSocketUpdateRef.current >= 5000) {
        setQueueStatus(null);
      }
    }
  }, []);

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

  // Listen for real-time queue updates (e.g. added by admin)
  useEffect(() => {
    if (!socket || !isConnected || !user?.id) return;

    // Ensure we are joined to our own patient room
    socket.emit('join', { room: `queue:patient:${user.id}` });

    const handleQueueUpdate = async (data: any) => {
      console.log('[Dashboard] Received queue update:', data);

      // Verify this update is for us
      if (data.patientUserId && data.patientUserId !== user.id) {
        return;
      }

      // Optimistic update: ONLY if it looks like a join/add event
      // Check for specific message or queue status 'WAITING'
      const isJoinEvent = data.message?.includes('added') || 
                          data.queueEntry?.status === 'WAITING';

      if (data.queueEntry && isJoinEvent) {
        // Mark that we have a fresh socket update so we can trust it over stale DB reads
        lastSocketUpdateRef.current = Date.now();

        const q = data.queueEntry;
        const optimisticStatus = {
          joined: true,
          id: q.id,
          doctorId: q.doctor_id || q.doctorId,
          queueType: q.queue_type || q.queueType || 'walk-in',
          queueNumber: `MS-${q.queue_number || q.queueNumber}`,
          status: q.status || 'WAITING',
          reasonForVisit: q.reason_for_visit || q.reasonForVisit,
          checkInTime: q.check_in_time || q.checkInTime || new Date().toISOString(),
          peopleAhead: 0, 
          etaMinutes: 0,
          doctor: {
            specialization: 'Updating...',
            firstName: '',
            lastName: ''
          }
        };
        console.log('[Dashboard] Optimistic update:', optimisticStatus);
        setQueueStatus(optimisticStatus);
      }
      
      // Aggressive refresh
      await refreshQueue();
      setTimeout(refreshQueue, 1000);
      setTimeout(refreshQueue, 2000);
      setTimeout(refreshQueue, 3000);
    };

    // Listen for specific patient added event (targeted) and general join (if broadcasted)
    socket.on('queue:patient_added', handleQueueUpdate);
    socket.on('queue:patient:joined', handleQueueUpdate); 
    socket.on('queue:status_changed', handleQueueUpdate); // Also listen for status changes

    return () => {
      socket.off('queue:patient_added', handleQueueUpdate);
      socket.off('queue:patient:joined', handleQueueUpdate);
      socket.off('queue:status_changed', handleQueueUpdate);
    };
  }, [socket, isConnected, refreshQueue, user?.id]);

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

    // Fallback polling every 5 seconds to ensure data is fresh
    const intervalId = setInterval(() => {
      if (mounted) {
        refreshQueue();
      }
    }, 5000);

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

  const handleReschedule = useCallback(() => {
    handleActionWithPatientSelection('booking', () => {
      navigate('Appointments');
    });
  }, [handleActionWithPatientSelection, navigate]);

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
