import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Platform } from 'react-native';
import { getPatientQueueStatus, patientJoinWalkInQueue, patientLeaveQueue, fetchDoctors } from '../../../../services/patientService';
import YourQueueCard from './YourQueueCard';
import NowServingCard from './NowServingCard';
import LastCalledList from './LastCalledList';
import FloatingActionButton from './FloatingActionButton';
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

type Doctor = {
  id: string;
  first_name: string;
  last_name: string;
  specialization?: string;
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
      const data = await getPatientQueueStatus() as QueueStatus;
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
      console.log('Joining queue with doctor:', doctorUserId, 'reason:', reasonForVisit);
      await patientJoinWalkInQueue(doctorUserId, reasonForVisit);
      console.log('Successfully joined queue');
      await load();
      setShowJoinModal(false);
    } catch (e: any) {
      console.error('Failed to join queue:', e);
      const errorMessage = e?.response?.data?.message || e?.message || 'Failed to join queue';
      setError(errorMessage);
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

  const handleJoinPress = useCallback(() => {
    setShowJoinModal(true);
  }, []);

  // Platform-specific styles
  const containerStyle = Platform.OS === 'web' ? styles.containerWeb : styles.container;
  const scrollContentStyle = Platform.OS === 'web' ? styles.scrollContentWeb : styles.scrollContent;

  return (
    <View style={containerStyle}>
      <ScrollView contentContainerStyle={scrollContentStyle}>
        <Text style={styles.title}>Queue</Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size={Platform.OS === 'web' ? 'large' : 'small'} />
          </View>
        ) : (
          <>
            <YourQueueCard
              joined={status.joined}
              doctorName={status.doctorName}
              department={status.department}
              queueNumber={status.queueNumber}
              etaMinutes={status.etaMinutes}
              onLeave={onLeave}
            />
            <NowServingCard nowServing={status.nowServing} ahead={status.peopleAhead} />
            <LastCalledList items={status.lastCalled || []} />
          </>
        )}
      </ScrollView>

      {!status.joined && (
        <FloatingActionButton 
          label={joining ? 'Joining…' : 'Join Queue'} 
          onPress={handleJoinPress} 
          disabled={joining} 
        />
      )}
      {status.joined && (
        <FloatingActionButton 
          label={leaving ? 'Leaving…' : 'Leave Queue'} 
          onPress={onLeave} 
          disabled={leaving} 
          variant="secondary" 
        />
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
  // Mobile styles
  container: { 
    flex: 1, 
    backgroundColor: '#f8fafc' 
  },
  scrollContent: { 
    paddingBottom: 120 
  },
  
  // Web styles
  containerWeb: { 
    flex: 1, 
    backgroundColor: '#f8fafc',
    maxWidth: 1200,
    marginHorizontal: 'auto',
    paddingHorizontal: 20
  },
  scrollContentWeb: { 
    paddingBottom: 120
  },
  
  // Shared styles
  title: { 
    fontSize: 22, 
    fontWeight: '800', 
    color: '#0f172a', 
    marginTop: 12, 
    marginHorizontal: 16 
  },
  loadingWrap: { 
    marginTop: 40, 
    alignItems: 'center' 
  },
  error: { 
    color: '#ef4444', 
    marginHorizontal: 16, 
    marginTop: 8 
  },
});


