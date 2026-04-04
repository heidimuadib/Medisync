import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { Platform } from 'react-native';
import { useAuth } from '../../../context/AuthContext';
import { useSocket } from '../../../context/SocketContext';
import { queueService } from '../services/queue.service';
import { PatientQueueEntry, PatientQueueStats, QueueStatus, QueueType, QueueError, DoctorQueueEntry, DoctorQueueStats, StaffQueueEntry, StaffQueueStats, UserRole } from '../types/queue.types';

const PATIENT_QUEUE_CACHE_KEY = 'medisync_patient_queue_cache';

// 🚀 Fast Module-Level Memory Cache for Instant Re-mounts
let MEMORY_QUEUE_CACHE: any | null = null;

// Cross-platform cache helpers
const saveQueueCache = async (data: any) => {
  try {
    const json = JSON.stringify(data);
    if (Platform.OS === 'web') {
      localStorage.setItem(PATIENT_QUEUE_CACHE_KEY, json);
    } else {
      const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
      await AsyncStorage.setItem(PATIENT_QUEUE_CACHE_KEY, json);
    }
  } catch {}
};

const loadQueueCache = async (): Promise<any | null> => {
  try {
    let json: string | null = null;
    if (Platform.OS === 'web') {
      json = localStorage.getItem(PATIENT_QUEUE_CACHE_KEY);
    } else {
      const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
      json = await AsyncStorage.getItem(PATIENT_QUEUE_CACHE_KEY);
    }
    return json ? JSON.parse(json) : null;
  } catch {
    return null;
  }
};

const clearQueueCache = async () => {
  try {
    if (Platform.OS === 'web') {
      localStorage.removeItem(PATIENT_QUEUE_CACHE_KEY);
    } else {
      const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
      await AsyncStorage.removeItem(PATIENT_QUEUE_CACHE_KEY);
    }
  } catch {}
};

interface QueueContextType {
  // Common states
  loading: boolean;
  refreshing: boolean;
  error: QueueError | null;
  lastUpdate: Date | null;
  refreshQueue: (silent?: boolean) => Promise<any>;

  // Role-specific data
  patientData: {
    status: any;
    queue: PatientQueueEntry[];
    stats: PatientQueueStats;
  };
  doctorData: {
    queue: DoctorQueueEntry[];
    stats: DoctorQueueStats;
  };
  staffData: {
    queue: StaffQueueEntry[];
    stats: StaffQueueStats;
  };
}

export const QueueContext = createContext<QueueContextType | undefined>(undefined);

