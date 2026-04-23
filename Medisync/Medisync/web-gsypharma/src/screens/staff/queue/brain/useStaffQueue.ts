import { useState, useEffect, useRef } from 'react';
import api from '../../../../api';
import socket from '../../../../socket';
import type { QueueEntry } from './queueTypes';

export const useStaffQueue = () => {
  const [queue, setQueue] = useState<QueueEntry[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    onQueue: 0,
    arrived: 0,
    nawc: 0,
    done: 0,
    cancelled: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ACTIVE');
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);
  const [isWalkInModalOpen, setIsWalkInModalOpen] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  // Use a ref to prevent polling if we hit a fatal error (403, 401, 404)
  const isFatalErrorRef = useRef(false);

  const fetchQueue = async () => {
    if (isFatalErrorRef.current) return;

    setLoading(true);
    try {
      const response = await api.get('/staff/queue');
      const rawData = response.data;
      const rawQueue = rawData?.queue || (Array.isArray(rawData) ? rawData : []);
      
      // Reset error if fetch succeeds
      setError(null);

      // Standardize data
      const today = new Date().toLocaleDateString('en-CA'); 
      const uniqueRawQueue = Array.from(new Map(rawQueue.map((item: any) => [item.id, item])).values());
      
      const queueData = uniqueRawQueue.map((q: any) => {
        const rawDate = q.queue_date || q.queueDate || q.created_at || q.createdAt;
        let formattedQDate = today;
        if (rawDate) {
          try {
            formattedQDate = new Date(rawDate).toLocaleDateString('en-CA');
          } catch (e) {
            formattedQDate = String(rawDate).split('T')[0];
          }
        }

        return {
          ...q,
          id: q.id,
          queueNumber: q.queueNumber || q.queue_number,
          status: q.status,
          patient: q.patient || { 
            firstName: q.patient_first_name || q.first_name || '', 
            lastName: q.patient_last_name || q.last_name || '',
            phone: q.patient_phone || q.phone_number || q.phone || '',
            email: q.patient_email || q.patient_email_direct || q.email || q.patientEmail || '',
            dateOfBirth: q.patient_dob || q.date_of_birth || q.dateOfBirth || q.dob || '',
            gender: q.patient_gender || q.gender || q.sex || '',
            address: q.patient_address || q.address || ''
          },
          doctor: q.doctor || { firstName: q.doctor_first_name || '', lastName: q.doctor_last_name || 'General' },
          createdAt: q.createdAt || q.created_at,
          queueDate: formattedQDate
        };
      }).filter((q: any) => q.queueDate === today);

      setQueue(queueData);
      
      setStats({
        total: queueData.length,
        onQueue: queueData.filter((q: any) => q.status === 'WAITING').length,
        arrived: queueData.filter((q: any) => q.status === 'ARRIVED').length,
        nawc: queueData.filter((q: any) => q.status === 'SKIPPED').length,
        done: queueData.filter((q: any) => q.status === 'DONE').length,
        cancelled: queueData.filter((q: any) => ['CANCELLED', 'NO_SHOW'].includes(q.status)).length
      });
    } catch (err: any) {
      const status = err?.response?.status;
      if (status === 403) {
        setError('Staff access denied. Please log in with a staff account.');
        isFatalErrorRef.current = true;
      } else if (status === 401) {
        setError('Session expired. Please log in again.');
        isFatalErrorRef.current = true;
      } else {
        console.error('Failed to fetch queue', err);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQueue();
    socket.connect();

    const handleUpdate = () => {
      if (!isFatalErrorRef.current) fetchQueue();
    };

    const events = ['queue:updated', 'queue:global_update', 'queue:status_update', 'queue:patient_joined', 'queue:patient:joined', 'queue:update'];
    events.forEach(event => socket.on(event, handleUpdate));

    // Periodic Refresh every 20s
    const interval = setInterval(fetchQueue, 20000);

    return () => {
      events.forEach(event => socket.off(event, handleUpdate));
      clearInterval(interval);
      socket.disconnect();
    };
  }, []);

  const handleWalkInOpen = () => setIsWalkInModalOpen(true);
  const handleWalkInClose = () => setIsWalkInModalOpen(false);

  const handleAction = async (id: string, action: string) => {
    try {
      setActionLoadingId(id);
      setQueue(prev => prev.map(q => q.id === id ? { ...q, status: action === 'mark-arrived' ? 'ARRIVED' : action === 'call' ? 'CALLING' : action === 'skip' ? 'SKIPPED' : action === 'start-consultation' ? 'SERVING' : q.status } : q));
      await api.post(`/staff/queue/${id}/${action}`);
      await fetchQueue();
    } catch (err) {
      console.error(`Action ${action} failed`, err);
      await fetchQueue();
    } finally {
      setActionLoadingId(null);
    }
  };

  const filteredQueue = queue.filter(q => {
    const fullName = `${q.patient?.firstName || ''} ${q.patient?.lastName || ''}`.toLowerCase();
    const matchesSearch = fullName.includes(search.toLowerCase()) || 
                         String(q.queueNumber).includes(search);
    
    if (statusFilter === 'ACTIVE') {
      return matchesSearch && ['WAITING', 'ARRIVED', 'CALLING'].includes(q.status);
    }
    if (statusFilter === 'CONSULTATION') {
      return matchesSearch && q.status === 'SERVING';
    }
    if (statusFilter === 'HISTORY') {
      return matchesSearch && ['DONE', 'SKIPPED', 'CANCELLED', 'NO_SHOW'].includes(q.status);
    }
    
    const matchesStatus = statusFilter === 'ALL' || q.status === statusFilter || 
                         (statusFilter === 'ONQUEUE' && q.status === 'WAITING') ||
                         (statusFilter === 'NAWC' && q.status === 'SKIPPED') ||
                         (statusFilter === 'CANCELLED_STAT' && ['CANCELLED', 'NO_SHOW'].includes(q.status));
                         
    return matchesSearch && matchesStatus;
  });

  const selectedEntry = queue.find(q => q.id === selectedEntryId);
  const servingEntry = queue.find(q => q.status === 'SERVING');
  const nextEntries = queue
    .filter(q => ['WAITING', 'ARRIVED'].includes(q.status))
    .sort((a,b) => a.queueNumber - b.queueNumber)
    .slice(0, 8);

  return {
    queue,
    stats,
    loading,
    error,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    selectedEntryId,
    setSelectedEntryId,
    isWalkInModalOpen,
    handleWalkInOpen,
    handleWalkInClose,
    handleAction,
    actionLoadingId,
    fetchQueue,
    filteredQueue,
    selectedEntry,
    servingEntry,
    nextEntries
  };
};
