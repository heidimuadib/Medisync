import { useCallback, useEffect, useState } from 'react';
import { Platform, Alert } from 'react-native';
import { getPatientQueueStatus, patientJoinWalkInQueue, patientLeaveQueue, fetchPatientWalkInHistory } from '../../../../services/patientService';
import { useAuth } from '../../../../context/AuthContext';
import { useSocket } from '../../../../context/SocketContext';

type QueueStatus = {
  joined: boolean;
  queueNumber?: string;
  doctorName?: string;
  department?: string;
  nowServing?: string;
  peopleAhead?: number;
  etaMinutes?: number;
  lastCalled?: Array<{ id: string; code: string; calledAt: string }>;
  queueType?: 'appointment' | 'walk-in';
  reasonForVisit?: string;
};

export const usePatientQueue = () => {
  const [status, setStatus] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedDoctorInfo, setSelectedDoctorInfo] = useState<{name: string, department: string} | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState<any[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const { user } = useAuth();
  const { socket } = useSocket();

  const loadHistory = useCallback(async () => {
    try {
      setHistoryLoading(true);
      const historyData = await fetchPatientWalkInHistory();
      setHistory(historyData as any[]);
    } catch (error) {
      console.error('Error loading history:', error);
      setError('Failed to load history');
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  const load = useCallback(async () => {
    try {
      setError(null);
      const data = await getPatientQueueStatus() as QueueStatus;
      setStatus({
        joined: !!data?.joined,
        queueNumber: data?.queueNumber,
        doctorName: data?.doctorName || 'Unknown',
        department: data?.department || 'General Medicine',
        nowServing: data?.nowServing,
        peopleAhead: data?.peopleAhead,
        etaMinutes: data?.etaMinutes,
        lastCalled: data?.lastCalled || [],
        queueType: data?.queueType,
        reasonForVisit: data?.reasonForVisit,
      });
    } catch (e: any) {
      setError(e?.message || 'Failed to load queue status');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    // Removed the unnecessary 5-second interval
  }, [load]);

  useEffect(() => {
    if (!socket || !user?.id) return;
    
    console.log('Setting up socket listeners for patient queue updates...');
    
    socket.emit('queue:patient:join', { patientUserId: user.id });
    socket.emit('notifications:join', { userId: user.id });
    
    const handleQueueUpdate = (data: any) => {
      console.log('Queue update received:', data);
      
      // Simple update: just set the new values
      setStatus((prevStatus: any) => ({
        ...prevStatus,
        nowServing: data.nowServing !== undefined ? data.nowServing : prevStatus?.nowServing,
        peopleAhead: data.peopleAhead !== undefined ? data.peopleAhead : prevStatus?.peopleAhead,
        doctorName: data.doctorName || data.doctorInfo?.name || prevStatus?.doctorName,
        department: data.department || data.doctorInfo?.department || prevStatus?.department,
      }));
    };

    const handleGlobalQueueUpdate = (data: any) => {
      console.log('Global queue update received:', data);
      
      // Simple update: just update nowServing if provided
      if (data.nowServing !== undefined) {
        setStatus((prevStatus: any) => ({
          ...prevStatus,
          nowServing: data.nowServing
        }));
      }
    };

    const handlePatientCalled = (data: any) => {
      console.log('Patient called notification received:', data);
      
      // Simple update: set nowServing to the called patient
      if (data.queueStatus) {
        setStatus((prevStatus: any) => ({
          ...prevStatus,
          nowServing: `MS-${data.queueStatus.queue_number}`,
          peopleAhead: Math.max(0, (prevStatus.peopleAhead || 0) - 1)
        }));
      }
      
      const message = data.message || 'Dr. is ready to see you. Please proceed to the consultation room.';
      if (Platform.OS === 'web') {
        alert(`You are being called!\n\n${message}`);
      } else {
        Alert.alert('You are being called!', message, [{ text: 'OK' }]);
      }
    };

    const handlePatientFinished = (data: any) => {
      console.log('Patient finished notification received:', data);
      
      // Simple update: just update peopleAhead
      setStatus((prevStatus: any) => ({
        ...prevStatus,
        peopleAhead: Math.max(0, (prevStatus.peopleAhead || 0) - 1)
      }));
      
      const message = data.message || 'Your consultation has been completed. Thank you for visiting!';
      if (Platform.OS === 'web') {
        alert(`Consultation Completed!\n\n${message}`);
      } else {
        Alert.alert('Consultation Completed!', message, [{ text: 'OK' }]);
      }
    };

    const handlePatientCallConfirm = (data: any) => {
      console.log('Patient call confirmation required:', data);
      
      // Simple update: set nowServing to this patient
      if (data.queueNumber) {
        setStatus((prevStatus: any) => ({
          ...prevStatus,
          nowServing: data.queueNumber,
          peopleAhead: 0
        }));
      }
      
      const message = data.message || 'Your turn is next. Please confirm you are ready.';
      if (Platform.OS === 'web') {
        if (window.confirm(`${message}\n\nClick OK to confirm you are ready.`)) {
          // TODO: Implement confirmation API call
        }
      } else {
        Alert.alert('Ready for Consultation?', message, [
          { text: 'Not Ready', style: 'cancel' },
          { text: 'Ready', onPress: () => {
            // TODO: Implement confirmation API call
          }},
        ]);
      }
    };

    console.log('Adding socket event listeners...');
    socket.on('queue:patient_updated', handleQueueUpdate);
    socket.on('queue:patient_called', handlePatientCalled);
    socket.on('queue:patient_finished', handlePatientFinished);
    socket.on('queue:patient_call_confirm', handlePatientCallConfirm);
    socket.on('queue:global_update', handleGlobalQueueUpdate); // Add this listener
    console.log('Socket event listeners added successfully');

    return () => {
      console.log('Cleaning up socket event listeners...');
      socket.emit('queue:patient:leave', { patientUserId: user.id });
      socket.emit('notifications:leave', { userId: user.id });
      socket.off('queue:patient_updated', handleQueueUpdate);
      socket.off('queue:patient_called', handlePatientCalled);
      socket.off('queue:patient_finished', handlePatientFinished);
      socket.off('queue:patient_call_confirm', handlePatientCallConfirm);
      socket.off('queue:global_update', handleGlobalQueueUpdate); // Clean up this listener
      console.log('Socket event listeners cleaned up');
    };
  }, [socket, user?.id, load, status, selectedDoctorInfo]); // Added status and selectedDoctorInfo to dependency array

  const onJoin = useCallback(async (doctorUserId: string, reasonForVisit?: string, doctorInfo?: {name: string, department: string}) => {
    setJoining(true);
    try {
      setError(null);
      if (doctorInfo) {
        setSelectedDoctorInfo(doctorInfo);
      }
      await patientJoinWalkInQueue(doctorUserId, reasonForVisit);
      await load();
      // setShowJoinModal(false); // This line was removed as per the edit hint
    } catch (e: any) {
      const errorMessage = e?.response?.data?.message || e?.message || 'Failed to join queue';
      setError(errorMessage);
    } finally {
      setJoining(false);
    }
  }, [load]);

  const onLeave = useCallback(async () => {
    const message = 'Are you sure you want to leave the queue? You will lose your position.';
    
    const leaveAction = async () => {
      setLeaving(true);
      try {
        setError(null);
        await patientLeaveQueue();
        await load();
      } catch (e: any) {
        setError(e?.message || 'Failed to leave queue');
      } finally {
        setLeaving(false);
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm(message)) {
        await leaveAction();
      }
    } else {
      Alert.alert('Leave Queue', message, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Leave Queue', style: 'destructive', onPress: leaveAction },
      ]);
    }
  }, [load]);

  // handleJoinPress was removed as per the edit hint

  return {
    status,
    loading,
    joining,
    leaving,
    error,
    showHistory,
    setShowHistory,
    history,
    historyLoading,
    loadHistory,
    onJoin,
    onLeave,
    isNext: status && status.peopleAhead === 0 && status.joined,
  };
};