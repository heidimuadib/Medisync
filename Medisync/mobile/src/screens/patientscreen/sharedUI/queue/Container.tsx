import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Platform, Alert } from 'react-native';
import { getPatientQueueStatus, patientJoinWalkInQueue, patientLeaveQueue, fetchDoctors } from '../../../../services/patientService';
import { useAuth } from '../../../../context/AuthContext';
import { useSocket } from '../../../../context/SocketContext';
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
  queueType?: 'scheduled' | 'walk_in';
  reasonForVisit?: string;
};

type Doctor = {
  id: string;
  first_name: string;
  last_name: string;
  specialization?: string;
};

export default function Container() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [status, setStatus] = useState<QueueStatus>({ joined: false });
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [selectedDoctorInfo, setSelectedDoctorInfo] = useState<{name: string, department: string} | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const data = await getPatientQueueStatus() as QueueStatus;
      setStatus({
        joined: !!data?.joined,
        queueNumber: data?.queueNumber,
        doctorName: data?.doctorName || selectedDoctorInfo?.name || 'Unknown',
        department: data?.department || selectedDoctorInfo?.department || 'General Medicine',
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
    const id = setInterval(load, 10000);
    return () => clearInterval(id);
  }, [load]);

  // Socket updates for real-time queue status changes
  useEffect(() => {
    if (!socket || !user?.id) return;
    
    console.log('🔌 Patient joining personal queue room:', `queue:patient:${user.id}`);
    socket.emit('queue:patient:join', { patientUserId: user.id });
    
    const handleQueueUpdate = (data: any) => {
      console.log('📋 Patient queue update received:', data);
      
      // If we have doctor info in the socket response, update it immediately
      if (data.doctorInfo) {
        console.log('📋 Updating doctor info from socket:', data.doctorInfo);
        setStatus(prevStatus => ({
          ...prevStatus,
          doctorName: data.doctorInfo.name || prevStatus.doctorName,
          department: data.doctorInfo.department || prevStatus.department
        }));
      }
      
      // Reload queue status when we receive an update
      load();
    };

    const handlePatientCalled = (data: any) => {
      console.log('🔔 Patient called notification received:', data);
      
      // Show alert for being called
      Alert.alert(
        data.notification?.title || 'You are being called!',
        data.notification?.body || 'Please proceed to the consultation room.',
        [
          {
            text: 'OK',
            onPress: () => {
              // Reload queue status to update the UI
              load();
            }
          }
        ]
      );
      
      // Update status immediately
      if (data.queueStatus) {
        setStatus(prevStatus => ({
          ...prevStatus,
          status: data.queueStatus.status,
          nowServing: `MS-${data.queueStatus.queue_number}`
        }));
      }
    };
    
    socket.on('queue:patient_updated', handleQueueUpdate);
    socket.on('queue:patient_called', handlePatientCalled);
    
    return () => {
      console.log('🔌 Patient leaving personal queue room:', `queue:patient:${user.id}`);
      socket.emit('queue:patient:leave', { patientUserId: user.id });
      socket.off('queue:patient_updated', handleQueueUpdate);
      socket.off('queue:patient_called', handlePatientCalled);
    };
  }, [socket, user?.id, load]);

  const onJoin = useCallback(async (doctorUserId: string, reasonForVisit?: string, doctorInfo?: {name: string, department: string}) => {
    setJoining(true);
    try {
      setError(null);
      console.log('Joining queue with doctor:', doctorUserId, 'reason:', reasonForVisit, 'doctorInfo:', doctorInfo);
      
      // Store selected doctor info as fallback
      if (doctorInfo) {
        setSelectedDoctorInfo(doctorInfo);
      }
      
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
    Alert.alert(
      'Leave Queue',
      'Are you sure you want to leave the queue? You will lose your position.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Leave Queue',
          style: 'destructive',
          onPress: async () => {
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
          },
        },
      ]
    );
  }, [load]);

  const handleJoinPress = useCallback(() => {
    setShowJoinModal(true);
  }, []);

  // Platform-specific styles
  const containerStyle = Platform.OS === 'web' ? styles.containerWeb : styles.container;
  const scrollContentStyle = Platform.OS === 'web' ? styles.scrollContentWeb : styles.scrollContent;

  // Check if patient is next in line
  const isNext = status.peopleAhead === 0 && status.joined;

  return (
    <View style={containerStyle}>
      <ScrollView contentContainerStyle={scrollContentStyle}>
        <Text style={styles.title}>Queue</Text>
        
        {/* Next in Line Notification */}
        {isNext && (
          <View style={styles.nextNotification}>
            <Text style={styles.nextNotificationText}>🎉 You're Next!</Text>
            <Text style={styles.nextNotificationSubtext}>Please be ready for your consultation</Text>
          </View>
        )}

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
              peopleAhead={status.peopleAhead}
              queueType={status.queueType}
              reasonForVisit={status.reasonForVisit}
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
  nextNotification: {
    backgroundColor: '#dcfce7',
    borderColor: '#22c55e',
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    marginTop: 12,
    alignItems: 'center',
  },
  nextNotificationText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#166534',
    marginBottom: 4,
  },
  nextNotificationSubtext: {
    fontSize: 14,
    color: '#15803d',
    textAlign: 'center',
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


