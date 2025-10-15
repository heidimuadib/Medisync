import { useState, useEffect, useCallback, useMemo } from 'react';
import { Alert } from 'react-native';
import { useSocket } from '../../../context/SocketContext';
import {
  BaseQueueEntry,
  DoctorQueueEntry,
  PatientQueueEntry,
  StaffQueueEntry,
  QueueStats,
  DoctorQueueStats,
  PatientQueueStats,
  StaffQueueStats,
  QueueFilters,
  DoctorQueueFilters,
  PatientQueueFilters,
  StaffQueueFilters,
  QueueError,
  UseQueueReturn,
  UserRole,
  QueueStatus,
  QueueType
} from '../types/queue.types';
import { queueService } from '../services/queue.service';

// Base hook interface
interface UseQueueProps {
  userRole: UserRole;
  initialFilters?: QueueFilters;
  autoRefresh?: boolean;
  refreshInterval?: number;
  initialLoad?: boolean;
}

// Doctor queue hook
export const useDoctorQueue = (
  initialFilters: DoctorQueueFilters = {},
  options: { autoRefresh?: boolean; refreshInterval?: number } = {}
): UseQueueReturn<DoctorQueueEntry> => {
  const { autoRefresh = false, refreshInterval = 30000 } = options;
  const { socket } = useSocket();
  
  const [queue, setQueue] = useState<DoctorQueueEntry[]>([]);
  const [stats, setStats] = useState<DoctorQueueStats>({
    total: 0,
    waiting: 0,
    inConsultation: 0,
    finished: 0,
    walkInCount: 0,
    scheduledCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<QueueError | null>(null);
  const [filters, setFilters] = useState<DoctorQueueFilters>(initialFilters);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Load queue
  const loadQueue = useCallback(async (pageNum = 1, reset = false) => {
    try {
      if (reset) {
        setLoading(true);
        setPage(1);
      } else if (pageNum > 1) {
        setRefreshing(true);
      }

      setError(null);

      const response = await queueService.getDoctorQueue(filters, pageNum, 20);
      
      if (reset) {
        setQueue(response.queue);
        setStats(response.stats);
      } else {
        setQueue(prev => [...prev, ...response.queue]);
      }

      setHasMore(response.pagination ? pageNum < response.pagination.totalPages : false);
      setPage(pageNum);
    } catch (err) {
      const error = err as QueueError;
      setError(error);
      console.error('Error loading doctor queue:', error);
      
      if (reset) {
        Alert.alert('Error', `Failed to load queue: ${error.message}`);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filters]);

  // Refresh queue
  const refreshQueue = useCallback(async () => {
    await loadQueue(1, true);
  }, [loadQueue]);

  // Load more queue entries
  const loadMoreQueue = useCallback(async () => {
    if (!loading && !refreshing && hasMore) {
      await loadQueue(page + 1, false);
    }
  }, [loadQueue, loading, refreshing, hasMore, page]);

  // Update filters
  const updateFilters = useCallback((newFilters: Partial<DoctorQueueFilters>) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
  }, []);

  // Load queue when filters change
  useEffect(() => {
    loadQueue(1, true);
  }, [filters]);

  // Auto-refresh setup
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      refreshQueue();
    }, refreshInterval);

    return () => clearInterval(interval);
  }, [autoRefresh, refreshInterval, refreshQueue]);

  // Socket event listeners for real-time updates
  useEffect(() => {
    if (!socket) return;

    const handleQueueStatusUpdate = (data: any) => {
      console.log('🔔 useDoctorQueue: Queue status update received:', data);
      // Refresh the queue when status updates are received
      refreshQueue();
    };

    const handlePatientJoined = (data: any) => {
      console.log('🔔 useDoctorQueue: Patient joined queue received:', data);
      // Refresh the queue when new patients join
      refreshQueue();
    };

    // Listen for queue status updates
    socket.on('queue:status_update', handleQueueStatusUpdate);
    socket.on('queue:patient_joined', handlePatientJoined);

    return () => {
      socket.off('queue:status_update', handleQueueStatusUpdate);
      socket.off('queue:patient_joined', handlePatientJoined);
    };
  }, [socket, refreshQueue]);

  // Memoized filtered queue
  const filteredQueue = useMemo(() => {
    let filtered = [...queue];

    // Apply client-side filters if needed
    if (filters.patientName) {
      const searchTerm = filters.patientName.toLowerCase();
      filtered = filtered.filter(entry =>
        `${entry.patient.firstName} ${entry.patient.lastName}`
          .toLowerCase()
          .includes(searchTerm)
      );
    }

    if (filters.searchQuery) {
      const searchTerm = filters.searchQuery.toLowerCase();
      filtered = filtered.filter(entry =>
        entry.patient.firstName.toLowerCase().includes(searchTerm) ||
        entry.patient.lastName.toLowerCase().includes(searchTerm) ||
        entry.reasonForVisit?.toLowerCase().includes(searchTerm)
      );
    }

    return filtered;
  }, [queue, filters]);

  return {
    queue: filteredQueue,
    stats,
    loading,
    error,
    filters,
    setFilters: updateFilters,
    refreshQueue,
    loadMoreQueue,
    hasMore,
  };
};

