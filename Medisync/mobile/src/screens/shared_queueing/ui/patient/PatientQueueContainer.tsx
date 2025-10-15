import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Platform, Modal, TouchableOpacity, RefreshControl, Alert } from 'react-native';
import { usePatientQueue, useQueueActions } from '../../hooks/useQueue';
import { useQueueSocket } from '../../hooks/useQueueSocket';
import { UserRole } from '../../permissions';
import { useSocket } from '../../../../context/SocketContext';
import { useAuth } from '../../../../context/AuthContext';
import MyQueueCard from '../shared/MyQueueCard';
import NowServingCard from '../shared/NowServingCard';
import NextAndUpcomingCard from '../shared/NextAndUpcomingCard';
import FloatingActionButton from '../shared/FloatingActionButton';
import JoinQueueModal from '../shared/JoinQueueModal';
import QueueToast from '../shared/QueueToast';
import DoctorSelectionScreen from './DoctorSelectionScreen';
import notificationService from '../../../../services/notificationService';

interface Doctor {
  id: string;
  first_name: string;
  last_name: string;
  specialization?: string;
  roomNumber?: string;
  isAvailable?: boolean;
  waitingCount?: number;
  status?: 'Accepting' | 'Limited Slots' | 'Busy';
}

export default function PatientQueueContainer() {
  const { socket, isConnected } = useQueueSocket(UserRole.PATIENT);
  const { logout } = useAuth();
  
  // Debug socket connection
  useEffect(() => {
    console.log('PatientQueue: Socket connection status:', isConnected);
    console.log('PatientQueue: Socket object:', socket);
    if (socket) {
      console.log('PatientQueue: Socket ID:', socket.id);
    }
  }, [socket, isConnected]);

  // Initialize notification service
  useEffect(() => {
    const initializeNotifications = async () => {
      try {
        await notificationService.initialize();
        console.log('PatientQueue: Notification service initialized');
        
        // Get push token and send to backend
        const pushToken = notificationService.getPushToken();
        if (pushToken) {
          console.log('PatientQueue: Got push token:', pushToken);
          // Manually send token to backend to ensure it's registered
          await notificationService.sendTokenToBackendManually();
        } else {
          console.log('PatientQueue: No push token available');
        }
      } catch (error) {
        console.error('PatientQueue: Error initializing notification service:', error);
      }
    };
    
    initializeNotifications();
  }, []);
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [showDoctorSelection, setShowDoctorSelection] = useState(true);
  const [showMockup, setShowMockup] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
  
  const {
    status,
    loading,
    error,
    refreshQueue,
  } = usePatientQueue({}, { autoRefresh: true, refreshInterval: 15000, initialLoad: true });

  const {
    joinQueue,
    leaveQueue,
    loading: actionLoading,
  } = useQueueActions(UserRole.PATIENT);

  const [showJoinModal, setShowJoinModal] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'warning' | 'info'; visible: boolean }>({
    message: '',
    type: 'info',
    visible: false,
  });

  const isInQueue = status?.joined || false;
  
  // Debug logging
  console.log('PatientQueueContainer: Status:', status);
  console.log('PatientQueueContainer: Is in queue:', isInQueue);

  // Real-time socket listeners
  useEffect(() => {
    if (!socket || !isConnected) return;

    const handleQueueUpdate = (data: any) => {
      console.log('PatientQueue: Queue update received:', data);
      setLastUpdate(new Date());
      refreshQueue().then(() => {
        console.log('PatientQueue: Queue refreshed after update');
      }).catch((error: any) => {
        console.error('PatientQueue: Error refreshing queue:', error);
      });
    };

    const handleStatusChange = (data: any) => {
      console.log('PatientQueue: Status change received:', data);
      setLastUpdate(new Date());
      refreshQueue();
      
      // Show toast notification for status changes
      if (data.queueNumber === status?.queueNumber) {
        setToast({
          message: `Your status changed to: ${data.status}`,
          type: 'info',
          visible: true,
        });
      }
    };

    const handleCalled = (data: any) => {
      console.log('PatientQueue: Called notification received:', data);
      if (data.queueNumber === status?.queueNumber) {
        console.log('PatientQueue: Showing called toast for queue number:', data.queueNumber);
        setToast({
          message: 'You have been called! Please proceed to the consultation room.',
          type: 'success',
          visible: true,
        });
        
        // Send push notification
        notificationService.scheduleLocalNotification(
          '📞 You\'re Being Called!',
          'Please proceed to the consultation room immediately.',
          {
            type: 'queue_called',
            queueNumber: data.queueNumber,
            timestamp: new Date().toISOString()
          }
        );
      } else {
        console.log('PatientQueue: Called notification not for this patient. Expected:', status?.queueNumber, 'Received:', data.queueNumber);
      }
    };

    const handlePatientUpdated = (data: any) => {
      console.log('PatientQueue: Patient updated notification:', data);
      setLastUpdate(new Date());
      refreshQueue().then(() => {
        console.log('PatientQueue: Queue refreshed after patient update');
      }).catch((error: any) => {
        console.error('PatientQueue: Error refreshing queue after patient update:', error);
      });
    };

    const handleConsultationCompleted = (data: any) => {
      console.log('PatientQueue: Consultation completed notification:', data);
      setToast({
        message: 'Your consultation has been completed! Thank you for visiting.',
        type: 'success',
        visible: true,
      });
      
      // Send push notification
      notificationService.scheduleLocalNotification(
        '✅ Consultation Completed!',
        'Thank you for visiting. Your consultation is now complete.',
        {
          type: 'consultation_completed',
          timestamp: new Date().toISOString()
        }
      );
      
      // Refresh queue to update status
      refreshQueue().then(() => {
        console.log('PatientQueue: Queue refreshed after consultation completion');
      }).catch((error: any) => {
        console.error('PatientQueue: Error refreshing queue after consultation completion:', error);
      });
    };

    const handleRecalled = (data: any) => {
      console.log('PatientQueue: Recalled notification received:', data);
      setToast({
        message: 'You are being recalled! Please proceed to the consultation room.',
        type: 'warning',
        visible: true,
      });
      
      // Send push notification
      notificationService.scheduleLocalNotification(
        '🔁 You\'re Being Recalled!',
        'Please proceed to the consultation room immediately.',
        {
          type: 'queue_recalled',
          queueNumber: data.queueNumber,
          timestamp: new Date().toISOString()
        }
      );
    };

    const handleTestGlobal = (data: any) => {
      console.log('PatientQueue: Test global message received:', data);
    };

    // Listen for queue events
    console.log('PatientQueue: Setting up socket listeners');
    socket.on('queue:update', handleQueueUpdate);
    socket.on('queue:status:changed', handleStatusChange);
    socket.on('queue:patient:called', handleCalled);
    socket.on('queue:patient:recalled', handleRecalled);
    socket.on('queue:patient_updated', handlePatientUpdated);
    socket.on('queue:patient:consultation_completed', handleConsultationCompleted);
    socket.on('test:global', handleTestGlobal);
    console.log('PatientQueue: Socket listeners set up successfully');

    return () => {
      socket.off('queue:update', handleQueueUpdate);
      socket.off('queue:status:changed', handleStatusChange);
      socket.off('queue:patient:called', handleCalled);
      socket.off('queue:patient:recalled', handleRecalled);
      socket.off('queue:patient_updated', handlePatientUpdated);
      socket.off('queue:patient:consultation_completed', handleConsultationCompleted);
      socket.off('test:global', handleTestGlobal);
    };
  }, [socket, isConnected, refreshQueue, status?.queueNumber]);

  // Handle refresh
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshQueue();
    setLastUpdate(new Date());
    setRefreshing(false);
  }, [refreshQueue]);

  const handleDoctorSelected = (doctor: Doctor) => {
    setSelectedDoctor(doctor);
    setShowDoctorSelection(false);
  };

  const handleBackToDoctorSelection = () => {
    setSelectedDoctor(null);
    setShowDoctorSelection(true);
  };

  const handleJoinPress = () => {
    setShowJoinModal(true);
  };

  const handleJoin = async (reasonForVisit?: string) => {
    if (!selectedDoctor) return;
    
    try {
      console.log('PatientQueue: Joining queue for doctor ID:', selectedDoctor.id);
      console.log('PatientQueue: Joining queue for doctor userid:', selectedDoctor.userid);
      await joinQueue(selectedDoctor.userid, reasonForVisit);
      console.log('PatientQueue: Successfully joined queue');
      
      setShowJoinModal(false);
      
      // Wait a moment for backend to process, then refresh queue data
      console.log('PatientQueue: Waiting for backend to process...');
      await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second
      
      console.log('PatientQueue: Refreshing queue data...');
      await refreshQueue();
      setLastUpdate(new Date());
      console.log('PatientQueue: Queue data refreshed');
      console.log('PatientQueue: Status after refresh:', status);
      console.log('PatientQueue: Is in queue after refresh:', status?.joined);
      
      setToast({
        message: `Successfully joined Dr. ${selectedDoctor.firstName || selectedDoctor.first_name || selectedDoctor.firstname || ''} ${selectedDoctor.lastName || selectedDoctor.last_name || selectedDoctor.lastname || ''}'s queue!`,
        type: 'success',
        visible: true,
      });
    } catch (error: any) {
      console.error('PatientQueue: Error joining queue:', error);
      
      // Check if this is a USER_NOT_FOUND error
      if (error.code === '401' && error.details?.code === 'USER_NOT_FOUND') {
        console.log('PatientQueue: User session invalid - logging out user');
        Alert.alert(
          'Session Expired',
          'Your account is no longer valid. Please log in again.',
          [
            {
              text: 'OK',
              onPress: async () => {
                await logout();
              }
            }
          ]
        );
        return;
      }
      
      setToast({
        message: 'Failed to join queue. Please try again.',
        type: 'error',
        visible: true,
      });
    }
  };

  const handleLeave = async () => {
    // Show confirmation dialog
    Alert.alert(
      'Leave Queue',
      'Are you sure you want to leave the queue? You will lose your position and need to join again.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Leave Queue',
          style: 'destructive',
          onPress: async () => {
            try {
              await leaveQueue();
              
              // Immediately refresh queue data to show updated status
              await refreshQueue();
              setLastUpdate(new Date());
              
              setToast({
                message: 'You have left the queue.',
                type: 'info',
                visible: true,
              });
            } catch (error) {
              console.error('Leave queue error in UI:', error);
              
              // Check if the operation actually succeeded by refreshing the queue
              try {
                await refreshQueue();
                setLastUpdate(new Date());
                
                // If refresh succeeds and we're no longer in queue, show success
                if (!status?.joined) {
                  setToast({
                    message: 'You have left the queue.',
                    type: 'info',
                    visible: true,
                  });
                } else {
                  // Still in queue, show error
                  setToast({
                    message: 'Failed to leave queue. Please try again.',
                    type: 'error',
                    visible: true,
                  });
                }
              } catch (refreshError) {
                console.error('Error refreshing queue after leave attempt:', refreshError);
                setToast({
                  message: 'Failed to leave queue. Please try again.',
                  type: 'error',
                  visible: true,
                });
              }
            }
          },
        },
      ]
    );
  };

  const hideToast = () => {
    setToast(prev => ({ ...prev, visible: false }));
  };

  const containerStyle = Platform.OS === 'web' ? styles.containerWeb : styles.container;
  const scrollContentStyle = Platform.OS === 'web' ? styles.scrollContentWeb : styles.scrollContent;


  // Show doctor selection screen first
  if (showDoctorSelection) {
    return <DoctorSelectionScreen onDoctorSelected={handleDoctorSelected} />;
  }

  return (
    <View style={containerStyle}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBackToDoctorSelection} style={styles.backButton}>
          <Text style={styles.backButtonText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Queue - Dr. {selectedDoctor?.firstName || selectedDoctor?.first_name || selectedDoctor?.firstname || ''} {selectedDoctor?.lastName || selectedDoctor?.last_name || selectedDoctor?.lastname || ''}</Text>
        <TouchableOpacity onPress={() => setShowMockup(!showMockup)} style={styles.mockupButton}>
          <Text style={styles.mockupButtonText}>{showMockup ? 'Live' : 'Mock'}</Text>
        </TouchableOpacity>
      </View>
      
      <ScrollView 
        contentContainerStyle={scrollContentStyle}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#3b82f6']}
            tintColor="#3b82f6"
          />
        }
      >
        {/* Real-time Status Indicator */}
        <View style={styles.statusIndicator}>
          <View style={[styles.connectionDot, { backgroundColor: isConnected ? '#10b981' : '#ef4444' }]} />
          <Text style={styles.statusText}>
            {isConnected ? 'Live Updates' : 'Offline Mode'}
          </Text>
          <Text style={styles.lastUpdateText}>
            Last updated: {lastUpdate.toLocaleTimeString()}
          </Text>
        </View>

        {error ? <Text style={styles.error}>{error.message}</Text> : null}
        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size={Platform.OS === 'web' ? 'large' : 'small'} />
            <Text style={styles.loadingText}>Loading queue status...</Text>
          </View>
        ) : (
          <>
            {/* Individual Queue Status Cards */}
            <View style={styles.cardsSection}>
              <NowServingCard nowServing={status?.nowServing} showMockup={showMockup} />
              <NextAndUpcomingCard 
                nextPatient={status?.nextPatient} 
                upcoming={status?.upcoming} 
                showMockup={showMockup}
              />
            </View>
            
            {/* My Queue Status Card - Always show */}
            <View style={styles.cardsSection}>
              <MyQueueCard
                status={status}
                queueNumber={status?.queueNumber}
                position={status?.position}
                doctorName={selectedDoctor ? `${selectedDoctor.firstName || selectedDoctor.first_name || selectedDoctor.firstname || ''} ${selectedDoctor.lastName || selectedDoctor.last_name || selectedDoctor.lastname || ''}` : undefined}
                etaMinutes={status?.etaMinutes}
                peopleAhead={status?.peopleAhead}
                onJoinQueue={handleJoinPress}
                onLeaveQueue={handleLeave}
                showMockup={showMockup}
              />
            </View>
          </>
        )}
      </ScrollView>


        <JoinQueueModal
          visible={showJoinModal}
          onClose={() => setShowJoinModal(false)}
          onJoin={handleJoin}
          loading={actionLoading}
          userRole={UserRole.PATIENT}
          doctorName={selectedDoctor ? `Dr. ${selectedDoctor.firstName || selectedDoctor.first_name || selectedDoctor.firstname || ''} ${selectedDoctor.lastName || selectedDoctor.last_name || selectedDoctor.lastname || ''}` : ''}
          doctorSpecialization={selectedDoctor?.specialization || ''}
        />

      
      <QueueToast toast={toast} hideToast={hideToast} />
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
    paddingBottom: 120,
    paddingHorizontal: 0,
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
    paddingBottom: 120,
    paddingHorizontal: 0,
  },
  
  // Shared styles
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 16,
  },
  backButton: {
    marginRight: 12,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  backButtonText: {
    fontSize: 16,
    color: '#3b82f6',
    fontWeight: '600',
  },
  title: { 
    fontSize: 22, 
    fontWeight: '800', 
    color: '#0f172a',
    flex: 1,
  },
  loadingWrap: { 
    marginTop: 40, 
    alignItems: 'center' 
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#64748b',
    fontWeight: '500',
  },
  error: { 
    color: '#ef4444', 
    marginHorizontal: 16, 
    marginTop: 8 
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginBottom: 16,
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    marginHorizontal: 16,
  },
  connectionDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
    marginRight: 8,
  },
  lastUpdateText: {
    fontSize: 11,
    color: '#9ca3af',
  },
  emptyText: {
    fontSize: 16,
    color: '#888',
    textAlign: 'center',
    marginTop: 40,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
    marginTop: 8,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  cardsSection: {
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 16,
    letterSpacing: -0.5,
  },
  mockupButton: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  mockupButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
});

