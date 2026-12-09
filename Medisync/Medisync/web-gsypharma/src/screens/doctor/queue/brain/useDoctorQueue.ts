import { useState, useEffect, useMemo, useRef } from 'react';
import api from '../../../../api';
import socket from '../../../../socket';
import type { DoctorQueueEntry, DoctorQueueStats } from './doctorQueueTypes';

export const useDoctorQueue = () => {
  const [queue, setQueue] = useState<DoctorQueueEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statsData, setStatsData] = useState<any>(null);
  const [isActionLoading, setIsActionLoading] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');

  // Stop polling on fatal errors (404 = not a doctor account)
  const fatalErrorRef = useRef(false);

  const loadQueue = async () => {
    // Don't keep hitting a dead endpoint
    if (fatalErrorRef.current) return;

    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const myId = user.doctor_id || user.id || user.uid;

      if (!myId) {
        setError('No doctor ID found. Please log in with a doctor account.');
        fatalErrorRef.current = true;
        setLoading(false);
        return;
      }

      const response = await api.get(`/queue/doctor/${myId}`);
      const drDataRaw = response.data;
      
      // Clear any previous errors on success
      setError(null);

      let finalQueue = drDataRaw?.queue || (Array.isArray(drDataRaw) ? drDataRaw : []);

      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      
      finalQueue = finalQueue.filter((q: any) => {
        const targetDateString = q.queue_date || q.created_at;
        let isToday = false;
        if (targetDateString) {
          const targetDate = new Date(targetDateString);
          isToday = targetDate >= startOfToday;
        } else {
          isToday = true;
        }
        const isActiveState = ['WAITING', 'ARRIVED', 'CALLING', 'SERVING'].includes(q.status?.toUpperCase());
        return isToday || isActiveState;
      });

      setQueue(finalQueue);

      if (drDataRaw?.stats) {
        setStatsData({
          waiting: drDataRaw.stats.waiting || 0,
          arrived: (drDataRaw.stats.arrived || 0) + (drDataRaw.stats.calling || 0),
          done: drDataRaw.stats.done || 0,
          cancelled: (drDataRaw.stats.cancelled || 0) + (drDataRaw.stats.skipped || 0) + (drDataRaw.stats.noShow || 0)
        });
      } else {
        setStatsData({
          waiting: finalQueue.filter((q: any) => q.status?.toUpperCase() === 'WAITING').length,
          arrived: finalQueue.filter((q: any) => ['ARRIVED', 'CALLING'].includes(q.status?.toUpperCase())).length,
          done: 0, 
          cancelled: finalQueue.filter((q: any) => ['SKIPPED', 'CANCELLED', 'NO_SHOW', 'CANCEL'].includes(q.status?.toUpperCase())).length
        });
      }
    } catch (err: any) {
      const status = err?.response?.status;
      if (status === 404) {
        // This account is NOT a doctor — stop polling immediately
        setError('Doctor profile not found. Please log in with a doctor account to access the queue.');
        fatalErrorRef.current = true;
      } else if (status === 401 || status === 403) {
        setError('Session expired. Please log in again.');
        fatalErrorRef.current = true;
      } else {
        console.error('Queue sync error:', err);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQueue();
    socket.connect();
    
    const handleUpdate = () => loadQueue();
    
    socket.on('queue:updated', handleUpdate);
    socket.on('queue:patient_updated', handleUpdate);
    socket.on('queue:global_update', handleUpdate);
    socket.on('queue:status_update', handleUpdate);
    socket.on('queue:patient_joined', handleUpdate);
    socket.on('queue:patient:joined', handleUpdate);
    socket.on('queue:update', handleUpdate);

    const interval = setInterval(loadQueue, 15000);
    
    return () => {
      clearInterval(interval);
      socket.off('queue:updated', handleUpdate);
      socket.off('queue:patient_updated', handleUpdate);
      socket.off('queue:global_update', handleUpdate);
      socket.off('queue:status_update', handleUpdate);
      socket.off('queue:patient_joined', handleUpdate);
      socket.off('queue:patient:joined', handleUpdate);
      socket.off('queue:update', handleUpdate);
      socket.disconnect();
    };
  }, []);

  const handleStartServing = async (queueId: string) => {
    setIsActionLoading(true);
    try {
      await api.post(`/doctor/queue/${queueId}/start-serving`);
      await loadQueue();
      return true;
    } catch (err) {
      console.error('Failed to start serving:', err);
      return false;
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleMarkDone = async (queueId: string) => {
    setIsActionLoading(true);
    try {
      await api.post(`/doctor/queue/${queueId}/mark-done`);
      await loadQueue();
      return true;
    } catch (err) {
      console.error('Failed to mark done:', err);
      return false;
    } finally {
      setIsActionLoading(false);
    }
  };

  // Derive filtered list
  const currentPatientEntry = queue.find(q => q.status?.toUpperCase() === 'SERVING') || null;

  // Compute stats from the full queue
  const allCount = queue.length;
  const activeCount = queue.filter(q => ['WAITING', 'ARRIVED', 'CALLING'].includes(q.status?.toUpperCase())).length;
  const servingCount = queue.filter(q => q.status?.toUpperCase() === 'SERVING').length;
  const doneCount = queue.filter(q => ['DONE', 'SKIPPED', 'CANCELLED', 'NO_SHOW'].includes(q.status?.toUpperCase())).length;

  const stats: DoctorQueueStats = {
    all: allCount,
    active: activeCount,
    serving: servingCount,
    done: doneCount
  };

  // Filter the list based on active metric card selection
  const nextInLine = useMemo(() => {
    // First: determine the base set based on filterStatus
    let baseSet: any[];
    switch (filterStatus) {
      case 'ACTIVE':
        baseSet = queue.filter(q => ['WAITING', 'ARRIVED', 'CALLING'].includes(q.status?.toUpperCase()));
        break;
      case 'SERVING':
        baseSet = queue.filter(q => q.status?.toUpperCase() === 'SERVING');
        break;
      case 'DONE':
        baseSet = queue.filter(q => ['DONE', 'SKIPPED', 'CANCELLED', 'NO_SHOW'].includes(q.status?.toUpperCase()));
        break;
      case 'ALL':
      default:
        baseSet = queue;
        break;
    }

    // Then apply search and type filters
    return baseSet.filter(entry => {
      const matchesSearch = entry.patient_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            String(entry.queue_number ?? '').toLowerCase().includes(searchQuery.toLowerCase());
      const matchesType = filterType === 'ALL' || entry.queue_type?.toLowerCase() === filterType.toLowerCase();
      return matchesSearch && matchesType;
    });
  }, [queue, searchQuery, filterType, filterStatus]);

  // Retry after a fatal error (404/401/403): the error state stops
  // polling, so a retry must clear the stop flag first, or the
  // "Try again" button would do nothing.
  const retry = () => {
    fatalErrorRef.current = false;
    setLoading(true);
    void loadQueue();
  };

  return {
    queue,
    loading,
    error,
    retry,
    currentPatientEntry,
    nextInLine,
    stats,
    isActionLoading,
    searchQuery, setSearchQuery,
    filterType, setFilterType,
    filterStatus, setFilterStatus,
    handleStartServing,
    handleMarkDone
  };
};
