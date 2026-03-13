import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Platform, Modal, TouchableOpacity, RefreshControl, Alert, StatusBar } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft } from 'lucide-react-native';
import { usePatientQueue, useQueueActions } from '../../hooks/useQueue';
import { usePatient } from '../../../../context/PatientContext';
import { useQueueSocket } from '../../hooks/useQueueSocket';
import { UserRole } from '../../permissions';
import { useSocket } from '../../../../context/SocketContext';
import { useAuth } from '../../../../context/AuthContext';
import { queueService, getDoctorQueueForPatients, joinWalkInQueueAsStaff } from '../../services/queue.service';
import MyQueueCard from '../shared/MyQueueCard';
import NowServingCard from '../shared/NowServingCard';
import NextAndUpcomingPublicCard, { prefetchQueueData } from '../shared/NextAndUpcomingPublicCard';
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
import DoctorProfile from '../../../shared_appointments/ui/patient/DoctorProfile';
import { useDoctorDetails } from '../../../shared_appointments/hooks/useDoctorDetails';
import { prefetchDoctorSchedule } from '../../../shared_appointments/hooks/useDoctorScheduleQuery';
import dayjs from 'dayjs';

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

interface PatientQueueContainerProps {
  preselectedDoctor?: Doctor;
  patientInfo?: {
    email: string;
    target: 'SELF' | 'DEPENDENT';
    firstName?: string;
    middleName?: string;
    lastName?: string;
    phone?: string;
    gender?: string;
    dateOfBirth?: string;
    address?: string;
    dependentId?: string | null;
    dependentInfo?: {
      firstName: string;
      middleName?: string;
      lastName: string;
      phone?: string;
      gender?: string;
      dateOfBirth?: string;
      address?: string;
      relationship: string;
    } | null;
  };
  isStaffMode?: boolean;
  onClose?: () => void;
}

