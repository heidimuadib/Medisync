import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useAuth } from '../../../../../context/AuthContext';
import { useSocket } from '../../../../../context/SocketContext';
import { advanceDoctorQueue, fetchDoctorQueue } from '../../../../../services/doctorService';
import NowServingCard from './NowServingCard';
import UpcomingList from './UpcomingList';
import QueueStats from './QueueStats';
import ActionBar from './ActionBar';

type QueueEntry = {
  id: string;
  appointment_id: string;
  patient_name: string;
  queue_number: number;
  status: 'WAITING' | 'IN_CONSULTATION' | 'FINISHED' | string;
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
    socket.emit('queue:join', { doctorId });
    const handleUpdated = (updated: QueueEntry[]) => {
      setQueue(Array.isArray(updated) ? updated : []);
    };
    socket.on('queue:updated', handleUpdated);
    return () => {
      socket.emit('queue:leave', { doctorId });
      socket.off('queue:updated', handleUpdated);
    };
  }, [socket, doctorId]);

  const nowServing = useMemo(() => queue.find(q => q.status === 'IN_CONSULTATION'), [queue]);
  const waiting = useMemo(() => queue.filter(q => q.status === 'WAITING'), [queue]);
  const finished = useMemo(() => queue.filter(q => q.status === 'FINISHED'), [queue]);

  const handleNext = useCallback(async () => {
    if (!doctorId) return;
    setAdvancing(true);
    try {
      await advanceDoctorQueue(doctorId);
      // Optimistic reload; backend also emits socket update
      await load();
    } catch (e) {
      // Keep silent; error banner already shown elsewhere
    } finally {
      setAdvancing(false);
    }
  }, [doctorId, load]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Queue Management</Text>
        <View style={styles.headerInfo}>
          <Text style={styles.doctorName}>Dr. {user?.first_name} {user?.last_name}</Text>
          <View style={styles.connectionStatus}>
            <View style={[styles.statusDot, isConnected ? styles.connected : styles.disconnected]} />
            <Text style={styles.statusText}>
              {isConnected ? 'Live Updates' : 'Offline'}
            </Text>
          </View>
        </View>
      </View>

      {!doctorId ? <Text style={styles.error}>Missing doctor ID</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}

      {loading ? (
        <View style={styles.loadingWrap}><ActivityIndicator size="large" /></View>
      ) : (
        <View style={styles.content}>
          <View style={styles.leftColumn}>
            <NowServingCard entry={nowServing} />
            <QueueStats waiting={waiting.length} finished={finished.length} />
          </View>
          
          <View style={styles.rightColumn}>
            <UpcomingList items={waiting} />
          </View>
        </View>
      )}

      <ActionBar onNext={handleNext} loading={advancing} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 24 },
  header: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'flex-start', 
    marginBottom: 32 
  },
  title: { fontSize: 32, fontWeight: '800', color: '#0f172a' },
  headerInfo: {
    alignItems: 'flex-end'
  },
  doctorName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8
  },
  connectionStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4
  },
  connected: {
    backgroundColor: '#10b981'
  },
  disconnected: {
    backgroundColor: '#ef4444'
  },
  statusText: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500'
  },
  content: { flexDirection: 'row', gap: 32 },
  leftColumn: { flex: 1, maxWidth: 450 },
  rightColumn: { flex: 1, maxWidth: 500 },
  loadingWrap: { marginTop: 80, alignItems: 'center' },
  error: { color: '#ef4444', marginBottom: 16, textAlign: 'center' },
});
