import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useSocket } from '../../../context/SocketContext';
import { queueService } from '../services/queue.service';
import { PatientQueueEntry, PatientQueueStats, QueueStatus, QueueType, QueueError } from '../types/queue.types';

interface QueueContextType {
  status: any;
  queue: PatientQueueEntry[];
  stats: PatientQueueStats;
  loading: boolean;
  refreshing: boolean;
  error: QueueError | null;
  refreshQueue: (silent?: boolean) => Promise<any>;
  lastUpdate: Date | null;
}

export const QueueContext = createContext<QueueContextType | undefined>(undefined);

export const QueueProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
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
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<QueueError | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  
  const lastRequestIdRef = useRef(0);
  const isInitialLoadDone = useRef(false);

  const loadQueueData = useCallback(async (reset = false, silent = false) => {
    if (!isAuthenticated || !user) return;

    const requestId = ++lastRequestIdRef.current;
    
    try {
      if (reset && !silent) setLoading(true);
      else if (!silent) setRefreshing(true);
      
      setError(null);

      // Fetch unified queue status
      const queueStatus = await queueService.getPatientQueueList();

      // Race condition check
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
          etaMinutes: queueStatus.etaMinutes || (queueStatus.peopleAhead * 10),
          isNext: queueStatus.peopleAhead === 0,
          patientId: queueStatus.patientId || null,
          patient: queueStatus.patient || null,
        } as any;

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
      } else {
        setQueue([]);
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
      refreshQueue(true); // Silent preload on mount/auth
    } else if (!isAuthenticated) {
      setQueue([]);
      isInitialLoadDone.current = false;
    }
  }, [isAuthenticated, user, refreshQueue]);

  // Socket listeners for background refresh
  useEffect(() => {
    if (!socket || !isAuthenticated) return;

    const handleUpdate = () => {
      refreshQueue(true); // Silent refresh in background
    };

    socket.on('queue:status_update', handleUpdate);
    socket.on('queue:updated', handleUpdate);
    socket.on('queue:patient_updated', handleUpdate);
    socket.on('queue:patient_joined', handleUpdate);

    return () => {
      socket.off('queue:status_update', handleUpdate);
      socket.off('queue:updated', handleUpdate);
      socket.off('queue:patient_updated', handleUpdate);
      socket.off('queue:patient_joined', handleUpdate);
    };
  }, [socket, isAuthenticated, refreshQueue]);

  // Polling fallback (1 minute)
  useEffect(() => {
    if (!isAuthenticated) return;
    const interval = setInterval(() => {
      refreshQueue(true);
    }, 60000);
    return () => clearInterval(interval);
  }, [isAuthenticated, refreshQueue]);

  const value = {
    status: queue[0] || { joined: false },
    queue,
    stats,
    loading,
    refreshing,
    error,
    refreshQueue,
    lastUpdate,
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