export default function PatientQueueContainer({ preselectedDoctor, patientInfo, isStaffMode = false, onClose }: PatientQueueContainerProps = {}) {
  // Get safe area insets and lock them on first render to prevent recalculation
  const insets = useSafeAreaInsets();
  const insetsRef = useRef<{ top: number; bottom: number } | null>(null);
  let navigation: any = null;
  try {
    navigation = useNavigation();
  } catch (err) {
    // On web, this component may render outside a NavigationContainer; fall back to null navigation
    navigation = null;
  }

  if (!insetsRef.current) {
    insetsRef.current = { top: insets.top, bottom: insets.bottom };
  }

  const topInset = insetsRef.current.top;
  const bottomInset = insetsRef.current.bottom;

  const { socket, isConnected } = useQueueSocket(UserRole.PATIENT);
  const { logout } = useAuth();
  const { patients, hasMultiplePatients } = usePatient();
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => { isMounted.current = false; };
  }, []);

  // Initial notification service
  useEffect(() => {
    const initializeNotifications = async () => {
      try {
        await notificationService.initialize();
        const pushToken = notificationService.getPushToken();
        if (pushToken) {
          await notificationService.sendTokenToBackendManually();
        }
      } catch (error) { }
    };
    initializeNotifications();
  }, []);
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(preselectedDoctor || null);
  const [showDoctorSelection, setShowDoctorSelection] = useState(!preselectedDoctor);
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
  const [viewingDoctor, setViewingDoctor] = useState<any>(null);

  // Doctor details for viewing doctor profile (reuses appointment module's hook)
  const { doctor: viewingDocDetail, loading: viewingDocLoading, scheduleBlocks: viewingDocSchedule } = useDoctorDetails(
    viewingDoctor ? (viewingDoctor.userid || viewingDoctor.userId || viewingDoctor.id) : undefined,
    viewingDoctor || null
  );

  const joinedDoctorIdRef = useRef<string | null>(null);

  const {
    status,
    loading,
    error,
    refreshQueue,
  } = usePatientQueue(({} as any), { autoRefresh: false, initialLoad: true, pendingAction });

  const isInQueue = status?.joined || false;
  // Determine if the patient is in the queue for the currently selected doctor
  const statusDoctorUserId = (status as any)?.doctorUserId || status?.doctor?.userId || (status as any)?.doctor?.userid || status?.doctorId;
  const statusDoctorInternalId = (status as any)?.doctor_id || (status as any)?.doctorId || status?.doctor?.id;
  const selectedDoctorUserId = (selectedDoctor as any)?.userid || (selectedDoctor as any)?.userId || selectedDoctor?.id;
  const selectedDoctorInternalId = (selectedDoctor as any)?.doctorId || (selectedDoctor as any)?.doctor_id || selectedDoctor?.id;

  const isInSelectedDoctorQueue = !!(
    isInQueue && (
      (statusDoctorUserId && selectedDoctorUserId && String(statusDoctorUserId) === String(selectedDoctorUserId)) ||
      (statusDoctorInternalId && selectedDoctorInternalId && String(statusDoctorInternalId) === String(selectedDoctorInternalId)) ||
      // Fallback: check if we just joined this doctor locally
      (joinedDoctorIdRef.current && (
        String(joinedDoctorIdRef.current) === String(selectedDoctorUserId) ||
        String(joinedDoctorIdRef.current) === String(selectedDoctorInternalId)
      ))
    )
  );

  // Check if patient is queued with a different doctor
  const isQueuedWithOtherDoctor = isInQueue && !isInSelectedDoctorQueue;
  const otherDoctorName = isQueuedWithOtherDoctor
    ? `${status?.doctor?.firstName || ''} ${status?.doctor?.lastName || ''}`.trim() || 'another doctor'
    : undefined;

  // Use local status override if available, otherwise use hook status
  // But if we've left the queue, always show as not joined until server confirms
  // If queued with other doctor, show as not joined for THIS doctor (so card shows "Ready to Join" state)
  const baseStatus = (localQueueStatus || status || {}) as any;
  const effectiveStatus = hasLeftQueue
    ? { joined: false, status: baseStatus?.status, message: 'Left queue successfully' }
    : (isQueuedWithOtherDoctor ? { joined: false, status: baseStatus?.status } : baseStatus);

  // Safe ref to always call the latest refreshQueue without re-subscribing listeners
  const refreshQueueRef = useRef<any>(() => Promise.resolve());
  useEffect(() => { refreshQueueRef.current = refreshQueue; }, [refreshQueue]);
  // Track latest queueNumber and selection flags to avoid effect thrash
  const statusQueueNumberRef = useRef<string | undefined>(undefined);
  useEffect(() => { statusQueueNumberRef.current = status?.queueNumber; }, [status?.queueNumber]);

  const {
    joinQueue,
    leaveQueue,
    loading: actionLoading,
  } = useQueueActions(UserRole.PATIENT);

  const [showJoinModal, setShowJoinModal] = useState(false);
  const [showQueueClosedModal, setShowQueueClosedModal] = useState(false);
  const [queueClosedMessage, setQueueClosedMessage] = useState('');
  const [showLeaveConfirmModal, setShowLeaveConfirmModal] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'warning' | 'info'; visible: boolean }>({
    message: '',
    type: 'info',
    visible: false,
  });

  const [publicNext, setPublicNext] = useState<{ queueNumber: number } | null>(null);
  const [publicUpcoming, setPublicUpcoming] = useState<Array<{ queueNumber: number }>>([]);
  const [publicServing, setPublicServing] = useState<number | null>(null);

  // When not joined, fetch doctor's public queue and derive next/upcoming
  const loadPublicQueue = useCallback(async () => {
    try {
      const docId = String((selectedDoctor as any)?.userid || (selectedDoctor as any)?.userId || (selectedDoctor as any)?.doctorId || selectedDoctor?.id);
      if (docId && docId !== 'undefined') {
        const resp = await queueService.getDoctorQueueForPatients(docId);
        const serving = resp.queue?.find(p => p.status === 'SERVING');
        setPublicServing(serving ? Number(serving.queueNumber) : null);
      }
    } catch (e) { }
    setLastUpdate(new Date());
  }, [selectedDoctor]);

  useEffect(() => {
    if (!isInSelectedDoctorQueue && selectedDoctor) {
      loadPublicQueue();
    }
  }, [isInSelectedDoctorQueue, loadPublicQueue, selectedDoctor]);

  // Socket room management
  const currentRoomRef = useRef<string | null>(null);
  const isInSelectedDoctorQueueRef = useRef<boolean>(false);
  useEffect(() => { isInSelectedDoctorQueueRef.current = !!(isInSelectedDoctorQueue); }, [isInSelectedDoctorQueue]);
  useEffect(() => {
    if (!socket || !isConnected) return;
    if (!selectedDoctor?.id) return;

    const doctorUserId = String((selectedDoctor as any).userid || selectedDoctor.id);
    const roomQueueDoctor = `queue:doctor:${doctorUserId}`;
    const roomDoctor = `doctor:${doctorUserId}`;
    if (currentRoomRef.current !== doctorUserId) {
      if (currentRoomRef.current) {
        const prevDoctorId = currentRoomRef.current;
        socket.emit('leave', { room: `queue:doctor:${prevDoctorId}` });
        socket.emit('leave', { room: `doctor:${prevDoctorId}` });
        socket.emit('queue:leave', { doctorId: prevDoctorId });
      }
      socket.emit('join', { room: roomQueueDoctor });
      socket.emit('join', { room: roomDoctor });
      socket.emit('queue:join', { doctorId: doctorUserId });
      currentRoomRef.current = doctorUserId;
    }

    const handleDoctorQueueUpdate = (data: any) => {
      const isJoinEvent = data.message?.includes('added') || data.queueEntry?.status === 'WAITING';
      if (data.queueEntry && isJoinEvent) {
        const q = data.queueEntry;
        const optimisticStatus = {
          joined: true,
          id: q.id,
          doctorId: q.doctor_id || q.doctorId,
          doctorUserId: q.doctorUserId || data.doctorId,
          queueType: q.queue_type || q.queueType || 'walk-in',
          queueNumber: `MS-${q.queue_number || q.queueNumber}`,
          status: q.status || 'WAITING',
          reasonForVisit: q.reason_for_visit || q.reasonForVisit,
          checkInTime: q.check_in_time || q.checkInTime || new Date().toISOString(),
          peopleAhead: 0,
          etaMinutes: 0,
          doctor: { specialization: 'Updating...', firstName: '', lastName: '' }
        };
        setLocalQueueStatus(optimisticStatus);
        setHasLeftQueue(false);
      } else if (data && data.status === 'DONE') {
        // Clear local status if it's for this user's queue entry
        setLocalQueueStatus(null);
        refreshQueue(true);
      }
      setLastUpdate(new Date());
      (refreshQueueRef.current || refreshQueue)(true).finally(() => {
        setLocalQueueStatus(null);
      });
    };

    socket.on('queue:status_update', handleDoctorQueueUpdate);
    socket.on('queue:updated', handleDoctorQueueUpdate);
    socket.on('queue:update', handleDoctorQueueUpdate);
    socket.on('queue:status:changed', handleDoctorQueueUpdate);
    socket.on('queue:patient_joined', handleDoctorQueueUpdate);
    socket.on('queue:patient:joined', handleDoctorQueueUpdate);
    socket.on('queue:patient_left', handleDoctorQueueUpdate);
    socket.on('queue:patient:left', handleDoctorQueueUpdate);
    socket.on('queue:patient_removed', handleDoctorQueueUpdate);
    socket.on('queue:patient:removed', handleDoctorQueueUpdate);
    socket.on('queue:patient_arrived', handleDoctorQueueUpdate);
    socket.on('queue:patient:arrived', handleDoctorQueueUpdate);
    socket.on('queue:completed', handleDoctorQueueUpdate);
    socket.on('queue:skipped', handleDoctorQueueUpdate);
    socket.on('queue:patient_added', handleDoctorQueueUpdate);
    socket.on('queue:global_update', handleDoctorQueueUpdate);

    return () => {
      socket.off('queue:status_update', handleDoctorQueueUpdate);
      socket.off('queue:updated', handleDoctorQueueUpdate);
      socket.off('queue:update', handleDoctorQueueUpdate);
      socket.off('queue:status:changed', handleDoctorQueueUpdate);
      socket.off('queue:patient_joined', handleDoctorQueueUpdate);
      socket.off('queue:patient:joined', handleDoctorQueueUpdate);
      socket.off('queue:patient_left', handleDoctorQueueUpdate);
      socket.off('queue:patient:left', handleDoctorQueueUpdate);
      socket.off('queue:patient_removed', handleDoctorQueueUpdate);
      socket.off('queue:patient:removed', handleDoctorQueueUpdate);
      socket.off('queue:patient_arrived', handleDoctorQueueUpdate);
      socket.off('queue:patient:arrived', handleDoctorQueueUpdate);
      socket.off('queue:completed', handleDoctorQueueUpdate);
      socket.off('queue:skipped', handleDoctorQueueUpdate);
      socket.off('queue:patient_added', handleDoctorQueueUpdate);
      socket.off('queue:global_update', handleDoctorQueueUpdate);
    };
  }, [socket, isConnected, selectedDoctor?.id, loadPublicQueue]);

  // Handle refresh
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshQueue();
    setLastUpdate(new Date());
    setRefreshing(false);
  }, [refreshQueue]);

  const handleDoctorSelected = async (doctor: Doctor) => {
    const doctorId = String((doctor as any)?.userid || (doctor as any)?.userId || (doctor as any)?.doctorId || doctor?.id);
    if (doctorId) {
      prefetchQueueData(doctorId).catch(() => { });
    }
    setSelectedDoctor(doctor);
    setShowDoctorSelection(false);
  };

  const handleBackToDoctorSelection = () => {
    setSelectedDoctor(null);
    setShowDoctorSelection(true);
  };

  const handleJoinPress = () => {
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

  const navigateToProfileCompletion = useCallback(() => {
    setShowProfileModal(false);
    const targetPatientId = selectedPatientForQueue?.id || patients.find(p => p.relationship_to_user === 'SELF')?.id;
    try {
      if (navigation?.navigate) {
        navigation.navigate('PatientProfileSettingsScreen', targetPatientId ? { patientId: targetPatientId } : undefined);
      }
    } catch (err) { }
  }, [navigation, patients, selectedPatientForQueue]);

  const handleJoin = async (reasonForVisit?: string, patientId?: string) => {
    if (!selectedDoctor) return;
    if (isStaffMode && patientInfo) {
      setPendingAction('join');
      try {
        const doctorUserId = selectedDoctor.userid || selectedDoctor.id || (selectedDoctor as any).userId;
        const target = patientInfo.target || 'SELF';
        const reason = reasonForVisit || 'Walk-in consultation';
        const extraFields: Record<string, any> = {};
        if (!patientInfo.email) throw new Error('Patient email is required');
        if (!doctorUserId) throw new Error('Doctor ID is required');

        extraFields.primary_first_name = patientInfo.firstName || '';
        extraFields.primary_middle_name = patientInfo.middleName || '';
        extraFields.primary_last_name = patientInfo.lastName || '';
        extraFields.primary_phone = patientInfo.phone || '';
        extraFields.primary_gender = patientInfo.gender || '';
        extraFields.primary_dob = patientInfo.dateOfBirth || '';
        extraFields.primary_address = patientInfo.address || '';

        if (target === 'DEPENDENT' && patientInfo.dependentInfo) {
          extraFields.dependent_first_name = patientInfo.dependentInfo.firstName;
          extraFields.dependent_middle_name = patientInfo.dependentInfo.middleName || '';
          extraFields.dependent_last_name = patientInfo.dependentInfo.lastName;
          extraFields.dependent_phone = patientInfo.dependentInfo.phone || '';
          extraFields.dependent_gender = patientInfo.dependentInfo.gender || '';
          extraFields.dependent_dob = patientInfo.dependentInfo.dateOfBirth || '';
          extraFields.dependent_address = patientInfo.dependentInfo.address || '';
          extraFields.dependent_relationship = patientInfo.dependentInfo.relationship;
        }

        await joinWalkInQueueAsStaff(doctorUserId, patientInfo.email, reason, target, extraFields);
        setShowJoinModal(false);
        setToast({ message: `Successfully created queue entry for ${patientInfo.email}!`, type: 'success', visible: true });
        if (onClose) setTimeout(() => { onClose(); }, 1500);
      } catch (error: any) {
        setPendingAction(null);
        const errorMessage = error.response?.data?.message || error.message || 'Failed to create queue entry.';
        if (errorMessage.includes('closed') || errorMessage.includes('8:00')) {
          setQueueClosedMessage(errorMessage);
          setShowQueueClosedModal(true);
        } else {
          setToast({ message: errorMessage, type: 'error', visible: true });
        }
      }
      return;
    }
    const targetPatientId = patientId || patients.find(p => p.relationship_to_user === 'SELF')?.id;
    try {
      const token = await secureStorage.getItem('access_token');
      const { data } = await axios.get(getApiUrl('/auth/me'), { headers: { Authorization: `Bearer ${token}` } });
      if (!data?.profile_completed) { setShowProfileModal(true); return; }
    } catch (err) { setShowProfileModal(true); return; }
    setPendingAction('join');
    try {
      const docId = String((selectedDoctor as any).userid || selectedDoctor.doctorId || selectedDoctor.id || (selectedDoctor as any).userId);
      await joinQueue(docId, reasonForVisit, targetPatientId);
      if (!isMounted.current) return;
      if (docId && socket && socket.connected) {
        socket.emit('join', { room: `queue:doctor:${docId}` });
        socket.emit('join', { room: `doctor:${docId}` });
        socket.emit('queue:join', { doctorId: docId });
        joinedDoctorIdRef.current = docId;
      }
      setShowJoinModal(false);
      setToast({ message: `Successfully joined Dr. ${selectedDoctor.firstName || selectedDoctor.first_name || selectedDoctor.firstname || ''} ${selectedDoctor.lastName || selectedDoctor.last_name || selectedDoctor.lastname || ''}'s queue!`, type: 'success', visible: true });
      refreshQueue(true).catch(() => { });
      setLastUpdate(new Date());
      setPendingAction(null);
    } catch (error: any) {
      setPendingAction(null);
      const errorMessage = error.message || 'Failed to join queue.';
      if (errorMessage.includes('closed') || errorMessage.includes('8:00')) {
        setQueueClosedMessage(errorMessage);
        setShowQueueClosedModal(true);
      } else {
        setToast({ message: errorMessage, type: 'error', visible: true });
      }
    }
  };

  const executeLeaveQueue = async () => {
    try {
      setPendingAction('leave');
      try { await leaveQueue(); } catch (leaveError: any) {
        if (!leaveError?.message?.toLowerCase()?.includes('not in')) throw leaveError;
      }
      const docId = String((joinedDoctorIdRef.current) || (status as any)?.doctorUserId || status?.doctorId || status?.doctor?.id || '');
      const isCurrentDoctor = selectedDoctor && (String((selectedDoctor as any).userid || selectedDoctor.id) === docId || String((selectedDoctor as any).doctorId) === docId);
      if (!isCurrentDoctor && docId && socket && socket.connected) {
        socket.emit('leave', { room: `queue:doctor:${docId}` });
        socket.emit('leave', { room: `doctor:${docId}` });
        socket.emit('queue:leave', { doctorId: docId });
      }
      joinedDoctorIdRef.current = null;
      setToast({ message: 'You have left the queue.', type: 'error', visible: true });
      setHasLeftQueue(true);
      refreshQueue(true).catch(() => { });
      setLastUpdate(new Date());
      setForceRefresh(prev => prev + 1);
    } catch (error: any) {
      setToast({ message: 'Failed to leave queue.', type: 'error', visible: true });
    } finally { setPendingAction(null); }
  };

  const handleLeave = () => {
    if (Platform.OS === 'web') { setShowLeaveConfirmModal(true); } else {
      Alert.alert('Leave Queue', 'Are you sure you want to leave the queue?', [{ text: 'Cancel', style: 'cancel' }, { text: 'Leave Queue', style: 'destructive', onPress: () => executeLeaveQueue() }]);
    }
  };

  const handleConfirmLeave = () => {
    setShowLeaveConfirmModal(false);
    executeLeaveQueue();
  };

  const hideToast = useCallback(() => { setToast(prev => ({ ...prev, visible: false })); }, []);

  const containerStyle = Platform.OS === 'web' ? styles.containerWeb : styles.container;
  const scrollContentStyle = [
    Platform.OS === 'web' ? styles.scrollContentWeb : styles.scrollContent,
    Platform.OS !== 'web' && { paddingBottom: Math.max(bottomInset, 20) + 40 }
  ];

  // Handle viewing doctor details from doctor selection
  const handleDoctorView = useCallback((doctor: any) => {
    setViewingDoctor(doctor);
    const doctorId = doctor.userid || doctor.userId || doctor.id;
    if (doctorId) prefetchDoctorSchedule(doctorId).catch(() => { });
  }, []);

  return (
    <View
      style={containerStyle}
      {...(Platform.OS === 'web' ? { className: 'patient-queue-root' } as any : {})}
    >
      {Platform.OS === 'web' && (
        <style dangerouslySetInnerHTML={{
          __html: `
          .patient-queue-root {
            max-width: 1165px !important;
            width: 100% !important;
            margin-left: auto !important;
            margin-right: auto !important;
            display: flex !important;
            flex-direction: column !important;
            background-color: #f1f5f9 !important;
          }
        ` }} />
      )}
      <View style={Platform.OS === 'web' ? styles.webOuter : styles.nativeOuter}>
        <View style={Platform.OS === 'web' ? styles.webInner : styles.nativeInner}>
          {showDoctorSelection ? (
            <DoctorSelectionScreen
              onDoctorSelected={handleDoctorSelected as (doctor: any) => void}
              onDoctorView={handleDoctorView}
              hideHeader={isStaffMode}
            />
          ) : (
            <View style={styles.contentWrapper}>
              <View style={[styles.header, { paddingTop: topInset > 0 ? topInset + 4 : 16 }]}>
                <TouchableOpacity onPress={handleBackToDoctorSelection} style={styles.backButton}>
                  <ChevronLeft size={24} {...({ color: "#3B82F6" } as any)} />
                </TouchableOpacity>
                <View style={styles.headerLeft}>
                  <Text style={styles.title} numberOfLines={1}>
                    Dr. {selectedDoctor?.firstName || selectedDoctor?.first_name || selectedDoctor?.firstname || ''} {selectedDoctor?.lastName || selectedDoctor?.last_name || selectedDoctor?.lastname || ''}
                  </Text>
                </View>
              </View>


              <ScrollView
                style={styles.scrollView}
                contentContainerStyle={scrollContentStyle}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={['#3B82F6']} tintColor="#3B82F6" />}
                showsVerticalScrollIndicator={false}
              >
                {loading && !refreshing && !isInQueue ? (
                  <View style={styles.loadingWrap}>
                    <ActivityIndicator size="large" color="#3B82F6" />
                    <Text style={styles.loadingText}>Syncing queue status...</Text>
                  </View>
                ) : error ? (
                  <Text style={styles.error}>{error?.message || 'Error'}</Text>
                ) : (
                  <>
                    <NowServingCard
                      key={`serving-${selectedDoctor?.id || 'unknown'}-${lastUpdate.getTime()}`}
                      nowServing={effectiveStatus?.nowServing || publicServing || undefined}
                      consultationStartTime={effectiveStatus?.nowServingConsultationStartTime}
                    />

                    <NextAndUpcomingPublicCard
                      key={`public-queue-${selectedDoctor?.id || 'unknown'}-${lastUpdate.getTime()}`}
                      doctorId={String((selectedDoctor as any)?.userid || (selectedDoctor as any)?.userId || (selectedDoctor as any)?.doctorId || selectedDoctor?.id)}
                      lastUpdate={lastUpdate}
                    />

                    <MyQueueCard
                      key={`my-queue-${effectiveStatus.queueNumber || 'not-joined'}-${forceRefresh}`}
                      status={effectiveStatus}
                      queueNumber={effectiveStatus.queueNumber}
                      peopleAhead={effectiveStatus.peopleAhead}
                      position={(effectiveStatus.peopleAhead || 0) + 1}
                      doctorName={effectiveStatus.doctor?.firstName ? `${effectiveStatus.doctor.firstName} ${effectiveStatus.doctor.lastName}` : undefined}
                      etaMinutes={effectiveStatus.etaMinutes}
                      patient={effectiveStatus.patient}
                      onLeaveQueue={handleLeave}
                      onJoinQueue={handleJoinPress}
                      isQueuedWithOtherDoctor={isQueuedWithOtherDoctor}
                      otherDoctorName={otherDoctorName}
                    />
                  </>
                )}
              </ScrollView>

            </View>
          )}
        </View>
      </View>

      <Modal visible={!!viewingDoctor} onRequestClose={() => setViewingDoctor(null)} animationType="slide" transparent={false}>
        {viewingDocLoading ? (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' }}><ActivityIndicator size="large" color="#3B82F6" /></View>
        ) : (
          <DoctorProfile
            doctor={{ ...viewingDoctor, ...viewingDocDetail }}
            scheduleBlocks={viewingDocSchedule}
            bookButtonText="Join Queue"
            onBook={() => { const selected = viewingDocDetail ?? viewingDoctor; setViewingDoctor(null); handleDoctorSelected(selected); }}
            onClose={() => setViewingDoctor(null)}
          />
        )}
      </Modal>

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
        onCompleteProfile={navigateToProfileCompletion}
      />

      {/* Leave Queue Confirmation Modal (Web) */}
      <Modal
        visible={showLeaveConfirmModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowLeaveConfirmModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>🚪 Leave Queue</Text>
            </View>
            <View style={styles.modalBody}>
              <Text style={styles.modalMessage}>
                Are you sure you want to leave the queue? You will lose your position and need to join again.
              </Text>
            </View>
            <View style={styles.modalFooterRow}>
              <TouchableOpacity
                style={styles.modalButtonCancel}
                onPress={() => setShowLeaveConfirmModal(false)}
              >
                <Text style={styles.modalButtonCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalButtonDestructive}
                onPress={handleConfirmLeave}
              >
                <Text style={styles.modalButtonText}>Leave Queue</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Queue Closed Modal */}
      <Modal
        visible={showQueueClosedModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowQueueClosedModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>⚠️ Queue Closed</Text>
            </View>
            <View style={styles.modalBody}>
              <Text style={styles.modalMessage}>{queueClosedMessage}</Text>
            </View>
            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.modalButton}
                onPress={() => setShowQueueClosedModal(false)}
              >
                <Text style={styles.modalButtonText}>OK</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <QueueToast toast={toast} hideToast={hideToast} />
    </View >
  );
}

