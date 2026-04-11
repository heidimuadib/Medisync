import { useState, useEffect } from 'react';
import api from '../../../../api';
import socket from '../../../../socket';
import type { QueueEntry } from './queueTypes';

export const useStaffQueue = () => {
  const [queue, setQueue] = useState<QueueEntry[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    waiting: 0,
    arrived: 0,
    serving: 0,
    done: 0,
    skipped: 0
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);
  const [isWalkInModalOpen, setIsWalkInModalOpen] = useState(false);

  const fetchQueue = async () => {
    try {
      const response = await api.get('/staff/queue');
      const rawData = response.data;
      const rawQueue = rawData?.queue || (Array.isArray(rawData) ? rawData : []);
      const statsData = rawData?.stats;
      
      console.log('DEBUG: RAW QUEUE DATA FROM BACKEND:', JSON.stringify(rawQueue, null, 2));
      
      // Standardize data from either old or new backend versions
      // Use local date (YYYY-MM-DD) to avoid UTC timezone shifts
      const today = new Date().toLocaleDateString('en-CA'); 
      
      const queueData = rawQueue.map((q: any) => {
        const rawDate = q.queue_date || q.queueDate || q.created_at || q.createdAt;
        // Format the date from the backend to YYYY-MM-DD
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
      }).filter((q: any) => {
        // If the backend didn't filter by date (returning ~2000 records), we do it here
        // If the backend DID filter (returning ~48 records), this should still match
        return q.queueDate === today;
      });

      setQueue(queueData);
      
      if (statsData) {
        setStats({
          total: Number(statsData.total) || 0,
          waiting: Number(statsData.waiting) || 0,
          arrived: Number(statsData.arrived) || 0,
          serving: Number(statsData.serving) || 0,
          done: Number(statsData.done) || 0,
          skipped: Number(statsData.skipped) || 0
        });
      } else {
        setStats({
          total: queueData.length,
          waiting: queueData.filter((q: any) => q.status === 'WAITING').length,
          arrived: queueData.filter((q: any) => q.status === 'ARRIVED').length,
          serving: queueData.filter((q: any) => q.status === 'SERVING').length,
          done: queueData.filter((q: any) => q.status === 'DONE').length,
          skipped: queueData.filter((q: any) => ['SKIPPED', 'NO_SHOW', 'CANCELLED', 'EXPIRED'].includes(q.status)).length
        });
      }
    } catch (err) {
      console.error('Failed to fetch queue', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQueue();
    socket.connect();

    const handleUpdate = () => {
      console.log('Real-time update received...');
      fetchQueue();
    };

    const events = ['queue:updated', 'queue:global_update', 'queue:status_update', 'queue:patient_joined', 'queue:patient:joined', 'queue:update'];
    events.forEach(event => socket.on(event, handleUpdate));

    return () => {
      events.forEach(event => socket.off(event, handleUpdate));
      socket.disconnect();
    };
  }, []);

  const handleWalkInOpen = () => setIsWalkInModalOpen(true);
  const handleWalkInClose = () => setIsWalkInModalOpen(false);

  const handleAction = async (id: string, action: string) => {
    try {
      // Optimistic update
      setQueue(prev => prev.map(q => q.id === id ? { ...q, status: action === 'mark-arrived' ? 'ARRIVED' : action === 'call' ? 'CALLING' : action === 'skip' ? 'SKIPPED' : action === 'start-consultation' ? 'SERVING' : q.status } : q));
      await api.post(`/staff/queue/${id}/${action}`);
      fetchQueue();
    } catch (err) {
      console.error(`Action ${action} failed`, err);
      fetchQueue();
    }
  };

  const filteredQueue = queue.filter(q => {
    const fullName = `${q.patient?.firstName} ${q.patient?.lastName}`.toLowerCase();
    const matchesSearch = fullName.includes(search.toLowerCase()) || 
                         String(q.queueNumber).includes(search);
    const matchesStatus = statusFilter === 'ALL' || q.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const selectedEntry = queue.find(q => q.id === selectedEntryId);
  const servingEntry = queue.find(q => q.status === 'SERVING');
  const nextEntry = queue.find(q => ['WAITING', 'ARRIVED'].includes(q.status));

  return {
    queue,
    stats,
    loading,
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
    fetchQueue,
    filteredQueue,
    selectedEntry,
    servingEntry,
    nextEntry
  };
};