// Patient queue hook
export const usePatientQueue = (
  initialFilters: PatientQueueFilters = {},
  options: { autoRefresh?: boolean; refreshInterval?: number; initialLoad?: boolean } = {}
): UseQueueReturn<PatientQueueEntry> => {
  const { autoRefresh = false, refreshInterval = 30000, initialLoad = true } = options;
  
  const [queue, setQueue] = useState<PatientQueueEntry[]>([]);
  const [stats, setStats] = useState<PatientQueueStats>({
    total: 0,
    waiting: 0,
    inConsultation: 0,
    finished: 0,
    walkInCount: 0,
    scheduledCount: 0,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<QueueError | null>(null);
  const [filters, setFilters] = useState<PatientQueueFilters>(initialFilters);
  const [hasMore, setHasMore] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);

  // Load queue
  const loadQueue = useCallback(async (page = 1, reset = false) => {
    try {
      setLoading(true);
      setError(null);

      // For patients, we primarily get their own queue status
      const queueStatus = await queueService.getPatientQueueStatus();
      console.log('usePatientQueue: Received queue status:', queueStatus);
      
      if (queueStatus && queueStatus.joined) {
        // Map API response to expected format
        const mappedQueueStatus = {
          id: queueStatus.id || 'temp-id',
          queueNumber: queueStatus.queueNumber || queueStatus.queue_number,
          status: queueStatus.status,
          type: queueStatus.queueType || queueStatus.type || QueueType.WALK_IN,
          reasonForVisit: queueStatus.reasonForVisit || queueStatus.reason_for_visit,
          checkInTime: queueStatus.checkInTime || queueStatus.check_in_time,
          consultationStartTime: queueStatus.consultationStartTime || queueStatus.consultation_start_time,
          consultationEndTime: queueStatus.consultationEndTime || queueStatus.consultation_end_time,
          createdAt: queueStatus.checkInTime || queueStatus.check_in_time || new Date().toISOString(),
          updatedAt: queueStatus.updatedAt || queueStatus.updated_at || new Date().toISOString(),
          doctor: {
            id: queueStatus.doctorId || queueStatus.doctor_id || 'temp-doctor-id',
            firstName: queueStatus.doctorName?.split(' ')[0] || 'Unknown',
            lastName: queueStatus.doctorName?.split(' ').slice(1).join(' ') || 'Doctor',
            specialization: queueStatus.department || queueStatus.specialization,
          },
          peopleAhead: queueStatus.peopleAhead || 0,
          etaMinutes: queueStatus.etaMinutes || 0,
          isNext: queueStatus.peopleAhead === 0,
          nowServing: queueStatus.nowServing ? parseInt(queueStatus.nowServing.replace('MS-', '')) : null,
          nextPatient: queueStatus.peopleAhead === 0 ? {
            queueNumber: parseInt(queueStatus.queueNumber?.replace('MS-', '') || '0'),
            isYou: true
          } : null,
          upcoming: [], // This would need to be populated from a separate API call
          // Add the joined property that the UI expects
          joined: true,
        };

        setQueue([mappedQueueStatus]);
        setStats({
          total: 1,
          waiting: queueStatus.status === QueueStatus.WAITING ? 1 : 0,
          inConsultation: queueStatus.status === QueueStatus.SERVING ? 1 : 0,
          finished: queueStatus.status === QueueStatus.DONE ? 1 : 0,
          walkInCount: (queueStatus.queueType || queueStatus.type) === QueueType.WALK_IN ? 1 : 0,
          scheduledCount: (queueStatus.queueType || queueStatus.type) === QueueType.SCHEDULED ? 1 : 0,
          myPosition: queueStatus.peopleAhead ? queueStatus.peopleAhead + 1 : 1,
          estimatedWaitTime: queueStatus.etaMinutes,
          isNext: queueStatus.peopleAhead === 0,
        });
        console.log('usePatientQueue: Patient is in queue, status:', queueStatus.status);
        console.log('usePatientQueue: Mapped queue status:', mappedQueueStatus);
      } else {
        // Set an empty status object with joined: false
        const emptyStatus = {
          joined: false,
          message: 'Patient not in any queue'
        };
        setQueue([emptyStatus as any]);
        setStats({
          total: 0,
          waiting: 0,
          inConsultation: 0,
          finished: 0,
          walkInCount: 0,
          scheduledCount: 0,
        });
        console.log('usePatientQueue: Patient is not in queue');
      }

      setHasMore(false);
      setCurrentPage(page);
    } catch (err) {
      setError(err as QueueError);
    } finally {
      setLoading(false);
    }
  }, []);

  // Refresh queue
  const refreshQueue = useCallback(async () => {
    await loadQueue(1, true);
  }, [loadQueue]);

  // Load more queue entries (not applicable for patients)
  const loadMoreQueue = useCallback(async () => {
    // Patients don't have pagination for their queue status
  }, []);

  // Update filters
  const updateFilters = useCallback((newFilters: Partial<PatientQueueFilters>) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
    setCurrentPage(1);
    setHasMore(true);
  }, []);

  // Load queue when filters change
  useEffect(() => {
    if (initialLoad) {
      loadQueue(1, true);
    }
  }, [filters, loadQueue, initialLoad]);

  // Auto-refresh setup
  useEffect(() => {
    if (!autoRefresh || refreshInterval <= 0) return;

    const interval = setInterval(() => {
      refreshQueue();
    }, refreshInterval);

    return () => clearInterval(interval);
  }, [autoRefresh, refreshInterval, refreshQueue]);

  // Get the current patient's queue status
  const status = queue.length > 0 ? queue[0] : null;

  return {
    queue,
    stats,
    status,
    loading,
    error,
    filters,
    setFilters: updateFilters,
    refreshQueue,
    loadMoreQueue,
    hasMore,
  };
};