const styles = StyleSheet.create({
  // Base container
  container: {
    flex: 1,
    backgroundColor: '#F0F4F8'
  },
  contentWrapper: {
    flex: 1,
    minHeight: 0,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
    paddingHorizontal: 0,
  },

  // Web Layout Standard
  containerWeb: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  webOuter: {
    flex: 1,
    alignItems: 'center',
    width: '100%',
    backgroundColor: '#f8fafc',
  },
  webInner: {
    flex: 1,
    width: '100%',
    maxWidth: 1165,
    alignSelf: 'center',
    backgroundColor: '#f8fafc',
  },
  nativeOuter: {
    flex: 1,
    width: '100%',
  },
  nativeInner: {
    flex: 1,
    width: '100%',
  },
  scrollContentWeb: {
    paddingBottom: 40,
    paddingHorizontal: 0,
  },

  // Shared UI Components
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    minHeight: 60,
    backgroundColor: '#f8fafc',
  },
  backButton: {
    marginRight: 16,
    padding: 8,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
  },
  backButtonText: {
    fontSize: 16,
    color: '#3B82F6',
    fontWeight: '600',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    flex: 1,
    letterSpacing: -0.2,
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
    marginTop: 8,
    textAlign: 'center'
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

  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    zIndex: 99,
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    width: '100%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  modalHeader: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
    textAlign: 'center',
  },
  modalBody: {
    padding: 24,
  },
  modalMessage: {
    fontSize: 16,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 24,
  },
  modalFooter: {
    padding: 20,
    paddingTop: 0,
  },
  modalFooterRow: {
    flexDirection: 'row',
    padding: 20,
    paddingTop: 0,
    gap: 12,
  },
  modalButton: {
    backgroundColor: '#3b82f6',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalButtonCancel: {
    flex: 1,
    backgroundColor: '#f1f5f9',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  modalButtonCancelText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#64748b',
  },
  modalButtonDestructive: {
    flex: 1,
    backgroundColor: '#ef4444',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  modalContentWarning: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 24,
    marginHorizontal: 20,
    maxWidth: 340,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  cardsSection: {
    paddingHorizontal: 16,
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
