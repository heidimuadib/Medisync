import { useState, useEffect, useCallback, useMemo, useRef, useContext, createContext } from 'react';
import { Alert } from 'react-native';
import { useSocket } from '../../../context/SocketContext';
import {
  DoctorQueueEntry,
  PatientQueueEntry,
  StaffQueueEntry,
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
import { secureStorage } from '../../../utils/secureStorage';
import { QueueContext } from '../context/QueueContext';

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
  const context = useContext(QueueContext) as any;
  const isGlobalFetch = Object.keys(initialFilters).length === 0;
  const useGlobalContext = isGlobalFetch && context;

  const [queue, setQueue] = useState<DoctorQueueEntry[]>(useGlobalContext ? context.doctorData?.queue : []);
  const [stats, setStats] = useState<DoctorQueueStats>(useGlobalContext ? context.doctorData?.stats : {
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
  const [loading, setLoading] = useState(useGlobalContext ? false : true);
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

  // Sync with context if using global
  useEffect(() => {
    if (useGlobalContext && context) {
      setQueue(context.doctorData?.queue);
      setStats(context.doctorData?.stats);
      setRefreshing(context.refreshing);
      setError(context.error);
    }
  }, [useGlobalContext, context?.doctorData, context?.refreshing, context?.error]);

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
    loadQueue(1, false);
  }, [filters]);

  // Auto-refresh setup
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      refreshQueue(true);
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
    socket.on('queue:patient_arrived', handleQueueStatusUpdate);
    socket.on('queue:updated', handleQueueStatusUpdate);
    socket.on('queue:global_update', handleQueueStatusUpdate);
    socket.on('queue:update', handleQueueStatusUpdate);
    socket.on('queue:patient_no_show', handleQueueStatusUpdate);
    socket.on('queue:patient_left', handleQueueStatusUpdate);
    socket.on('queue:completed', handleQueueStatusUpdate);
    socket.on('queue:skipped', handleQueueStatusUpdate);
    // Refresh when a user is activated/deactivated by superadmin
    socket.on('user:status_changed', handleQueueStatusUpdate);

    return () => {
      socket.off('queue:status_update', handleQueueStatusUpdate);
      socket.off('queue:patient_joined', handlePatientJoined);
      socket.off('queue:patient_arrived', handleQueueStatusUpdate);
      socket.off('queue:updated', handleQueueStatusUpdate);
      socket.off('queue:global_update', handleQueueStatusUpdate);
      socket.off('queue:update', handleQueueStatusUpdate);
      socket.off('queue:patient_no_show', handleQueueStatusUpdate);
      socket.off('queue:patient_left', handleQueueStatusUpdate);
      socket.off('queue:completed', handleQueueStatusUpdate);
      socket.off('queue:skipped', handleQueueStatusUpdate);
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

  return {
    queue: filteredQueue,
    stats,
    loading,
    refreshing,
    error,
    filters,
    setFilters: updateFilters,
    refreshQueue,
    loadMoreQueue,
    hasMore,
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
  const context = useContext(QueueContext) as any;

  // If we are looking for the "logged in patient" queue and have no special filters,
  // we can use the pre-loaded data from QueueContext for instant display.
  const isGlobalFetch = !patientEmail && !patientId && !firstName && !lastName;
  const useGlobalContext = isGlobalFetch && context;

  const [queue, setQueue] = useState<PatientQueueEntry[]>(useGlobalContext ? context.patientData?.queue : []);
  const [stats, setStats] = useState<PatientQueueStats>(useGlobalContext ? context.patientData?.stats : {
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
  const [loading, setLoading] = useState(useGlobalContext ? false : false);
  const [refreshing, setRefreshing] = useState(useGlobalContext ? context.refreshing : false);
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
      } else {
        setRefreshing(true);
      }

      // SINGLE OPTIMIZED DASHBOARD FETCH
      // Returns joined status, people ahead, now serving, and the full queue list in one response
      const queueStatus = await queueService.getPatientQueueList(patientEmail, patientId, firstName, lastName);

      // Check if this is still the latest request BEFORE updating state
      if (thisRequestId < lastActionIdRef.current) {
        setActionPending(false);
        return; 
      }

      if (queueStatus && queueStatus.joined) {
        const mappedQueueStatus = {
          ...queueStatus,
          id: queueStatus.id,
          queueNumber: queueStatus.queueNumber,
          status: queueStatus.status,
          type: queueStatus.queueType || QueueType.WALK_IN,
          reasonForVisit: queueStatus.reasonForVisit,
          checkInTime: queueStatus.checkInTime,
          consultationStartTime: queueStatus.nowServingConsultationStartTime,
          createdAt: queueStatus.checkInTime || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          doctor: {
            id: queueStatus.doctorId || 'unknown',
            userId: queueStatus.doctorUserId || 'unknown',
            firstName: queueStatus.doctorName?.split(' ')[0] || 'Unknown',
            lastName: queueStatus.doctorName?.split(' ').slice(1).join(' ') || 'Doctor',
            specialization: queueStatus.department,
          },
          peopleAhead: queueStatus.peopleAhead || 0,
          etaMinutes: queueStatus.etaMinutes || (queueStatus.peopleAhead * 10), // Base estimate if missing
          isNext: queueStatus.peopleAhead === 0,
          nowServing: queueStatus.nowServing ? parseInt(queueStatus.nowServing.replace('MS-', '')) : null,
          nowServingConsultationStartTime: queueStatus.nowServingConsultationStartTime,
          patientId: queueStatus.patientId || null,
          patient: queueStatus.patient || null,
          // Extract from list
          nextPatient: (() => {
            if (!queueStatus.queue || queueStatus.queue.length === 0) return null;
            const next = queueStatus.queue.find((p: any) => p.status !== "SERVING");
            return next ? { queueNumber: next.queueNumber, isYou: (next as any).patientUserId === queueStatus.patientUserId } : null;
          })(),
          upcoming: (queueStatus.queue || []).filter((p: any) => 
            p.status !== "SERVING" && 
            p.queueNumber !== queueStatus.queueNumber // Don't include self in upcoming list
          ).map((p: any) => ({ queueNumber: p.queueNumber })),
          joined: true,
          queueList: queueStatus.queue || [],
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
      setRefreshing(false);
      setActionPending(false);
    } finally {
      setLoading(false);
      setRefreshing(false);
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

  // Sync with context if using global
  useEffect(() => {
    if (useGlobalContext && context) {
      setQueue(context.patientData?.queue);
      setStats(context.patientData?.stats);
      setRefreshing(context.refreshing);
      setError(context.error);
    }
  }, [useGlobalContext, context?.patientData, context?.refreshing, context?.error]);

  // Socket/interval: always ignore old/stale changes
  useEffect(() => { 
    if (initialLoad) {
      // PROACTIVELY SKIP FETCH if we have NO identifiers and NO data yet.
      // This usually happens when staff is in 'forms' mode for a new patient.
      // Fetching without identifiers leads to falling back to the STAFF'S OWN ID in the backend.
      const hasIdentifiers = !!(patientEmail || patientId || firstName || lastName);
      if (!hasIdentifiers && !useGlobalContext) {
        console.log('[usePatientQueue] Skipping initial load - no identifiers provided for patient');
        return;
      }

      // If we already have data from context, we can skip the initial visible loader refresh
      const shouldSilentRefresh = useGlobalContext && context.patientData?.queue?.length > 0;
      refreshQueue(shouldSilentRefresh); 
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
    // Refresh when user status changes (e.g. guest record merged after signup)
    socket.on('user:status_changed', handleQueueUpdate);
    socket.on('user:merged', handleQueueUpdate);

    return () => {
      socket.off('queue:status_update', handleQueueUpdate);
      socket.off('queue:updated', handleQueueUpdate);
      socket.off('queue:patient_updated', handleQueueUpdate);
      socket.off('user:status_changed', handleQueueUpdate);
      socket.off('user:merged', handleQueueUpdate);
    };
  }, [socket, refreshQueue]);

  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => { refreshQueue(true); }, refreshInterval);
    return () => clearInterval(interval);
  }, [autoRefresh, refreshInterval, refreshQueue]);

  // Return
  return {
    status: queue[0] || {},
    queue,
    stats,
    loading,
    refreshing,
    error,
    refreshQueue,
    setFilters,
    filters,
  };
};

// Staff queue hook
export const useStaffQueue = (
  initialFilters: StaffQueueFilters = {},
  options: { autoRefresh?: boolean; refreshInterval?: number } = {}
): UseQueueReturn<StaffQueueEntry> => {
  const { autoRefresh = false, refreshInterval = 30000 } = options;
  const { socket } = useSocket();
  const context = useContext(QueueContext) as any;
  const isGlobalFetch = Object.keys(initialFilters).length === 0;
  const useGlobalContext = isGlobalFetch && context;

  const [queue, setQueue] = useState<StaffQueueEntry[]>(useGlobalContext ? context.staffData?.queue : []);
  const lastRequestTimeRef = useRef<number>(0);
  const [stats, setStats] = useState<StaffQueueStats>(useGlobalContext ? context.staffData?.stats : {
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
  const [loading, setLoading] = useState(useGlobalContext ? false : true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<QueueError | null>(null);
  const [filters, setFilters] = useState<StaffQueueFilters>(initialFilters);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  // Load queue
  const loadQueue = useCallback(async (pageNum = 1, reset = false, silent = false) => {
    const requestTime = Date.now();
    lastRequestTimeRef.current = requestTime;

    try {
      const isReset = reset || pageNum === 1;
      if (isReset) {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        setPage(1);
      } else if (pageNum > 1) {
        setRefreshing(true);
      }

      setError(null);

      const response = await queueService.getStaffQueue(filters, pageNum, 20);

      // Only apply updates from the most recent request
      if (requestTime < lastRequestTimeRef.current) return;

      if (isReset) {
        setQueue(response.queue);
        setStats(response.stats);
      } else {
        setQueue(prev => {
          const existingIds = new Set(prev.map(item => item.id));
          const netNew = response.queue.filter(item => !existingIds.has(item.id));
          return [...prev, ...netNew];
        });
      }

      setHasMore(response.pagination ? pageNum < response.pagination.totalPages : false);
      setPage(pageNum);
    } catch (err) {
      if (requestTime < lastRequestTimeRef.current) return;
      const error = err as QueueError;
      setError(error);
    } finally {
      if (requestTime === lastRequestTimeRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [filters]);

  // Refresh queue
  const refreshQueue = useCallback(async (silent = false) => {
    await loadQueue(1, true, silent);
  }, [loadQueue]);

  // Sync with context if using global
  useEffect(() => {
    if (useGlobalContext && context) {
      setQueue(context.staffData?.queue);
      setStats(context.staffData?.stats);
      setRefreshing(context.refreshing);
      setError(context.error);
    }
  }, [useGlobalContext, context?.staffData, context?.refreshing, context?.error]);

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
    loadQueue(1, false);
  }, [filters]);

  // Auto-refresh setup
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      refreshQueue(true);
    }, refreshInterval);

    return () => clearInterval(interval);
  }, [autoRefresh, refreshInterval, refreshQueue]);

  // Socket event listeners for real-time updates
  useEffect(() => {
    if (!socket) return;

    const handleQueueStatusUpdate = (data: any) => {
      refreshQueue(true);
    };

    const handlePatientJoined = (data: any) => {
      refreshQueue(true);
    };

    // Listen for queue status updates
    socket.on('queue:status_update', handleQueueStatusUpdate);
    socket.on('queue:patient_joined', handlePatientJoined);
    socket.on('queue:patient:joined', handlePatientJoined); // Legacy
    socket.on('queue:update', handlePatientJoined); // General update
    socket.on('queue:updated', handlePatientJoined);
    socket.on('queue:status:changed', handleQueueStatusUpdate);
    socket.on('queue:patient_left', handleQueueStatusUpdate);
    socket.on('queue:patient:left', handleQueueStatusUpdate);
    socket.on('queue:patient_removed', handleQueueStatusUpdate);
    socket.on('queue:patient_arrived', handleQueueStatusUpdate);
    socket.on('queue:completed', handleQueueStatusUpdate);
    socket.on('queue:skipped', handleQueueStatusUpdate);
    socket.on('queue:patient_added', handlePatientJoined);
    socket.on('queue:global_update', handleQueueStatusUpdate);
    // Refresh when a user is activated/deactivated by superadmin or merged after signup
    socket.on('user:status_changed', handleQueueStatusUpdate);
    socket.on('user:merged', handleQueueStatusUpdate);

    return () => {
      socket.off('queue:status_update', handleQueueStatusUpdate);
      socket.off('queue:patient_joined', handlePatientJoined);
      socket.off('queue:patient:joined', handlePatientJoined);
      socket.off('queue:update', handlePatientJoined);
      socket.off('queue:updated', handlePatientJoined);
      socket.off('queue:status:changed', handleQueueStatusUpdate);
      socket.off('queue:patient_left', handleQueueStatusUpdate);
      socket.off('queue:patient:left', handleQueueStatusUpdate);
      socket.off('queue:patient_removed', handleQueueStatusUpdate);
      socket.off('queue:patient_arrived', handleQueueStatusUpdate);
      socket.off('queue:completed', handleQueueStatusUpdate);
      socket.off('queue:skipped', handleQueueStatusUpdate);
      socket.off('queue:patient_added', handlePatientJoined);
      socket.off('queue:global_update', handleQueueStatusUpdate);
      socket.off('user:status_changed', handleQueueStatusUpdate);
      socket.off('user:merged', handleQueueStatusUpdate);
    };
  }, [socket, refreshQueue]);

  return {
    queue,
    stats,
    loading,
    refreshing,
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


