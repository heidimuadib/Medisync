import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Platform, Modal, TouchableOpacity, RefreshControl, Alert, StatusBar } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePatientQueue, useQueueActions } from '../../hooks/useQueue';
import { usePatient } from '../../../../context/PatientContext';
import { useQueueSocket } from '../../hooks/useQueueSocket';
import { UserRole } from '../../permissions';
import { useSocket } from '../../../../context/SocketContext';
import { useAuth } from '../../../../context/AuthContext';
import { queueService, getDoctorQueueForPatients } from '../../services/queue.service';
import MyQueueCard from '../shared/MyQueueCard';
import NowServingCard from '../shared/NowServingCard';
import NextAndUpcomingCard from '../shared/NextAndUpcomingPublicCard';
import FloatingActionButton from '../shared/FloatingActionButton';
import JoinQueueModal from '../shared/JoinQueueModal';
import QueueToast from '../shared/QueueToast';
import DoctorSelectionScreen from './DoctorSelectionScreen';
import ProfileCompletionModal from '../../../patientscreen/sharedUI/dashboard/mobileUI/ProfileCompletionModal';
import PatientSelectorModal from '../../../sharedprofile/PatientSelectorModal';
import notificationService from '../../../../services/notificationService';
import axios from 'axios';
import { getApiUrl } from '../../../../utils/networkConfig';
import { secureStorage } from '../../../../utils/secureStorage';

interface Doctor {
  id: string;
  userid?: string;
  doctorId?: string;
  firstName?: string;
  lastName?: string;
  first_name?: string;
  last_name?: string;
  firstname?: string;
  lastname?: string;
  specialization?: string;
  roomNumber?: string;
  isAvailable?: boolean;
  waitingCount?: number;
  status?: 'Accepting' | 'Limited Slots' | 'Busy';
}