export const QueueProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const { socket, isConnected } = useSocket();
  
  // States with synchronous initial cache load for Web / Priority memory load for Native
  const initialCache = Platform.OS === 'web' ? (() => {
    try {
      if (MEMORY_QUEUE_CACHE) return MEMORY_QUEUE_CACHE;
      const json = localStorage.getItem(PATIENT_QUEUE_CACHE_KEY);
      const parsed = json ? JSON.parse(json) : null;
      MEMORY_QUEUE_CACHE = parsed;
      return parsed;
    } catch { return null; }
  })() : MEMORY_QUEUE_CACHE;

  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<QueueError | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  
  // Patient specific
  const [patientQueue, setPatientQueue] = useState<PatientQueueEntry[]>(initialCache?.queue || []);
  const [patientStats, setPatientStats] = useState<PatientQueueStats | any>(initialCache?.stats || null);

  // Doctor specific
  const [doctorQueue, setDoctorQueue] = useState<DoctorQueueEntry[]>([]);
  const [doctorStats, setDoctorStats] = useState<DoctorQueueStats | any>(null);

  // Staff specific
  const [staffQueue, setStaffQueue] = useState<StaffQueueEntry[]>([]);
  const [staffStats, setStaffStats] = useState<StaffQueueStats | any>(null);
  
  const lastRequestIdRef = useRef(0);
  const isInitialLoadDone = useRef(false);
  const cacheRestoredRef = useRef(false);

  // Restore cached patient queue on mount for instant display
  useEffect(() => {
    if (cacheRestoredRef.current) return;
    
    const restore = async () => {
      const cached = await loadQueueCache();
      if (cached) {
        if (cached.queue && cached.queue.length > 0 && !isInitialLoadDone.current) {
          setPatientQueue(cached.queue);
          setPatientStats(cached.stats);
        }
      }
      cacheRestoredRef.current = true;
    };
    
    restore();
  }, []); // Run regardless of user state to show cached data asap

  const loadQueueData = useCallback(async (reset = false, silent = false) => {
    if (!isAuthenticated || !user) return;

    const requestId = ++lastRequestIdRef.current;
    const role = user.role as UserRole;
    
    try {
      if (reset && !silent) setLoading(true);
      else if (!silent) setRefreshing(true);
      
      setError(null);

      if (role === 'PATIENT') {
        const queueStatus = await queueService.getPatientQueueList();
        if (requestId < lastRequestIdRef.current) return;

        if (queueStatus && queueStatus.joined) {
          const mappedQueueStatus: PatientQueueEntry = {
            ...queueStatus,
            id: queueStatus.id,
            queueNumber: queueStatus.queueNumber,
            status: queueStatus.status,
            type: queueStatus.queueType || QueueType.WALK_IN,
            reasonForVisit: queueStatus.reasonForVisit,
            checkInTime: queueStatus.checkInTime,
            consultationStartTime: queueStatus.nowServingConsultationStartTime,
            doctor: {
              id: queueStatus.doctorId || 'unknown',
              userId: queueStatus.doctorUserId || 'unknown',
              firstName: queueStatus.doctorName?.split(' ')[0] || 'Unknown',
              lastName: queueStatus.doctorName?.split(' ').slice(1).join(' ') || 'Doctor',
              specialization: queueStatus.department,
            },
            peopleAhead: queueStatus.peopleAhead || 0,
            etaMinutes: queueStatus.etaMinutes || ((queueStatus.peopleAhead || 0) + 1) * 10,
            isNext: queueStatus.peopleAhead === 0,
            patientId: queueStatus.patientId || null,
            patient: queueStatus.patient || null,
          } as any;

          setPatientQueue([mappedQueueStatus]);
          const newStats = {
            total: 1,
            waiting: queueStatus.status === QueueStatus.WAITING ? 1 : 0,
            arrived: queueStatus.status === QueueStatus.ARRIVED ? 1 : 0,
            calling: queueStatus.status === QueueStatus.CALLING ? 1 : 0,
            serving: queueStatus.status === QueueStatus.SERVING ? 1 : 0,
            done: queueStatus.status === QueueStatus.DONE ? 1 : 0,
            cancelled: queueStatus.status === QueueStatus.CANCELLED ? 1 : 0,
            skipped: queueStatus.status === QueueStatus.SKIPPED ? 1 : 0,
            myPosition: queueStatus.peopleAhead ? queueStatus.peopleAhead + 1 : 1,
            estimatedWaitTime: queueStatus.etaMinutes,
            isNext: queueStatus.peopleAhead === 0,
          };
          setPatientStats(newStats);
          // Update memory and disk cache
          MEMORY_QUEUE_CACHE = { queue: [mappedQueueStatus], stats: newStats };
          saveQueueCache(MEMORY_QUEUE_CACHE);
        } else {
          setPatientQueue([]);
          setPatientStats(null);
          MEMORY_QUEUE_CACHE = null;
          // Clear stale cache when patient is no longer in queue
          clearQueueCache();
        }
      } else if (role === 'DOCTOR') {
        const response = await queueService.getDoctorQueue({}, 1, 50);
        if (requestId < lastRequestIdRef.current) return;
        setDoctorQueue(response.queue);
        setDoctorStats(response.stats);
      } else if (role === 'STAFF') {
        const response = await queueService.getStaffQueue({}, 1, 50);
        if (requestId < lastRequestIdRef.current) return;
        setStaffQueue(response.queue);
        setStaffStats(response.stats);
      }
      
      setLastUpdate(new Date());
      isInitialLoadDone.current = true;
    } catch (err) {
      if (requestId < lastRequestIdRef.current) return;
      setError(err as QueueError);
    } finally {
      if (requestId === lastRequestIdRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [isAuthenticated, user]);

  const refreshQueue = useCallback(async (silent = false) => {
    return await loadQueueData(false, silent);
  }, [loadQueueData]);

  // Global background loading trigger
  useEffect(() => {
    if (isAuthenticated && user && !isInitialLoadDone.current) {
      refreshQueue(true); 
    } else if (!isAuthenticated) {
      setPatientQueue([]);
      setDoctorQueue([]);
      setStaffQueue([]);
      isInitialLoadDone.current = false;
    }
  }, [isAuthenticated, user, refreshQueue]);

  // Socket listeners for background refresh
  useEffect(() => {
    if (!socket || !isAuthenticated) return;

    const handleUpdate = () => {
      refreshQueue(true); 
    };

    socket.on('queue:status_update', handleUpdate);
    socket.on('queue:updated', handleUpdate);
    socket.on('queue:patient_joined', handleUpdate);
    socket.on('queue:patient_left', handleUpdate);
    socket.on('queue:patient_arrived', handleUpdate);
    socket.on('queue:skipped', handleUpdate);
    socket.on('user:status_changed', handleUpdate);
    socket.on('user:merged', handleUpdate);
    
    // Add staff specific events if needed
    if (user?.role === 'STAFF') {
      socket.on('queue:global_update', handleUpdate);
    }

    return () => {
      socket.off('queue:status_update', handleUpdate);
      socket.off('queue:updated', handleUpdate);
      socket.off('queue:patient_joined', handleUpdate);
      socket.off('queue:patient_left', handleUpdate);
      socket.off('queue:patient_arrived', handleUpdate);
      socket.off('queue:skipped', handleUpdate);
      socket.off('queue:global_update', handleUpdate);
      socket.off('user:status_changed', handleUpdate);
      socket.off('user:merged', handleUpdate);
    };
  }, [socket, isAuthenticated, refreshQueue, user?.role]);

  // Polling fallback
  useEffect(() => {
    if (!isAuthenticated) return;
    const interval = setInterval(() => {
      refreshQueue(true);
    }, 60000);
    return () => clearInterval(interval);
  }, [isAuthenticated, refreshQueue]);

  const value = {
    loading,
    refreshing,
    error,
    refreshQueue,
    lastUpdate,
    patientData: {
      status: patientQueue[0] || { joined: false },
      queue: patientQueue,
      stats: patientStats || {},
    },
    doctorData: {
      queue: doctorQueue,
      stats: doctorStats || {},
    },
    staffData: {
      queue: staffQueue,
      stats: staffStats || {},
    }
  };

  return <QueueContext.Provider value={value}>{children}</QueueContext.Provider>;
};

export const useQueueContext = () => {
  const context = useContext(QueueContext);
  if (context === undefined) {
    throw new Error('useQueueContext must be used within a QueueProvider');
  }
  return context;
};
