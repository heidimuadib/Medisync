import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../../../context/AuthContext';
import { useSocket } from '../../../../context/SocketContext';
import { fetchDoctorQueue, advanceDoctorQueue } from '../../../../services/doctorService';

export type QueueType = 'SCHEDULED' | 'WALK_IN';
export type QueueStatus = 'WAITING' | 'ARRIVED' | 'CALLING' | 'SERVING' | 'DONE' | 'CANCELLED' | string;

export interface DoctorQueueItem {
  id: string;
  patientName: string;
  status: QueueStatus;
  type?: QueueType;
  appointmentTime?: string; // ISO string if available
  checkInTime?: string; // ISO or time string
  queueNumber?: number;
}

function parseMaybeDate(value?: string): number | null {
  if (!value) return null;
  const ts = Date.parse(value);
  return Number.isNaN(ts) ? null : ts;
}

function getPriorityBucket(item: DoctorQueueItem, nowTs: number) {
  const apptTs = parseMaybeDate(item.appointmentTime);
  const checkTs = parseMaybeDate(item.checkInTime);

  // Late rule: scheduled but checked in after appointment time => treat as walk-in front
  const isLate = apptTs !== null && checkTs !== null && checkTs > apptTs;

  if (item.type === 'appointment' && apptTs !== null && checkTs !== null && !isLate) {
    if (apptTs <= nowTs) {
      // Priority 1: on-time/early scheduled who have checked in, sorted by appointment time
      return { bucket: 0, key: apptTs };
    }
  }

  if (isLate || item.type === 'walk-in') {
    // Priority 2: walk-ins and late scheduled
    // Put late scheduled slightly ahead within the walk-in bucket
    const base = isLate ? 0 : 1;
    const byCheck = checkTs ?? Number.MAX_SAFE_INTEGER;
    return { bucket: 1, key: base * 1_000_000_000 + byCheck };
  }

  // Priority 3: scheduled in the future (already checked in)
  if (apptTs !== null) {
    return { bucket: 2, key: apptTs };
  }

  // Fallback: preserve server order via queueNumber/checkInTime
  if (typeof item.queueNumber === 'number') {
    return { bucket: 3, key: item.queueNumber };
  }
  return { bucket: 3, key: checkTs ?? Number.MAX_SAFE_INTEGER };
}

function sortByPriority(items: DoctorQueueItem[]): DoctorQueueItem[] {
  const nowTs = Date.now();
  return [...items].sort((a, b) => {
    const pa = getPriorityBucket(a, nowTs);
    const pb = getPriorityBucket(b, nowTs);
    if (pa.bucket !== pb.bucket) return pa.bucket - pb.bucket;
    if (pa.key !== pb.key) return pa.key - pb.key;
    return (a.queueNumber ?? Number.MAX_SAFE_INTEGER) - (b.queueNumber ?? Number.MAX_SAFE_INTEGER);
  });
}

export function useDoctorQueue() {
  const { user } = useAuth();
  const { socket, isConnected } = useSocket();
  const [rawQueue, setRawQueue] = useState<DoctorQueueItem[]>([]);
  const [loading, setLoading] = useState(false);

  const doctorUserId = user?.id ? String(user.id) : undefined;

  const mapServerToItem = (row: any): DoctorQueueItem => {
    return {
      id: row.id,
      patientName: row.patient_name || row.patientName || 'Patient',
      status: row.status as QueueStatus,
      type: (row.queue_type?.toUpperCase() as QueueType) || (row.type as QueueType) || undefined,
      appointmentTime: row.appointment_time || row.appointmentTime || undefined,
      checkInTime: row.check_in_time || row.checkInTime || undefined,
      queueNumber: typeof row.queue_number === 'number' ? row.queue_number : (typeof row.queueNumber === 'number' ? row.queueNumber : undefined),
    };
  };

  const loadQueue = useCallback(async () => {
    if (!doctorUserId) return;
    try {
      setLoading(true);
      const data = await fetchDoctorQueue(doctorUserId);
      const items = Array.isArray(data) ? data.map(mapServerToItem) : [];
      setRawQueue(items);
    } catch (e) {
      // noop for now
    } finally {
      setLoading(false);
    }
  }, [doctorUserId]);

  const nextPatient = useCallback(async () => {
    if (!doctorUserId) return;
    try {
      await advanceDoctorQueue(doctorUserId);
      await loadQueue();
    } catch (e) {
      // noop
    }
  }, [doctorUserId, loadQueue]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  // Join socket room for real-time updates
  useEffect(() => {
    if (!socket || !doctorUserId) return;
    socket.emit('queue:join', { doctorId: doctorUserId });

    const onUpdated = (updated: any[]) => {
      const items = Array.isArray(updated) ? updated.map(mapServerToItem) : [];
      setRawQueue(items);
    };

    socket.on('queue:updated', onUpdated);
    return () => {
      socket.emit('queue:leave', { doctorId: doctorUserId });
      socket.off('queue:updated', onUpdated);
    };
  }, [socket, doctorUserId, isConnected]);

  const sortedQueue = useMemo(() => sortByPriority(rawQueue), [rawQueue]);

  return {
    loading,
    queue: sortedQueue,
    refresh: loadQueue,
    nextPatient,
  };
}


