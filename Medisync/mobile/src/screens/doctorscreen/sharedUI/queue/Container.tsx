import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Platform, Alert } from 'react-native';
import { useAuth } from '../../../../context/AuthContext';
import { useSocket } from '../../../../context/SocketContext';
import { advanceDoctorQueue, fetchDoctorQueue } from '../../../../services/doctorService';
import NowServingCard from './NowServingCard';
import UpcomingList from './UpcomingList';
import QueueStats from './QueueStats';
import ActionBar from './ActionBar';

// Updated QueueEntry type to match the new backend schema
export type QueueEntry = {
  id: string;
  queue_type: 'scheduled' | 'walk_in';
  appointment_id?: string;
  patient_id?: string;
  patient_name: string;
  doctor_id: string;
  queue_number: number;
  status: 'WAITING' | 'IN_CONSULTATION' | 'FINISHED' | string;
  reason_for_visit?: string;
  check_in_time: Date;
  consultation_start_time?: Date;
  consultation_end_time?: Date;
};

export default function Container() {
  const { user } = useAuth();
  const { socket, isConnected } = useSocket();
  const doctorId = user?.id || '';

  const [queue, setQueue] = useState<QueueEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [advancing, setAdvancing] = useState(false);

  const load = useCallback(async () => {
    if (!doctorId) return;
    try {
      setError(null);
      const data = await fetchDoctorQueue(doctorId);
      setQueue(Array.isArray(data) ? data : []);
    } catch (e: any) {
      setError(e?.message || 'Failed to load queue');
    } finally {
      setLoading(false);
    }
  }, [doctorId]);

  useEffect(() => {
    load();
  }, [load]);

  // Socket live updates: join room and listen for updates broadcast by backend
  useEffect(() => {
    if (!socket || !doctorId) return;
    
    console.log('🔌 Joining doctor queue room:', `queue:doctor:${doctorId}`);
    socket.emit('queue:join', { doctorId });
    
    const handleUpdated = (updatedQueue: QueueEntry[]) => {
      console.log('📋 Queue updated via socket:', updatedQueue);
      setQueue(Array.isArray(updatedQueue) ? updatedQueue : []);
    };
    
    socket.on('queue:updated', handleUpdated);
    
    return () => {
      console.log('🔌 Leaving doctor queue room:', `queue:doctor:${doctorId}`);
      socket.emit('queue:leave', { doctorId });
      socket.off('queue:updated', handleUpdated);
    };
  }, [socket, doctorId]);

  const nowServing = useMemo(() => queue.find(q => q.status === 'IN_CONSULTATION'), [queue]);
  const waiting = useMemo(() => queue.filter(q => q.status === 'WAITING'), [queue]);
  const finished = useMemo(() => queue.filter(q => q.status === 'FINISHED'), [queue]);

  // Queue statistics
  const queueStats = useMemo(() => ({
    total: queue.length,
    waiting: waiting.length,
    inConsultation: nowServing ? 1 : 0,
    finished: finished.length,
    walkInCount: queue.filter(q => q.queue_type === 'walk_in').length,
    scheduledCount: queue.filter(q => q.queue_type === 'scheduled').length
  }), [queue, waiting, nowServing, finished]);

  const handleNext = useCallback(async () => {
    if (!doctorId) return;
    
    if (!waiting.length) {
      Alert.alert('No Patients Waiting', 'There are no patients waiting in the queue.');
      return;
    }

    Alert.alert(
      'Call Next Patient',
      `Call patient #${waiting[0].queue_number} - ${waiting[0].patient_name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Call Next',
          onPress: async () => {
            setAdvancing(true);
            try {
              await advanceDoctorQueue(doctorId);
              await load();
            } catch (e) {
              // Keep silent; error banner already shown elsewhere
            } finally {
              setAdvancing(false);
            }
          },
        },
      ]
    );
  }, [doctorId, load, waiting]);

  const handleMarkAsFinished = useCallback(async () => {
    if (!nowServing) {
      Alert.alert('No Patient in Consultation', 'There is no patient currently in consultation.');
      return;
    }

    Alert.alert(
      'Mark as Finished',
      `Mark consultation with ${nowServing.patient_name} as finished?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Mark Finished',
          onPress: async () => {
            setAdvancing(true);
            try {
              // This would need to be implemented in the backend
              // For now, we'll just advance the queue
              await advanceDoctorQueue(doctorId);
              await load();
            } catch (e) {
              // Keep silent; error banner already shown elsewhere
            } finally {
              setAdvancing(false);
            }
          },
        },
      ]
    );
  }, [nowServing, doctorId, load]);

  const containerStyle = Platform.OS === 'web' ? styles.containerWeb : styles.container;
  const scrollContentStyle = Platform.OS === 'web' ? styles.scrollContentWeb : styles.scrollContent;

  return (
    <View style={containerStyle}>
      <ScrollView contentContainerStyle={scrollContentStyle}>
        <Text style={styles.title}>Queue Management</Text>
        
        {/* Queue Statistics */}
        <QueueStats 
          waiting={queueStats.waiting} 
          finished={queueStats.finished}
          inConsultation={queueStats.inConsultation}
          total={queueStats.total}
          walkInCount={queueStats.walkInCount}
          scheduledCount={queueStats.scheduledCount}
        />

        {!doctorId ? <Text style={styles.error}>Missing doctor ID</Text> : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {loading ? (
          <View style={styles.loadingWrap}><ActivityIndicator size={Platform.OS === 'web' ? 'large' : 'small'} /></View>
        ) : (
          <>
            <NowServingCard entry={nowServing} />
            <UpcomingList items={waiting} />
          </>
        )}
      </ScrollView>
      <ActionBar 
        onNext={handleNext} 
        onMarkFinished={handleMarkAsFinished}
        loading={advancing} 
        hasWaitingPatients={waiting.length > 0}
        hasPatientInConsultation={!!nowServing}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  scrollContent: { paddingBottom: 96 },
  containerWeb: { flex: 1, backgroundColor: '#f8fafc', maxWidth: 1200, marginHorizontal: 'auto', paddingHorizontal: 20 },
  scrollContentWeb: { paddingBottom: 96 },
  title: { fontSize: 22, fontWeight: '800', color: '#0f172a', marginTop: 12, marginHorizontal: 16 },
  loadingWrap: { marginTop: 40, alignItems: 'center' },
  error: { color: '#ef4444', marginHorizontal: 16, marginTop: 8 },
});