// Staff queue hook
export const useStaffQueue = (
  initialFilters: StaffQueueFilters = {},
  options: { autoRefresh?: boolean; refreshInterval?: number } = {}
): UseQueueReturn<StaffQueueEntry> => {
  const { autoRefresh = false, refreshInterval = 30000 } = options;
  const { socket } = useSocket();
  
  const [queue, setQueue] = useState<StaffQueueEntry[]>([]);
  const [stats, setStats] = useState<StaffQueueStats>({
    total: 0,
    waiting: 0,
    inConsultation: 0,
    finished: 0,
    walkInCount: 0,
    scheduledCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<QueueError | null>(null);
  const [filters, setFilters] = useState<StaffQueueFilters>(initialFilters);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  // Load queue
  const loadQueue = useCallback(async (pageNum = 1, reset = false) => {
    try {
      if (reset) {
        setLoading(true);
        setPage(1);
      }

      setError(null);

      console.log('🔍 useStaffQueue: Loading queue, page:', pageNum, 'reset:', reset);
      console.log('🔍 useStaffQueue: Current filters:', filters);

      const response = await queueService.getStaffQueue(filters, pageNum, 20);
      
      console.log('🔍 useStaffQueue: Response received:', response);
      console.log('🔍 useStaffQueue: Queue length:', response.queue?.length);
      console.log('🔍 useStaffQueue: Stats:', response.stats);
      
      if (reset) {
        setQueue(response.queue);
        setStats(response.stats);
        console.log('🔍 useStaffQueue: Reset queue, new length:', response.queue?.length);
      } else {
        setQueue(prev => {
          const newQueue = [...prev, ...response.queue];
          console.log('🔍 useStaffQueue: Append to queue, new length:', newQueue.length);
          return newQueue;
        });
      }

      setHasMore(response.pagination ? pageNum < response.pagination.totalPages : false);
      setPage(pageNum);
    } catch (err) {
      const error = err as QueueError;
      setError(error);
      console.error('Error loading staff queue:', error);
      
      if (reset) {
        Alert.alert('Error', `Failed to load queue: ${error.message}`);
      }
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // Refresh queue
  const refreshQueue = useCallback(async () => {
    await loadQueue(1, true);
  }, [loadQueue]);

  // Load more queue entries
  const loadMoreQueue = useCallback(async () => {
    if (!loading && hasMore) {
      await loadQueue(page + 1, false);
    }
  }, [loadQueue, loading, hasMore, page]);

  // Update filters
  const updateFilters = useCallback((newFilters: Partial<StaffQueueFilters>) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
  }, []);

  // Load queue when filters change
  useEffect(() => {
    loadQueue(1, true);
  }, [filters]);

  // Auto-refresh setup
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      refreshQueue();
    }, refreshInterval);

    return () => clearInterval(interval);
  }, [autoRefresh, refreshInterval, refreshQueue]);

  // Socket event listeners for real-time updates
  useEffect(() => {
    if (!socket) return;

    const handleQueueStatusUpdate = (data: any) => {
      console.log('🔔 useStaffQueue: Queue status update received:', data);
      // Refresh the queue when status updates are received
      refreshQueue();
    };

    const handlePatientJoined = (data: any) => {
      console.log('🔔 useStaffQueue: Patient joined queue received:', data);
      // Refresh the queue when new patients join
      refreshQueue();
    };

    // Listen for queue status updates
    socket.on('queue:status_update', handleQueueStatusUpdate);
    socket.on('queue:patient_joined', handlePatientJoined);

    return () => {
      socket.off('queue:status_update', handleQueueStatusUpdate);
      socket.off('queue:patient_joined', handlePatientJoined);
    };
  }, [socket, refreshQueue]);

  return {
    queue,
    stats,
    loading,
    error,
    filters,
    setFilters: updateFilters,
    refreshQueue,
    loadMoreQueue,
    hasMore,
  };
};