export default function PatientQueueContainer() {
  // Get safe area insets and lock them on first render to prevent recalculation
  const insets = useSafeAreaInsets();
  const insetsRef = useRef<{ top: number; bottom: number } | null>(null);
  
  if (!insetsRef.current) {
    insetsRef.current = { top: insets.top, bottom: insets.bottom };
  }
  
  const topInset = insetsRef.current.top;
  const bottomInset = insetsRef.current.bottom;
  
  const { socket, isConnected } = useQueueSocket(UserRole.PATIENT);
  const { logout } = useAuth();
  const { patients, hasMultiplePatients } = usePatient();
  
  // Initial notification service
  useEffect(() => {
    const initializeNotifications = async () => {
      try {
        await notificationService.initialize();
        const pushToken = notificationService.getPushToken();
        if (pushToken) {
          await notificationService.sendTokenToBackendManually();
        }
      } catch (error) {}
    };
    initializeNotifications();
  }, []);
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [showDoctorSelection, setShowDoctorSelection] = useState(true);
  const [showMockup, setShowMockup] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
  const [pendingAction, setPendingAction] = useState<'join' | 'leave' | null>(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showPatientSelector, setShowPatientSelector] = useState(false);
  const [selectedPatientForQueue, setSelectedPatientForQueue] = useState<any>(null);
  const [forceRefresh, setForceRefresh] = useState(0);
  const [localQueueStatus, setLocalQueueStatus] = useState<any>(null);
  const [hasLeftQueue, setHasLeftQueue] = useState(false);
  
  const {
    status,
    loading,
    error,
    refreshQueue,
  } = usePatientQueue({}, { autoRefresh: false, initialLoad: true, pendingAction });

  // Use local status override if available, otherwise use hook status
  // But if we've left the queue, always show as not joined until server confirms
  const effectiveStatus = hasLeftQueue ? { joined: false, message: 'Left queue successfully' } : (localQueueStatus || status);

  // Safe ref to always call the latest refreshQueue without re-subscribing listeners
  const refreshQueueRef = useRef<any>(() => Promise.resolve());
  useEffect(() => { refreshQueueRef.current = refreshQueue; }, [refreshQueue]);
  // Track latest queueNumber and selection flags to avoid effect thrash
  const statusQueueNumberRef = useRef<string | undefined>(undefined);
  useEffect(()=>{ statusQueueNumberRef.current = status?.queueNumber; },[status?.queueNumber]);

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
  // Determine if the patient is in the queue for the currently selected doctor
  const statusDoctorUserId = (status as any)?.doctorUserId || status?.doctor?.userId || (status as any)?.doctor?.userid || status?.doctorId;
  const statusDoctorInternalId = (status as any)?.doctor_id || (status as any)?.doctorId || status?.doctor?.id;
  const selectedDoctorUserId = (selectedDoctor as any)?.userid || (selectedDoctor as any)?.userId || selectedDoctor?.id;
  const selectedDoctorInternalId = (selectedDoctor as any)?.doctorId || (selectedDoctor as any)?.doctor_id || selectedDoctor?.id;
  const isInSelectedDoctorQueue = !!(
    isInQueue && (
      (statusDoctorUserId && selectedDoctorUserId && String(statusDoctorUserId) === String(selectedDoctorUserId)) ||
      (statusDoctorInternalId && selectedDoctorInternalId && String(statusDoctorInternalId) === String(selectedDoctorInternalId))
    )
  );
  const [publicNext, setPublicNext] = useState<{ queueNumber: number } | null>(null);
  const [publicUpcoming, setPublicUpcoming] = useState<Array<{ queueNumber: number }>>([]);
  
  // When not joined, fetch doctor's public queue and derive next/upcoming
  const loadPublicQueue = useCallback(async () => {
    try {
      // Determine the appropriate identifier for the backend endpoint which expects q.doctor_id
      const doctorInternalId = (selectedDoctor as any)?.doctorId || (selectedDoctor as any)?.doctor_id;
      const doctorUserId = (selectedDoctor as any)?.userid || (selectedDoctor as any)?.userId;
      // Prefer doctor userId first (room/REST commonly keyed by user_id), then internal id, then fallback id
      const candidateIds = [
        doctorUserId,
        doctorInternalId,
        selectedDoctor?.id,
      ].filter(Boolean) as string[];

      if (candidateIds.length === 0) return;

      let queue: any[] = [];
      let apiNext: any = null;
      let apiUpcoming: any[] = [];
      let lastError: any = null;
      for (const candidate of candidateIds) {
        try {
          const resp = await getDoctorQueueForPatients(String(candidate));
          if (resp && Array.isArray(resp.queue)) {
            queue = resp.queue;
            apiNext = resp.next ?? null;
            apiUpcoming = resp.upcoming ?? [];
            if (queue.length > 0 || apiNext || (apiUpcoming && apiUpcoming.length>0)) break; // prefer first non-empty or with next/upcoming
          }
        } catch (err) {
          lastError = err;
          // try next candidate id
        }
      }

      if (apiNext || (apiUpcoming && apiUpcoming.length>0)) {
        setPublicNext(apiNext ? { queueNumber: apiNext.queueNumber } : null);
        setPublicUpcoming((apiUpcoming || []).map((p:any)=>({ queueNumber: p.queueNumber })));
      } else {
        const firstNonServing = queue?.find((p:any) => p.status !== 'SERVING');
        const upcoming = (queue || [])
          .filter((p:any) => p.status !== 'SERVING' && p.id !== firstNonServing?.id)
          .map((p:any) => ({ queueNumber: p.queueNumber }));
        setPublicNext(firstNonServing ? { queueNumber: firstNonServing.queueNumber } : null);
        setPublicUpcoming(upcoming);
      }
    } catch (e) {
      // ignore
    }
  }, [selectedDoctor?.id, (selectedDoctor as any)?.userid, (selectedDoctor as any)?.doctorId, (selectedDoctor as any)?.doctor_id]);

  useEffect(() => {
    if (!isInSelectedDoctorQueue) {
      loadPublicQueue();
    } else {
      setPublicNext(null);
      setPublicUpcoming([]);
    }
  }, [isInSelectedDoctorQueue, loadPublicQueue]);

  // Socket room management for doctor-specific queue updates (stable, no thrash)
  const currentRoomRef = useRef<string | null>(null);
  const isInSelectedDoctorQueueRef = useRef<boolean>(false);
  useEffect(()=>{ isInSelectedDoctorQueueRef.current = !!(isInSelectedDoctorQueue); },[isInSelectedDoctorQueue]);
  useEffect(() => {
    if (!socket || !isConnected) return;
    if (!selectedDoctor?.id) return;

    const doctorUserId = String((selectedDoctor as any).userid || selectedDoctor.id);
    const roomQueueDoctor = `queue:doctor:${doctorUserId}`;
    const roomDoctor = `doctor:${doctorUserId}`;
    if (currentRoomRef.current !== doctorUserId) {
      if (currentRoomRef.current) {
        const prevDoctorId = currentRoomRef.current;
        // Backend expects generic leave with room name
        socket.emit('leave', { room: `queue:doctor:${prevDoctorId}` });
        socket.emit('leave', { room: `doctor:${prevDoctorId}` });
        // Legacy compatibility
        socket.emit('queue:leave', { doctorId: prevDoctorId });
      }
      // Join both current and legacy room names to match backend broadcasters
      socket.emit('join', { room: roomQueueDoctor });
      socket.emit('join', { room: roomDoctor });
      // Legacy compatibility
      socket.emit('queue:join', { doctorId: doctorUserId });
      currentRoomRef.current = doctorUserId;
    }

    const handleDoctorQueueUpdate = (data: any) => {
      (refreshQueueRef.current || refreshQueue)()
        .then(() => {})
        .catch((error: any) => {});
    };

    // Listen to all possible doctor room update events
    socket.on('queue:status_update', handleDoctorQueueUpdate);
    socket.on('queue:updated', handleDoctorQueueUpdate);
    socket.on('queue:update', handleDoctorQueueUpdate);
    // Also refresh public view if not joined
    const handleAnyUpdate = (data:any) => { if (!isInSelectedDoctorQueueRef.current) loadPublicQueue(); };
    socket.on('queue:status_update', handleAnyUpdate);
    socket.on('queue:updated', handleAnyUpdate);
    socket.on('queue:update', handleAnyUpdate);
    socket.on('queue:patient_joined', handleAnyUpdate);
    socket.on('queue:patient:joined', handleAnyUpdate);

    return () => {
      socket.off('queue:status_update', handleDoctorQueueUpdate);
      socket.off('queue:updated', handleDoctorQueueUpdate);
      socket.off('queue:update', handleDoctorQueueUpdate);
      socket.off('queue:status_update', handleAnyUpdate);
      socket.off('queue:updated', handleAnyUpdate);
      socket.off('queue:update', handleAnyUpdate);
      socket.off('queue:patient_joined', handleAnyUpdate);
      socket.off('queue:patient:joined', handleAnyUpdate);
    };
  }, [socket, isConnected, selectedDoctor?.id, (selectedDoctor as any)?.userid, (selectedDoctor as any)?.doctorId, loadPublicQueue]);

  // Handle refresh
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshQueue();
    setLastUpdate(new Date());
    setRefreshing(false);
  }, [refreshQueue]);

  // Robust polling function to retry queue status after join/leave operations
  const robustRefreshQueue = useCallback(async (action: 'join' | 'leave', maxRetries = 3) => {
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      
      // Wait a bit between attempts (except first)
      if (attempt > 1) {
        await new Promise(resolve => setTimeout(resolve, 300 * attempt)); // Increasing delay
      }
      
      await refreshQueue();
      setLastUpdate(new Date());
      
      // Wait a moment for state to update, then check the fresh status
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Get fresh status by calling the queue service directly
      try {
        const freshStatus = await queueService.getPatientQueueStatus();
        
        if (action === 'join' && freshStatus?.joined) {
          setPendingAction(null);
          return true;
        } else if (action === 'leave' && !freshStatus?.joined) {
          setPendingAction(null);
          return true;
        }
        
      } catch (error) {
      }
    }
    
    setPendingAction(null);
    return false;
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
    // Check if user has multiple patients (including dependents)
    if (hasMultiplePatients()) {
      setShowPatientSelector(true);
    } else {
      setShowJoinModal(true);
    }
  };

  const handlePatientSelect = (patient: any) => {
    setSelectedPatientForQueue(patient);
    setShowPatientSelector(false);
    setShowJoinModal(true);
  };

  const joinedDoctorIdRef = useRef<string|null>(null);

  const handleJoin = async (reasonForVisit?: string, patientId?: string) => {
    if (!selectedDoctor) return;
    
    // Use selected patient ID if provided, otherwise use primary patient
    const targetPatientId = patientId || patients.find(p => p.relationship_to_user === 'SELF')?.id;
    
    // Real-time profile_completed check (the only place for queue join gating!)
    try {
      const token = await secureStorage.getItem('access_token');
      const { data } = await axios.get(getApiUrl('/auth/me'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!data?.profile_completed) {
        setShowProfileModal(true);
        return;
      }
    } catch (err) {
      setShowProfileModal(true);
      return;
    }
    setPendingAction('join');
    
    try {
      const res = await joinQueue(selectedDoctor.userid || selectedDoctor.id, reasonForVisit, targetPatientId);
      
      // Prefer doctor id from selectedDoctor or status.
      const docId = String((selectedDoctor as any).userid || selectedDoctor.doctorId || selectedDoctor.id);
      if (docId && socket) {
        // Join rooms after API success to ensure we receive targeted updates
        socket.emit('join', { room: `queue:doctor:${docId}` });
        socket.emit('join', { room: `doctor:${docId}` });
        // Legacy compatibility
        socket.emit('queue:join', { doctorId: docId });
        joinedDoctorIdRef.current = docId;
      }
      setShowJoinModal(false);
      
      // Use robust polling to confirm join status
      const joinConfirmed = await robustRefreshQueue('join', 3);
      
      if (joinConfirmed) {
        setToast({
          message: `Successfully joined Dr. ${selectedDoctor.firstName || selectedDoctor.first_name || selectedDoctor.firstname || ''} ${selectedDoctor.lastName || selectedDoctor.last_name || selectedDoctor.lastname || ''}'s queue!`,
          type: 'success',
          visible: true,
        });
        // Reset the left queue flag since we've joined again
        setHasLeftQueue(false);
      } else {
        setToast({
          message: 'Joined queue but status confirmation failed. Please refresh to see current status.',
          type: 'warning',
          visible: true,
        });
      }
    } catch (error: any) {
      setPendingAction(null);
      
      // Check if this is a USER_NOT_FOUND error
      if (error.code === '401' && error.details?.code === 'USER_NOT_FOUND') {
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
            setPendingAction('leave');
            
            try {
              await leaveQueue();
              
              const docId = String((joinedDoctorIdRef.current) || (status as any).doctorUserId || status.doctorId || status?.doctor?.id || '');
              if (docId && socket) {
                socket.emit('leave', { room: `queue:doctor:${docId}` });
                socket.emit('leave', { room: `doctor:${docId}` });
                // Legacy compatibility
                socket.emit('queue:leave', { doctorId: docId });
                joinedDoctorIdRef.current = null;
              }

              // Use robust polling to confirm leave status
              const leaveConfirmed = await robustRefreshQueue('leave', 3);
              
              if (leaveConfirmed) {
                setToast({
                  message: 'You have left the queue.',
                  type: 'info',
                  visible: true,
                });
                // Set persistent flag that we've left the queue
                setHasLeftQueue(true);
                // Force multiple refreshes to ensure UI updates
                await refreshQueue();
                await refreshQueue();
                setLastUpdate(new Date());
                setForceRefresh(prev => prev + 1);
              } else {
                setToast({
                  message: 'Left queue but status confirmation failed. Please refresh to see current status.',
                  type: 'warning',
                  visible: true,
                });
                // Still try to refresh to get the latest state
                await refreshQueue();
                await refreshQueue();
                setLastUpdate(new Date());
                setForceRefresh(prev => prev + 1);
              }
            } catch (error) {
              setPendingAction(null);
              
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
    return <DoctorSelectionScreen onDoctorSelected={handleDoctorSelected as (doctor: any) => void} />;
  }
  
  return (
    <View 
      style={[
        containerStyle,
        {
          paddingTop: topInset,
          paddingBottom: bottomInset,
        }
      ]}
    >
      <StatusBar barStyle="dark-content" />
      <View style={styles.contentWrapper}>
        <View style={styles.header} collapsable={false}>
          <TouchableOpacity onPress={handleBackToDoctorSelection} style={styles.backButton}>
            <Text style={styles.backButtonText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.title} numberOfLines={1} ellipsizeMode="tail">
            Queue - Dr. {(selectedDoctor?.firstName || selectedDoctor?.first_name || selectedDoctor?.firstname || '')} {(selectedDoctor?.lastName || selectedDoctor?.last_name || selectedDoctor?.lastname || '')}
          </Text>
        </View>
      
        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={scrollContentStyle}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={['#3b82f6']}
              tintColor="#3b82f6"
            />
          }
          showsVerticalScrollIndicator={true}
          keyboardShouldPersistTaps="handled"
          scrollEventThrottle={16}
          removeClippedSubviews={true}
          nestedScrollEnabled={false}
          bounces={true}
        >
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
              <NowServingCard nowServing={status?.nowServing} />
              <NextAndUpcomingCard doctorId={String((selectedDoctor as any)?.userid || (selectedDoctor as any)?.userId || (selectedDoctor as any)?.doctorId || selectedDoctor?.id)} />
            </View>
            
            {/* My Queue Status Card - Always show */}
            <View style={styles.cardsSection}>
              <MyQueueCard
                status={effectiveStatus}
                queueNumber={effectiveStatus?.queueNumber}
                position={effectiveStatus?.position}
                doctorName={selectedDoctor ? (() => {
                  const firstName = selectedDoctor.firstName || selectedDoctor.first_name || selectedDoctor.firstname || '';
                  const lastName = selectedDoctor.lastName || selectedDoctor.last_name || selectedDoctor.lastname || '';
                  return `${firstName} ${lastName}`.trim() || 'Unknown Doctor';
                })() : undefined}
                etaMinutes={effectiveStatus?.etaMinutes}
                peopleAhead={effectiveStatus?.peopleAhead}
                patient={effectiveStatus?.patient}
                onJoinQueue={handleJoinPress}
                onLeaveQueue={handleLeave}
              />
            </View>
          </>
        )}
        </ScrollView>
      </View>

        <JoinQueueModal
          visible={showJoinModal}
          onClose={() => setShowJoinModal(false)}
          onJoin={(reason) => handleJoin(reason, selectedPatientForQueue?.id)}
          loading={actionLoading}
          userRole={UserRole.PATIENT}
          doctorName={selectedDoctor ? (() => {
            const firstName = selectedDoctor.firstName || selectedDoctor.first_name || selectedDoctor.firstname || '';
            const lastName = selectedDoctor.lastName || selectedDoctor.last_name || selectedDoctor.lastname || '';
            return `${firstName} ${lastName}`.trim() || 'Unknown Doctor';
          })() : ''}
          doctorSpecialization={selectedDoctor?.specialization || ''}
        />

        <PatientSelectorModal
          visible={showPatientSelector}
          onClose={() => setShowPatientSelector(false)}
          onSelectPatient={handlePatientSelect}
          title="Join Queue"
          subtitle="Choose which patient to join the queue"
        />

        {/* Profile Completion Modal */}
        <ProfileCompletionModal
          visible={showProfileModal}
          onClose={() => setShowProfileModal(false)}
          actionType="queue"
          onCompleteProfile={() => {}} 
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
  contentWrapper: {
    flex: 1,
    minHeight: 0,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: { 
    paddingBottom: 20,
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
    paddingBottom: 40,
    paddingHorizontal: 0,
  },
  
  // Shared styles
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 2,
    paddingBottom: 8,
    minHeight: 50, // Stable header height to prevent shaking
    backgroundColor: '#f8fafc', // Ensure consistent background
  },
  backButton: {
    marginRight: 8,
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  backButtonText: {
    fontSize: 16,
    color: '#3B82F6',
    fontWeight: '600',
  },
  title: { 
    fontSize: 22, 
    fontWeight: '800', 
    color: '#0F172A',
    flex: 1,
  },
  loadingWrap: { 
    marginTop: 40, 
    alignItems: 'center' 
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
  },
  error: { 
    color: '#EF4444', 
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
    paddingHorizontal: 4,
    marginBottom: 6,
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

