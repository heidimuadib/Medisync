import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useSocket } from '../../../context/SocketContext';
import axios from 'axios';
import { getApiUrl } from '../../../utils/networkConfig';

export interface StaffQueueItem {
  id: string;
  patientName: string;
  patientId: string;
  doctorName: string;
  doctorId: string;
  status: 'WAITING' | 'IN_CONSULTATION' | 'FINISHED';
  queueNumber: number;
  queueDate: string;
  checkInTime: string;
  consultationStartTime?: string;
  consultationEndTime?: string;
  reasonForVisit?: string;
  queueType: 'scheduled' | 'walk_in';
}

const getToken = async (): Promise<string | null> => {
  if (typeof window !== 'undefined' && (window as any).localStorage) {
    try {
      return localStorage.getItem('access_token');
    } catch {
      return null;
    }
  }
  try {
    const SecureStore: any = await import('expo-secure-store');
    const getItemAsync = SecureStore?.getItemAsync || SecureStore?.default?.getItemAsync;
    if (typeof getItemAsync === 'function') {
      return await getItemAsync('access_token');
    }
  } catch {
    // ignore
  }
  return null;
};

export function useStaffQueue() {
  const { user } = useAuth();
  const { socket, isConnected } = useSocket();
  const [queue, setQueue] = useState<StaffQueueItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchQueue = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const token = await getToken();
      if (!token) {
        throw new Error('No authentication token');
      }

      // Fetch all queue data (staff can see all queues)
      const response = await axios.get(getApiUrl('/staff/queue'), {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.data && Array.isArray(response.data)) {
        const queueData: StaffQueueItem[] = response.data.map((item: any) => ({
          id: item.id,
          patientName: item.patient_name || item.patientName || 'Unknown Patient',
          patientId: item.patient_id || item.patientId,
          doctorName: item.doctor_name || item.doctorName || 'Dr. Unknown',
          doctorId: item.doctor_id || item.doctorId,
          status: item.status || 'WAITING',
          queueNumber: item.queue_number || item.queueNumber || 0,
          queueDate: item.queue_date || item.queueDate || new Date().toISOString().split('T')[0],
          checkInTime: item.check_in_time || item.checkInTime || new Date().toISOString(),
          consultationStartTime: item.consultation_start_time || item.consultationStartTime,
          consultationEndTime: item.consultation_end_time || item.consultationEndTime,
          reasonForVisit: item.reason_for_visit || item.reasonForVisit,
          queueType: (item.queue_type?.toLowerCase() || item.queueType || 'scheduled'),
        }));

        setQueue(queueData);
      } else {
        setQueue([]);
      }
    } catch (err) {
      console.error('Error fetching queue:', err);
      setError(err instanceof Error ? err : new Error('Failed to fetch queue'));
      setQueue([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const updateQueueStatus = useCallback(async (queueId: string, status: string) => {
    try {
      const token = await getToken();
      if (!token) {
        throw new Error('No authentication token');
      }

      await axios.patch(
        getApiUrl(`/staff/queue/${queueId}`),
        { status },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // Refresh queue after update
      await fetchQueue();
    } catch (err) {
      console.error('Error updating queue status:', err);
      throw err;
    }
  }, [fetchQueue]);

  // Socket connection for real-time updates
  useEffect(() => {
    if (!socket || !user || user.role !== 'STAFF') return;

    // Join staff room for all queue updates
    socket.emit('queue:join-staff');

    const onQueueUpdate = (updatedQueue: any[]) => {
      if (Array.isArray(updatedQueue)) {
        const queueData: StaffQueueItem[] = updatedQueue.map((item: any) => ({
          id: item.id,
          patientName: item.patient_name || item.patientName || 'Unknown Patient',
          patientId: item.patient_id || item.patientId,
          doctorName: item.doctor_name || item.doctorName || 'Dr. Unknown',
          doctorId: item.doctor_id || item.doctorId,
          status: item.status || 'WAITING',
          queueNumber: item.queue_number || item.queueNumber || 0,
          queueDate: item.queue_date || item.queueDate || new Date().toISOString().split('T')[0],
          checkInTime: item.check_in_time || item.checkInTime || new Date().toISOString(),
          consultationStartTime: item.consultation_start_time || item.consultationStartTime,
          consultationEndTime: item.consultation_end_time || item.consultationEndTime,
          reasonForVisit: item.reason_for_visit || item.reasonForVisit,
          queueType: item.queue_type || item.queueType || 'scheduled',
        }));
        setQueue(queueData);
      }
    };

    socket.on('queue:updated', onQueueUpdate);
    
    return () => {
      socket.emit('queue:leave-staff');
      socket.off('queue:updated', onQueueUpdate);
    };
  }, [socket, user]);

  useEffect(() => {
    if (user?.role === 'STAFF') {
      fetchQueue();
    }
  }, [user, fetchQueue]);

  return {
    queue,
    loading,
    error,
    refresh: fetchQueue,
    updateQueueStatus,
  };
}
