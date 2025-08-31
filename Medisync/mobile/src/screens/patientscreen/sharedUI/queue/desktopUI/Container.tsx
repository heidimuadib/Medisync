import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { getPatientQueueStatus, patientJoinWalkInQueue, patientLeaveQueue } from '../../../../../services/patientService';
import YourQueueCard from './YourQueueCard';
import NowServingCard from './NowServingCard';
import LastCalledList from './LastCalledList';
import JoinQueueModal from './JoinQueueModal';

type QueueStatus = {
  joined: boolean;
  queueNumber?: string;
  doctorName?: string;
  department?: string;
  nowServing?: string;
  peopleAhead?: number;
  etaMinutes?: number;
  lastCalled?: Array<{ id: string; code: string; calledAt: string }>;
};

type QueueStatusResponse = {
  joined: boolean;
  queueNumber?: string;
  doctorName?: string;
  department?: string;
  nowServing?: string;
  peopleAhead?: number;
  etaMinutes?: number;
  lastCalled?: Array<{ id: string; code: string; calledAt: string }>;
};

export default function Container() {
  const [status, setStatus] = useState<QueueStatus>({ joined: false });
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showJoinModal, setShowJoinModal] = useState(false);

  const load = useCallback(async () => {
    try {
      setError(null);
      const data = await getPatientQueueStatus() as QueueStatusResponse;
      setStatus({
        joined: !!data?.joined,
        queueNumber: data?.queueNumber,
        doctorName: data?.doctorName,
        department: data?.department,
        nowServing: data?.nowServing,
        peopleAhead: data?.peopleAhead,
        etaMinutes: data?.etaMinutes,
        lastCalled: data?.lastCalled || [],
      });
    } catch (e: any) {
      setError(e?.message || 'Failed to load queue status');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(load, 10000);
    return () => clearInterval(id);
  }, [load]);

  const onJoin = useCallback(async (doctorUserId: string, reasonForVisit?: string) => {
    setJoining(true);
    try {
      setError(null);
      await patientJoinWalkInQueue(doctorUserId, reasonForVisit);
      await load();
      setShowJoinModal(false);
    } catch (e: any) {
      setError(e?.message || 'Failed to join queue');
    } finally {
      setJoining(false);
    }
  }, [load]);

  const onLeave = useCallback(async () => {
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
  }, [load]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Queue Management</Text>
        {!status.joined && (
          <TouchableOpacity style={styles.joinButton} onPress={() => setShowJoinModal(true)}>
            <Text style={styles.joinButtonText}>Join Queue</Text>
          </TouchableOpacity>
        )}
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {loading ? (
        <View style={styles.loadingWrap}><ActivityIndicator size="large" /></View>
      ) : (
        <View style={styles.content}>
          <View style={styles.leftColumn}>
            <YourQueueCard
              joined={status.joined}
              doctorName={status.doctorName}
              department={status.department}
              queueNumber={status.queueNumber}
              etaMinutes={status.etaMinutes}
              onLeave={onLeave}
              leaving={leaving}
            />
            <NowServingCard nowServing={status.nowServing} ahead={status.peopleAhead} />
          </View>
          
          <View style={styles.rightColumn}>
            <LastCalledList items={status.lastCalled || []} />
          </View>
        </View>
      )}

      <JoinQueueModal
        visible={showJoinModal}
        onClose={() => setShowJoinModal(false)}
        onJoin={onJoin}
        loading={joining}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 24 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  title: { fontSize: 28, fontWeight: '800', color: '#0f172a' },
  joinButton: { backgroundColor: '#3b82f6', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 8 },
  joinButtonText: { color: '#ffffff', fontWeight: '700', fontSize: 16 },
  content: { flexDirection: 'row', gap: 24 },
  leftColumn: { flex: 1, maxWidth: 400 },
  rightColumn: { flex: 1, maxWidth: 400 },
  loadingWrap: { marginTop: 80, alignItems: 'center' },
  error: { color: '#ef4444', marginBottom: 16, textAlign: 'center' },
});
