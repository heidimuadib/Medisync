import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { useAuth } from '../../../../../context/AuthContext';
import { useSocket } from '../../../../../context/SocketContext';
import { advanceDoctorQueue, fetchDoctorQueue } from '../../../../../services/doctorService';
import NowServingCard, { QueueEntry } from './NowServingCard';
import UpcomingList from './UpcomingList';
import ActionBar from './ActionBar';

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
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.title}>Queue</Text>
        {!doctorId ? <Text style={styles.error}>Missing doctor ID</Text> : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {loading ? (
          <View style={styles.loadingWrap}><ActivityIndicator /></View>
        ) : (
          <>
            <NowServingCard entry={nowServing} />
            <UpcomingList items={waiting} />
          </>
        )}
      </ScrollView>
      <ActionBar onNext={handleNext} loading={advancing} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  scrollContent: { paddingBottom: 96 },
  title: { fontSize: 22, fontWeight: '800', color: '#0f172a', marginTop: 12, marginHorizontal: 16 },
  card: { backgroundColor: '#ffffff', marginHorizontal: 16, marginTop: 12, borderRadius: 12, padding: 16, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a', marginBottom: 8 },
  nowServing: { fontSize: 20, fontWeight: '800', color: '#111827', marginTop: 4 },
  muted: { fontSize: 14, color: '#64748b' },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#e5e7eb' },
  rowLeft: { width: 48, fontWeight: '800', color: '#0f172a' },
  rowMid: { flex: 1, color: '#0f172a' },
  rowRight: { color: '#64748b', fontSize: 12 },
  actionBar: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, backgroundColor: '#ffffff', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#e5e7eb' },
  actionHint: { color: '#64748b', marginBottom: 8 },
  actionBtn: { textAlign: 'center', backgroundColor: '#3b82f6', color: '#ffffff', fontWeight: '800', paddingVertical: 12, borderRadius: 10 },
  actionBtnDisabled: { opacity: 0.6 },
  loadingWrap: { marginTop: 40, alignItems: 'center' },
  error: { color: '#ef4444', marginHorizontal: 16, marginTop: 8 },
});


