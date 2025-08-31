import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../../../context/AuthContext';
import { useSocket } from '../../../../context/SocketContext';
import { getPatientQueueStatus, patientCheckInToAppointment, patientJoinWalkInQueue, patientLeaveQueue } from '../../../../services/patientService';

export type PatientQueueType = 'SCHEDULED' | 'WALK_IN';
export type PatientQueueStatus = 'WAITING' | 'IN_CONSULTATION' | 'FINISHED' | 'NOT_IN_QUEUE' | string;

export interface PatientQueueState {
  status: PatientQueueStatus;
  position?: number; // 1-based
  etaMinutes?: number;
  doctorUserId?: string;
  type?: PatientQueueType;
  appointmentTime?: string | null;
  checkInTime?: string | null;
}

export function usePatientQueue() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [state, setState] = useState<PatientQueueState>({ status: 'NOT_IN_QUEUE' });
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getPatientQueueStatus();
      // Accept backend payload shape; fall back to defaults
      setState({
        status: (data?.status as PatientQueueStatus) || 'NOT_IN_QUEUE',
        position: typeof data?.position === 'number' ? data.position : undefined,
        etaMinutes: typeof data?.etaMinutes === 'number' ? data.etaMinutes : undefined,
        doctorUserId: data?.doctorUserId,
        type: data?.type,
        appointmentTime: data?.appointmentTime ?? null,
        checkInTime: data?.checkInTime ?? null,
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const checkInToAppointment = useCallback(async (appointmentId: string) => {
    await patientCheckInToAppointment(appointmentId);
    await refresh();
  }, [refresh]);

  const joinWalkIn = useCallback(async (doctorUserId: string, reasonForVisit?: string) => {
    await patientJoinWalkInQueue(doctorUserId, reasonForVisit);
    await refresh();
  }, [refresh]);

  const leaveQueue = useCallback(async () => {
    await patientLeaveQueue();
    await refresh();
  }, [refresh]);

  // Optional: listen to queue updates for the doctor if known
  useEffect(() => {
    if (!socket || !state.doctorUserId) return;
    socket.emit('queue:join', { doctorId: state.doctorUserId });
    const onUpdated = () => refresh();
    socket.on('queue:updated', onUpdated);
    return () => {
      socket.emit('queue:leave', { doctorId: state.doctorUserId! });
      socket.off('queue:updated', onUpdated);
    };
  }, [socket, state.doctorUserId, refresh]);

  const message = useMemo(() => {
    if (state.status === 'NOT_IN_QUEUE') return 'You are not currently in a queue.';
    if (state.status === 'WAITING') {
      const pos = state.position ? `#${state.position}` : '#?';
      const eta = typeof state.etaMinutes === 'number' ? `${state.etaMinutes} min` : '—';
      return `You are ${pos} in line · ETA ${eta}`;
    }
    if (state.status === 'IN_CONSULTATION') return 'It’s your turn. Please be ready.';
    if (state.status === 'FINISHED') return 'Consultation finished.';
    return state.status;
  }, [state]);

  return {
    loading,
    state,
    message,
    refresh,
    checkInToAppointment,
    joinWalkIn,
    leaveQueue,
  };
}


