import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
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
    arrived: 0,
    calling: 0,
    serving: 0,
    done: 0,
    cancelled: 0,
    skipped: 0,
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
  const loadQueue = useCallback(async (pageNum = 1, reset = false, silent = false) => {
    try {
      if (reset) {
        if (!silent) setLoading(true);
        else setRefreshing(true);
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
      // Error is handled below with setError
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filters]);

  // Refresh queue
  const refreshQueue = useCallback(async (silent = false) => {
    await loadQueue(1, true, silent);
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
      // If it's a join only (status=WAITING), we can choose to ignore or silent refresh
      // User says: "when patient joined queue dapat dili pa mo refresh ang sa doctor unless i status ni staff as arrived"
      const isArrived = data?.status === 'ARRIVED';
      const isJoin = data?.status === 'WAITING';
      
      if (isJoin) return; // Completely ignore Joins as requested
      
      refreshQueue(true); // Silent refresh
    };

    const handlePatientJoined = () => {
      // Ignore initial joins
    };

    // Listen for queue status updates
    socket.on('queue:status_update', handleQueueStatusUpdate);
    socket.on('queue:patient_joined', handlePatientJoined);
    // Refresh when a user is activated/deactivated by superadmin
    socket.on('user:status_changed', handleQueueStatusUpdate);

    return () => {
      socket.off('queue:status_update', handleQueueStatusUpdate);
      socket.off('queue:patient_joined', handlePatientJoined);
      socket.off('user:status_changed', handleQueueStatusUpdate);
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

  // Update local queue entry status optimistically
  const updateLocalEntryStatus = useCallback((entryId: string, newStatus: QueueStatus) => {
    setQueue(prev => prev.map(entry => 
      entry.id === entryId ? { ...entry, status: newStatus } : entry
    ));
  }, []);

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
    updateLocalEntryStatus,
  };
};

// Add a session monotonic ID to prevent race: resets each load
let globalPatientQueueRequestToken = 0;

// Patient queue hook
export const usePatientQueue = (
  initialFilters: PatientQueueFilters = {},
  options: { autoRefresh?: boolean; refreshInterval?: number; initialLoad?: boolean; pendingAction?: 'join' | 'leave' | null, patientEmail?: string, patientId?: string, firstName?: string, lastName?: string } = {}
): UseQueueReturn<PatientQueueEntry> => {
  const { autoRefresh = false, refreshInterval = 30000, initialLoad = true, pendingAction, patientEmail, patientId, firstName, lastName } = options;
  const { socket, isConnected } = useSocket();

  const [queue, setQueue] = useState<PatientQueueEntry[]>([]);
  const [stats, setStats] = useState<PatientQueueStats>({
    total: 0,
    waiting: 0,
    arrived: 0,
    calling: 0,
    serving: 0,
    done: 0,
    cancelled: 0,
    skipped: 0,
    walkInCount: 0,
    scheduledCount: 0,
    myPosition: 0,
    isNext: false,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<QueueError | null>(null);
  const [filters, setFilters] = useState<PatientQueueFilters>(initialFilters);
  const [actionPending, setActionPending] = useState(false);

  // Store the last join/leave/poll request ID using ref to avoid closure staleness
  const lastActionIdRef = useRef(0);

  // Unified loadQueue with race protection
  // Load queue
  const loadQueue = useCallback(async (page = 1, reset = false) => {
    const thisRequestId = ++globalPatientQueueRequestToken;
    lastActionIdRef.current = thisRequestId; // CRITICAL: Update the ref to track the latest request
    
    setActionPending(true);
    setError(null);
    
    try {
      if (reset) {
        setLoading(true);
      }

      // Fetch status and list in parallel for speed and consistency
      const [queueStatus, queueListData] = await Promise.all([
        queueService.getPatientQueueStatus(patientEmail, patientId, firstName, lastName),
        patientEmail ? queueService.getPatientQueueList(patientEmail).catch(() => ({ queue: [] })) : Promise.resolve({ queue: [] })
      ]);

      // Check if this is still the latest request BEFORE updating state
      if (thisRequestId < lastActionIdRef.current) {
        setActionPending(false);
        return; 
      }

      if (queueStatus && queueStatus.joined) {
        const resolvedId = queueStatus.id || queueStatus.queueEntryId || queueStatus.queue_id;
        
        // Construct patient object from any available source
        const patientData = queueStatus.patient || {
          firstName: queueStatus.patientFirstName || queueStatus.patient_first_name,
          lastName: queueStatus.patientLastName || queueStatus.patient_last_name,
          email: patientEmail
        };

        const mappedQueueStatus = {
          ...queueStatus,
          id: resolvedId,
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
            userId: queueStatus.doctorUserId || queueStatus.doctorId || queueStatus.doctor_id || 'temp-doctor-id',
            firstName: queueStatus.doctorName?.split(' ')[0] || 'Unknown',
            lastName: queueStatus.doctorName?.split(' ').slice(1).join(' ') || 'Doctor',
            specialization: queueStatus.department || queueStatus.specialization,
          },
          peopleAhead: queueStatus.peopleAhead || 0,
          etaMinutes: queueStatus.etaMinutes || 0,
          isNext: queueStatus.peopleAhead === 0,
          nowServing: queueStatus.nowServing ? parseInt(queueStatus.nowServing.replace('MS-', '')) : null,
          nowServingConsultationStartTime: (() => {
            if (!queueListData.queue || queueListData.queue.length === 0) return null;
            const serving = queueListData.queue.find((p: any) => p.status === "SERVING");
            return serving ? (serving.consultationStartTime || serving.consultation_start_time) : null;
          })(),
          patientId: queueStatus.patientId || null,
          patient: queueStatus.patient || null,
          // Next/upcoming from full list
          nextPatient: (() => {
            if (!queueListData.queue || queueListData.queue.length === 0) return null;
            const next = queueListData.queue.find((p: any) => p.status !== "SERVING");
            return next ? { queueNumber: next.queueNumber, isYou: next.patientUserId === queueStatus.patientUserId } : null;
          })(),
          upcoming: (() => {
            if (!queueListData.queue || queueListData.queue.length === 0) return [];
            const next = queueListData.queue.find((p: any) => p.status !== "SERVING");
            return queueListData.queue.filter((p: any) => p.status !== "SERVING" && p.id !== next?.id).map((p: any) => ({ queueNumber: p.queueNumber }));
          })(),
          joined: true,
          queueList: queueListData.queue || [],
        };
        setQueue([mappedQueueStatus]);
        setStats({
          total: 1,
          waiting: queueStatus.status === QueueStatus.WAITING ? 1 : 0,
          arrived: queueStatus.status === QueueStatus.ARRIVED ? 1 : 0,
          calling: queueStatus.status === QueueStatus.CALLING ? 1 : 0,
          serving: queueStatus.status === QueueStatus.SERVING ? 1 : 0,
          done: queueStatus.status === QueueStatus.DONE ? 1 : 0,
          cancelled: queueStatus.status === QueueStatus.CANCELLED ? 1 : 0,
          skipped: queueStatus.status === QueueStatus.SKIPPED ? 1 : 0,
          walkInCount: (queueStatus.queueType || queueStatus.type) === QueueType.WALK_IN ? 1 : 0,
          scheduledCount: (queueStatus.queueType || queueStatus.type) === QueueType.SCHEDULED ? 1 : 0,
          myPosition: queueStatus.peopleAhead ? queueStatus.peopleAhead + 1 : 1,
          estimatedWaitTime: queueStatus.etaMinutes,
          isNext: queueStatus.peopleAhead === 0,
        });
        setLoading(false);
        setActionPending(false);
        return mappedQueueStatus;
      } else {
        // Only allow status=left if newest AND no pending action
        // Note: We already checked thisRequestId < lastActionIdRef.current above, so we are the newest.
        if (!pendingAction) {
          const emptyStatus = { joined: false, message: 'Patient not in any queue' };
          setQueue([emptyStatus as any]);
          setStats({
            total: 0,
            waiting: 0,
            arrived: 0,
            calling: 0,
            serving: 0,
            done: 0,
            cancelled: 0,
            skipped: 0,
            walkInCount: 0,
            scheduledCount: 0,
            myPosition: 0,
            isNext: false,
          });
        } else if (pendingAction) {
          // Skip as per ignore logic
        }
        setLoading(false);
        setActionPending(false);
        return { joined: false };
      }
    } catch (e: any) {
      setError(e);
      setLoading(false);
      setActionPending(false);
    }
  }, [filters, actionPending, pendingAction, patientEmail]);

  // Always call latest loadQueue after join/leave
  const refreshQueue = useCallback(async (silent = false) => {
    try {
      return await loadQueue(1, !silent);
    } catch (error) {
      console.error('[usePatientQueue] refreshQueue error:', error);
      // Don't re-throw - let the caller handle it gracefully
    }
  }, [loadQueue]);

  // Socket/interval: always ignore old/stale changes
  useEffect(() => { 
    if (initialLoad) {
      refreshQueue(true); 
    }
  }, [filters, patientEmail, patientId, firstName, lastName, initialLoad]);

  // Socket listeners for real-time updates
  useEffect(() => {
    if (!socket) return;

    const handleQueueUpdate = (data: any) => {
      // Proactively clear status if the update is for THIS patient and status is DONE/CANCELLED
      if (data && (data.status === 'DONE' || data.status === 'CANCELLED' || data.status === 'SKIPPED')) {
        // We can't easily check patientId here without closure, but we can check if it's for our current queueId
        if (queue[0]?.id && String(data.queueId) === String(queue[0].id)) {
          setQueue([{ joined: false, status: data.status, message: `Consultation ${data.status.toLowerCase()}` } as any]);
          return;
        }
      }
      refreshQueue(true);
    };

    // Listen for events that should trigger a patient side refresh
    socket.on('queue:status_update', handleQueueUpdate);
    socket.on('queue:updated', handleQueueUpdate);
    socket.on('queue:patient_updated', handleQueueUpdate);

    return () => {
      socket.off('queue:status_update', handleQueueUpdate);
      socket.off('queue:updated', handleQueueUpdate);
      socket.off('queue:patient_updated', handleQueueUpdate);
    };
  }, [socket, refreshQueue]);

  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => { refreshQueue(true); }, refreshInterval);
    return () => clearInterval(interval);
  }, [autoRefresh, refreshInterval, refreshQueue]);

  // Update local queue entry status optimistically
  const updateLocalEntryStatus = useCallback((entryId: string, newStatus: QueueStatus) => {
    setQueue(prev => prev.map(entry => 
      entry.id === entryId ? { ...entry, status: newStatus } : entry
    ));
  }, []);

  // Return
  return {
    status: queue[0] || {},
    queue,
    stats,
    loading,
    error,
    refreshQueue,
    setFilters,
    filters,
    updateLocalEntryStatus,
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
    arrived: 0,
    calling: 0,
    serving: 0,
    done: 0,
    cancelled: 0,
    skipped: 0,
    walkInCount: 0,
    scheduledCount: 0,
    pendingApprovals: 0,
    completedToday: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<QueueError | null>(null);
  const [filters, setFilters] = useState<StaffQueueFilters>(initialFilters);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  // Load queue
  const loadQueue = useCallback(async (pageNum = 1, reset = false, silent = false) => {
    try {
      if (reset) {
        if (!silent) setLoading(true);
        setPage(1);
      }

      setError(null);

      const response = await queueService.getStaffQueue(filters, pageNum, 20);

      if (reset) {
        setQueue(response.queue);
        setStats(response.stats);
      } else {
        setQueue(prev => {
          const newQueue = [...prev, ...response.queue];
          return newQueue;
        });
      }

      setHasMore(response.pagination ? pageNum < response.pagination.totalPages : false);
      setPage(pageNum);
    } catch (err) {
      const error = err as QueueError;
      setError(error);
      // Error is handled below with setError
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // Refresh queue
  const refreshQueue = useCallback(async (silent = false) => {
    await loadQueue(1, true, silent);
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
      refreshQueue();
    };

    const handlePatientJoined = (data: any) => {
      refreshQueue();
    };

    // Listen for queue status updates
    socket.on('queue:status_update', handleQueueStatusUpdate);
    socket.on('queue:patient_joined', handlePatientJoined);
    socket.on('queue:patient:joined', handlePatientJoined); // Legacy
    socket.on('queue:update', handlePatientJoined); // General update
    // Refresh when a user is activated/deactivated by superadmin
    socket.on('user:status_changed', handleQueueStatusUpdate);

    return () => {
      socket.off('queue:status_update', handleQueueStatusUpdate);
      socket.off('queue:patient_joined', handlePatientJoined);
      socket.off('queue:patient:joined', handlePatientJoined);
      socket.off('queue:update', handlePatientJoined);
      socket.off('user:status_changed', handleQueueStatusUpdate);
    };
  }, [socket, refreshQueue]);

  // Update local queue entry status optimistically
  const updateLocalEntryStatus = useCallback((entryId: string, newStatus: QueueStatus) => {
    setQueue(prev => prev.map(entry => 
      entry.id === entryId ? { ...entry, status: newStatus } : entry
    ));
    
    // Also update stats accordingly
    setStats(prev => {
      // This is a simplified stats update - a full refresh will still happen eventually
      const newStats = { ...prev };
      // Finding the old status would be better but for now let's just increment/decrement
      // Actually, a simple refreshQueue(true) after local update is safer
      return newStats;
    });
  }, []);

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
    updateLocalEntryStatus,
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
      // await queueService.callNextPatient();
      throw new Error("Not implemented");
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
      await queueService.markPatientAsDone(queueEntryId);
    } catch (err) {
      const error = err as QueueError;
      setError(error);
      Alert.alert('Error', `Failed to mark as finished: ${error.message}`);
    } finally {
      setLoading(false);
    }
  }, [userRole]);

  const joinQueue = useCallback(async (doctorId: string, reasonForVisit?: string, patientId?: string) => {
    if (userRole !== UserRole.PATIENT) return;

    try {
      setLoading(true);
      setError(null);
      const result = await queueService.joinWalkInQueue(doctorId, reasonForVisit, patientId);
      return result;
    } catch (err) {
      const error = err as QueueError;
      setError(error);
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


