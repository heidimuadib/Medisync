import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Platform, Alert, Modal, TouchableOpacity } from 'react-native';
import { getPatientQueueStatus, patientJoinWalkInQueue, patientLeaveQueue, fetchDoctors, fetchPatientWalkInHistory } from '../../../../services/patientService';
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
  const [status, setStatus] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [selectedDoctor, setSelectedDoctor] = useState<string>('');
  const [showJoinModal, setShowJoinModal] = useState(false);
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
    const id = setInterval(load, 10000);
    return () => clearInterval(id);
  }, [load]);

  // Socket updates for real-time queue status changes
  useEffect(() => {
    if (!socket || !user?.id) return;
    
    console.log('🔌 Patient joining personal queue room:', `queue:patient:${user.id}`);
    socket.emit('queue:patient:join', { patientUserId: user.id });
    
    // Join notification room for real-time notifications
    console.log('🔔 Patient joining notifications room:', `notifications:${user.id}`);
    socket.emit('notifications:join', { userId: user.id });
    
    const handleQueueUpdate = (data: any) => {
      console.log('📋 Patient queue update received:', data);
      
      // If we have doctor info in the socket response, update it immediately
      if (data.doctorInfo) {
        console.log('📋 Updating doctor info from socket:', data.doctorInfo);
        setStatus((prevStatus: any) => ({
          ...prevStatus,
          doctorName: data?.doctorName || selectedDoctorInfo?.name || 'Unknown',
          department: data?.department || selectedDoctorInfo?.department || 'General Medicine',
        }));
      }
      
      // Reload queue status when we receive an update
      load();
    };

    // Listen for queue call notifications
    const handlePatientCalled = (data: any) => {
      console.log('Patient called:', data);
      const message = data.message || 'Dr. is ready to see you. Please proceed to the consultation room.';
      
      if (Platform.OS === 'web') {
        alert(`You are being called!\n\n${message}`);
        load();
      } else {
        Alert.alert(
          'You are being called!',
          message,
          [{ text: 'OK', onPress: () => load() }]
        );
      }
    };

    // Listen for patient finished notifications
    const handlePatientFinished = (data: any) => {
      console.log('Patient finished:', data);
      const message = data.message || 'Your consultation has been completed. Thank you for visiting!';
      
      if (Platform.OS === 'web') {
        alert(`Consultation Completed!\n\n${message}`);
        load();
      } else {
        Alert.alert(
          'Consultation Completed!',
          message,
          [{ text: 'OK', onPress: () => load() }]
        );
      }
    };

    socket.on('queue:patient_updated', handleQueueUpdate);
    socket.on('queue:patient_called', handlePatientCalled);
    socket.on('queue:patient_finished', handlePatientFinished);

    return () => {
      socket.emit('queue:patient:leave', { patientUserId: user.id });
      socket.emit('notifications:leave', { userId: user.id });
      socket.off('queue:patient_updated', handleQueueUpdate);
      socket.off('queue:patient_called', handlePatientCalled);
      socket.off('queue:patient_finished', handlePatientFinished);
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
    const message = 'Are you sure you want to leave the queue? You will lose your position.';
    
    if (Platform.OS === 'web') {
      const confirmed = window.confirm(message);
      if (confirmed) {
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
      }
    } else {
      Alert.alert(
        'Leave Queue',
        message,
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
    }
  }, [load]);

  const handleJoinPress = useCallback(() => {
    setShowJoinModal(true);
  }, []);

  // Platform-specific styles
  const containerStyle = Platform.OS === 'web' ? styles.containerWeb : styles.container;
  const scrollContentStyle = Platform.OS === 'web' ? styles.scrollContentWeb : styles.scrollContent;

  // Check if patient is next in line
  const isNext = status && status.peopleAhead === 0 && status.joined;

  return (
    <View style={containerStyle}>
      {/* Header with See History button */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginHorizontal: 16, marginTop: 12 }}>
        <Text style={styles.title}>Queue</Text>
        <TouchableOpacity
          onPress={() => {
            setShowHistory(true);
            loadHistory();
          }}
          style={{ padding: 8 }}
        >
          <Text style={{ color: '#2563eb', fontWeight: 'bold', fontSize: 16 }}>See History</Text>
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={scrollContentStyle}>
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
          status ? (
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
          ) : (
            <Text style={styles.emptyText}>You are not currently in a queue.</Text>
          )
        )}
      </ScrollView>

      {/* Join Queue button at the bottom if not joined */}
      {!status?.joined && (
        <FloatingActionButton 
          label={joining ? 'Joining…' : 'Join Queue'} 
          onPress={handleJoinPress} 
          disabled={joining} 
        />
      )}
      {status?.joined && (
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

      {/* History Modal */}
      <Modal
        visible={showHistory}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowHistory(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Walk-in History</Text>
              <TouchableOpacity onPress={() => setShowHistory(false)}>
                <Text style={styles.closeButton}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.historyList}>
              {historyLoading ? (
                <View style={styles.loadingWrap}>
                  <ActivityIndicator size="small" />
                  <Text style={styles.loadingText}>Loading history...</Text>
                </View>
              ) : history.length === 0 ? (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyText}>No walk-in history found</Text>
                </View>
              ) : (
                history.map((item, index) => (
                  <View key={index} style={styles.historyItem}>
                    <Text style={styles.historyDate}>
                      {new Date(item.queue_date).toLocaleDateString()}
                    </Text>
                    <Text style={styles.historyDoctor}>
                      Dr. {item.doctor_first_name} {item.doctor_last_name} - {item.specialization}
                    </Text>
                    <Text style={styles.historyQueue}>Queue #MS-{item.queue_number}</Text>
                    <Text style={styles.historyStatus}>Status: {item.status}</Text>
                    {item.reason_for_visit && (
                      <Text style={styles.historyReason}>Reason: {item.reason_for_visit}</Text>
                    )}
                  </View>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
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
  // Modal styles
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 20,
    width: '90%',
    maxWidth: 500,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  closeButton: {
    fontSize: 24,
    color: '#666',
  },
  historyList: {
    maxHeight: '70%', // Adjust as needed
  },
  historyItem: {
    backgroundColor: '#f0f9eb',
    borderRadius: 8,
    padding: 15,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e2f1df',
  },
  historyDate: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  historyDoctor: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1a5637',
    marginBottom: 3,
  },
  historyQueue: {
    fontSize: 14,
    color: '#4a90e2',
    marginBottom: 3,
  },
  historyStatus: {
    fontSize: 14,
    color: '#27ae60',
    fontWeight: 'bold',
    marginBottom: 3,
  },
  historyReason: {
    fontSize: 14,
    color: '#e74c3c',
    fontStyle: 'italic',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  emptyText: {
    fontSize: 16,
    color: '#888',
    textAlign: 'center',
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
  },
});