// Specialized hooks for specific data
export const useQueueActions = (userRole: UserRole) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<QueueError | null>(null);

  const callNextPatient = useCallback(async () => {
    if (userRole !== UserRole.DOCTOR) return;
    
    try {
      setLoading(true);
      setError(null);
      await queueService.callNextPatient();
    } catch (err) {
      const error = err as QueueError;
      setError(error);
      Alert.alert('Error', `Failed to call next patient: ${error.message}`);
    } finally {
      setLoading(false);
    }
  }, [userRole]);

  const markAsFinished = useCallback(async (queueEntryId: string) => {
    if (userRole !== UserRole.DOCTOR) return;
    
    try {
      setLoading(true);
      setError(null);
      await queueService.markPatientAsFinished(queueEntryId);
    } catch (err) {
      const error = err as QueueError;
      setError(error);
      Alert.alert('Error', `Failed to mark as finished: ${error.message}`);
    } finally {
      setLoading(false);
    }
  }, [userRole]);

  const joinQueue = useCallback(async (doctorId: string, reasonForVisit?: string) => {
    if (userRole !== UserRole.PATIENT) return;
    
    try {
      setLoading(true);
      setError(null);
      const result = await queueService.joinWalkInQueue(doctorId, reasonForVisit);
      return result;
    } catch (err) {
      const error = err as QueueError;
      setError(error);
      Alert.alert('Error', `Failed to join queue: ${error.message}`);
      throw error; // Re-throw the error so the caller can handle it
    } finally {
      setLoading(false);
    }
  }, [userRole]);

  const leaveQueue = useCallback(async () => {
    if (userRole !== UserRole.PATIENT) return;
    
    try {
      setLoading(true);
      setError(null);
      const result = await queueService.leaveQueue();
      return result;
    } catch (err) {
      const error = err as QueueError;
      setError(error);
      // Don't show alert here - let the caller handle the error
      console.error('Leave queue error:', error);
      throw error; // Re-throw the error so the caller can handle it
    } finally {
      setLoading(false);
    }
  }, [userRole]);

  const confirmReady = useCallback(async (queueEntryId: string) => {
    if (userRole !== UserRole.PATIENT) return;
    
    try {
      setLoading(true);
      setError(null);
      const result = await queueService.confirmReady(queueEntryId);
      return result;
    } catch (err) {
      const error = err as QueueError;
      setError(error);
      Alert.alert('Error', `Failed to confirm ready: ${error.message}`);
      throw error; // Re-throw the error so the caller can handle it
    } finally {
      setLoading(false);
    }
  }, [userRole]);

  return {
    callNextPatient,
    markAsFinished,
    joinQueue,
    leaveQueue,
    confirmReady,
    loading,
    error,
  };
};


