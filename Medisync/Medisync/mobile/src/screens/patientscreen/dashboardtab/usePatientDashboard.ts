import { useCallback, useMemo, useState, useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import dayjs from 'dayjs';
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

// 🚀 Fast Module-Level Memory Cache for Instant Re-mounts
let MEMORY_CACHE: any[] | null = null;
const CACHE_KEY = 'medisync_patient_dashboard_cache';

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

  // Synchronous initial cache load for Web / Priority memory load for Native
  const initialCache = Platform.OS === 'web' ? (() => {
    try {
      if (MEMORY_CACHE) return MEMORY_CACHE;
      const cached = localStorage.getItem(CACHE_KEY);
      const parsed = cached ? JSON.parse(cached) : [];
      MEMORY_CACHE = parsed;
      return parsed;
    } catch { return []; }
  })() : (MEMORY_CACHE || []);

  const [appointments, setAppointments] = useState<any[]>(initialCache);
  const [loading, setLoading] = useState(false);
  const isInitialLoad = useRef(true);

  // Load from cache initially (Native only - Web already handled by initializer)
  useEffect(() => {
    if (Platform.OS === 'web' && MEMORY_CACHE) return;
    
    const restoreCache = async () => {
      try {
        if (MEMORY_CACHE && appointments.length === 0) {
          setAppointments(MEMORY_CACHE);
          return;
        }
        
        const cached = await AsyncStorage.getItem(CACHE_KEY);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed && Array.isArray(parsed) && appointments.length === 0) {
            MEMORY_CACHE = parsed;
            setAppointments(parsed);
          }
        }
      } catch (e) {
        console.log('[Dashboard] Cache restore failed', e);
      }
    };
    restoreCache();
  }, [appointments.length]);

  // Load queue status - now handled by context, but we can trigger a refresh if needed
  const refreshQueue = useCallback(async () => {
    // globalRefreshQueue in context supports silent boolean, but we use it safely here
    return globalRefreshQueue();
  }, [globalRefreshQueue]);

  // Load appointments (APPROVED and PENDING)
  const refreshAppointments = useCallback(async () => {
    try {
      // Fetch all upcoming appointments in a SINGLE call for speed
      const response = await appointmentService.getPatientAppointments({ 
        status: 'APPROVED,PENDING,SCHEDULED,IN_PROGRESS,RESCHEDULED' as any,
        showUpcoming: true 
      }, 1, 20);
      
      const allAppointments = response.appointments || [];
      console.log('[Dashboard] Fast-loaded appointments:', allAppointments.length);
      MEMORY_CACHE = allAppointments; // Update Memory
      setAppointments(allAppointments);
      
      // Save to cache
      try {
        const json = JSON.stringify(allAppointments);
        if (Platform.OS === 'web') localStorage.setItem(CACHE_KEY, json);
        else await AsyncStorage.setItem(CACHE_KEY, json);
      } catch (e) {}
    } catch (error) {
      console.error('Error loading appointments:', error);
      // Don't clear appointments if network fails - keep stale cache for UX
    }
  }, []);

  // Listen for real-time queue updates - handled globally in QueueContext


  // Load data on mount and specifically on focus for native
  const loadData = useCallback(async () => {
    // Only show loading indicator on the very first mount
    if (isInitialLoad.current) {
      setLoading(true);
    }

    try {
      await Promise.all([
        refreshQueue(),
        refreshAppointments()
      ]);
      isInitialLoad.current = false;
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  }, [refreshQueue, refreshAppointments]);

  // Handle focus for React Navigation (Native)
  useEffect(() => {
    if (Platform.OS !== 'web' && nativeNavigation) {
      const unsubscribe = nativeNavigation.addListener('focus', () => {
        loadData();
      });
      return unsubscribe;
    }
    return () => {};
  }, [nativeNavigation, loadData]);

  // Initial load and periodic refresh
  useEffect(() => {
    loadData();

    // Fallback polling every 30 seconds
    const intervalId = setInterval(() => {
      loadData();
    }, 30000);

    return () => clearInterval(intervalId);
  }, [loadData]);

  // Derive Next Appointment
  const nextAppointment = useMemo(() => {
    if (!appointments || appointments.length === 0) return null;

    const now = dayjs();
    const today = now.startOf('day');

    // Filter for future appointments (including today)
    const upcoming = appointments.filter(apt => {
      const aptDate = dayjs(apt.appointmentDate).startOf('day');
      
      // Check if date is today or future
      const isTodayOrFuture = aptDate.isSame(today) || aptDate.isAfter(today);
      
      // Only show actionable statuses on dashboard
      const activeStatuses = ['PENDING', 'APPROVED', 'SCHEDULED', 'IN_PROGRESS', 'RESCHEDULED'];
      return isTodayOrFuture && activeStatuses.includes(apt.status);
    });

    // Sort by date ascending (closest first)
    // If dates are target-matched, sort by appointment date string
    return upcoming.sort((a, b) => {
      const dateA = dayjs(a.appointmentDate).valueOf();
      const dateB = dayjs(b.appointmentDate).valueOf();
      return dateA - dateB;
    })[0] || null;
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
      // Land on the Appointments base screen (list/calendar) 
      // instead of jumping directly to the booking stepper.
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
