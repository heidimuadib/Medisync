import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Platform, Modal, TouchableOpacity, RefreshControl } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, AlertCircle } from 'lucide-react-native';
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
    id?: string;
    patientId?: string;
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
  onBack?: () => void;
}

export default function PatientQueueContainer({ preselectedDoctor, patientInfo, isStaffMode = false, onClose, onBack }: PatientQueueContainerProps = {}) {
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
  const [isDoctorClosed, setIsDoctorClosed] = useState(false);
  const [doctorClosedReason, setDoctorClosedReason] = useState<string | null>(null);
  const [dismissedSkippedId, setDismissedSkippedId] = useState<string | null>(null);

  // Doctor details for viewing doctor profile (reuses appointment module's hook)
  const { doctor: viewingDocDetail, loading: viewingDocLoading, scheduleBlocks: viewingDocSchedule } = useDoctorDetails(
    viewingDoctor ? (viewingDoctor.userid || viewingDoctor.userId || viewingDoctor.id) : undefined,
    viewingDoctor || null
  );

  const joinedDoctorIdRef = useRef<string | null>(null);

  const {
    status,
    loading,
    refreshing: queueHookRefreshing, // Renamed to avoid conflict with local state
    error,
    refreshQueue,
  } = usePatientQueue(({} as any), { 
    autoRefresh: false, 
    initialLoad: true, 
    pendingAction, 
    patientEmail: isStaffMode ? patientInfo?.email : undefined,
    patientId: isStaffMode ? patientInfo?.id : undefined,
    firstName: isStaffMode ? patientInfo?.firstName : undefined,
    lastName: isStaffMode ? patientInfo?.lastName : undefined 
  });

  /* ── Status Logic Section ─────────────────────────────────────────── */
  /* These variables MUST be declared before any useEffect that relies on them. */
  
  // Basic joined state
  const isInQueue = status?.joined || false;
  
  // Normalize doctor IDs from API to ensure consistent comparison regardless of role
  const statusDoctorUserId = (status as any)?.doctorUserId || status?.doctor?.userId || (status as any)?.doctor?.userid || status?.doctorId;
  const statusDoctorInternalId = (status as any)?.doctor_id || (status as any)?.doctorId || status?.doctor?.id;
  const selectedDoctorUserId = (selectedDoctor as any)?.userid || (selectedDoctor as any)?.userId || selectedDoctor?.id;
  const selectedDoctorInternalId = (selectedDoctor as any)?.doctorId || (selectedDoctor as any)?.doctor_id || selectedDoctor?.id;

  // Determine if patient is with THIS specific doctor
  const isInSelectedDoctorQueue = !!(
    isInQueue && (
      (statusDoctorUserId && selectedDoctorUserId && String(statusDoctorUserId) === String(selectedDoctorUserId)) ||
      (statusDoctorInternalId && selectedDoctorInternalId && String(statusDoctorInternalId) === String(selectedDoctorInternalId)) ||
      (joinedDoctorIdRef.current && (
        String(joinedDoctorIdRef.current) === String(selectedDoctorUserId) ||
        String(joinedDoctorIdRef.current) === String(selectedDoctorInternalId)
      ))
    )
  );

  // Determine if patient is with a DIFFERENT doctor
  const isQueuedWithOtherDoctor = isInQueue && !isInSelectedDoctorQueue;
  const otherDoctorName = isQueuedWithOtherDoctor
    ? `${status?.doctor?.firstName || ''} ${status?.doctor?.lastName || ''}`.trim() || 'another doctor'
    : undefined;

  // Final status object for UI cards. 
  // CRITICAL: We NO LONGER hide the joined status if it's another doctor in staff mode. 
  // Staff MUST see that the email is already in the queue immediately to prevent double-joining.
  const baseStatus = (localQueueStatus || status || {}) as any;
  const isCurrentlyJoined = !!(baseStatus?.joined || status?.joined || (status as any)?.id);

  // If we dismissed this exact skipped entry, pretend we are not joined
  const isDismissed = baseStatus?.status === 'SKIPPED' && baseStatus?.id && baseStatus.id === dismissedSkippedId;

  const effectiveStatus = hasLeftQueue || isDismissed
    ? { joined: false, status: undefined, message: isDismissed ? 'Dismissed skipped entry' : 'Left queue successfully' }
    : { 
        ...baseStatus, 
        joined: isCurrentlyJoined, // Ensure this is always true if we found an ID
        doctor: baseStatus.doctor || status?.doctor,
        patient: baseStatus.patient || status?.patient
      };

  // Determine the display state for staff: if they should even see the "Join" button
  const shouldBlockJoinForStaff = isStaffMode && isCurrentlyJoined;

  /* ── Effects ─────────────────────────────────────────────────────── */

  useEffect(() => {
    // 1. Error notifications
    if (error && !loading) {
      setToast({ 
        message: error.message || 'Unable to sync queue status. Please check your connection.', 
        type: 'error', 
        visible: true,
        duration: 5000
      });
    }
    
    // 2. IMMEDIATE FEEDBACK FOR STAFF: if patient is discovered to be in another queue upon email input
    // We make it INSTANT as soon as the identity is found or status changes
    // FIX: Only show warning if queued with a DIFFERENT doctor. If same doctor, the UI already shows the position card.
    if (isCurrentlyJoined && isStaffMode && patientInfo?.email && isQueuedWithOtherDoctor) {
      const msg = `Patient is ALREADY JOINED in the queue with Dr. ${otherDoctorName || 'a doctor'}.`;
        
      setToast({
        message: msg,
        type: 'warning',
        visible: true,
        duration: 8000 // Slightly longer for visibility
      });
      // Force UI refresh pointers
      setLastUpdate(new Date());
    } else if (!loading && !isCurrentlyJoined && isStaffMode && patientInfo?.email) {
      // Trace log for terminal debugging
      console.log(`[QueueSync] No active entry for ${patientInfo.email}. Showing Join card.`);
    }
  }, [error, loading, isCurrentlyJoined, isStaffMode, otherDoctorName, isQueuedWithOtherDoctor, selectedDoctor, patientInfo?.email]);

  // 🔄 AUTO-ROUTE TO ACTIVE QUEUE: If patient already has a ticket, show it directly.
  // Otherwise, stay in Doctor Selection.
  const hasAutoRoutedRef = useRef(false);
  useEffect(() => {
    if (!loading && status?.joined && status?.doctor && !hasAutoRoutedRef.current && !preselectedDoctor) {
      setSelectedDoctor(status.doctor);
      setShowDoctorSelection(false);
      hasAutoRoutedRef.current = true;
    }
    // Reset if status becomes empty (left queue)
    if (!loading && !status?.joined) {
      hasAutoRoutedRef.current = false;
    }
  }, [status?.joined, status?.doctor, loading, preselectedDoctor]);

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
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'warning' | 'info'; visible: boolean; duration?: number }>({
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
      if (docId && docId !== 'undefined' && docId !== 'null') {
        const resp = await queueService.getDoctorQueueForPatients(docId);
        const serving = resp.queue?.find(p => p.status === 'SERVING');
        setPublicServing(serving ? serving.queueNumber : null);
        setPublicNext(resp.next ? { queueNumber: Number(resp.next.queueNumber) } : null);
        setPublicUpcoming(resp.upcoming ? resp.upcoming.map(u => ({ queueNumber: Number(u.queueNumber) })) : []);
        setIsDoctorClosed(!!resp.isDoctorClosed);
        setDoctorClosedReason(resp.doctorClosedReason || null);
      }
    } catch (error) { }
  }, [selectedDoctor]);

  // Handle auto-lookup of public queue data
  useEffect(() => {
    if (!status?.joined && selectedDoctor) {
      loadPublicQueue();
    }
  }, [selectedDoctor, status?.joined, loadPublicQueue]);

  // Socket room management
  const currentRoomRef = useRef<string | null>(null);
  const isInSelectedDoctorQueueRef = useRef<boolean>(false);
  useEffect(() => { isInSelectedDoctorQueueRef.current = !!(isInSelectedDoctorQueue); }, [isInSelectedDoctorQueue]);
  useEffect(() => {
    if (!socket || !isConnected) return;
    if (!selectedDoctor?.id) return;

    const doctorUserId = String((selectedDoctor as any).userid || (selectedDoctor as any).userId || selectedDoctor.id);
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
      setLastUpdate(new Date());
      
      // Refresh BOTH the patient's personal status and the doctor's public stats
      (refreshQueueRef.current || refreshQueue)(true).finally(() => {
        setLocalQueueStatus(null);
      });
      loadPublicQueue();

      const isJoinEvent = data.message?.includes('added') || data.queueEntry?.status === 'WAITING';
      if (data.queueEntry && isJoinEvent) {
        const q = data.queueEntry;
        const optimisticStatus = {
          joined: true,
          id: q.id,
          doctorId: q.doctor_id || q.doctorId,
          doctorUserId: q.doctorUserId || data.doctorId,
          queueType: q.queue_type || q.queueType || 'walk-in',
          queueNumber: String(q.queue_number || q.queueNumber).startsWith('MS-') 
            ? String(q.queue_number || q.queueNumber) 
            : `MS-${q.queue_number || q.queueNumber}`,
          status: q.status || 'WAITING',
          reasonForVisit: q.reason_for_visit || q.reasonForVisit,
          checkInTime: q.check_in_time || q.checkInTime || new Date().toISOString(),
          peopleAhead: 0,
          etaMinutes: 0,
          doctor: { specialization: 'Updating...', firstName: '', lastName: '' }
        };
        setLocalQueueStatus(optimisticStatus);
        setHasLeftQueue(false);
      } else if (data && (data.status === 'DONE' || data.status === 'CANCELLED')) {
        // Clear local status if it's for this user's queue entry
        setLocalQueueStatus(null);
      }
    };

    socket.on('queue:status_update', handleDoctorQueueUpdate);
    socket.on('queue:updated', handleDoctorQueueUpdate);
    socket.on('queue:update', handleDoctorQueueUpdate);
    socket.on('queue:status:changed', handleDoctorQueueUpdate);
    // Note: queue:patient_joined/left/removed are intentionally NOT listened to here.
    // Patients only need position updates, not cross-patient activity events.
    socket.on('queue:patient_arrived', handleDoctorQueueUpdate);
    socket.on('queue:patient:arrived', handleDoctorQueueUpdate);
    socket.on('queue:completed', handleDoctorQueueUpdate);
    socket.on('queue:skipped', handleDoctorQueueUpdate);
    socket.on('queue:patient_added', handleDoctorQueueUpdate);
    // Note: queue:global_update is a staff-only event — NOT listened to by patients.

    return () => {
      socket.off('queue:status_update', handleDoctorQueueUpdate);
      socket.off('queue:updated', handleDoctorQueueUpdate);
      socket.off('queue:update', handleDoctorQueueUpdate);
      socket.off('queue:status:changed', handleDoctorQueueUpdate);
      socket.off('queue:patient_arrived', handleDoctorQueueUpdate);
      socket.off('queue:patient:arrived', handleDoctorQueueUpdate);
      socket.off('queue:completed', handleDoctorQueueUpdate);
      socket.off('queue:skipped', handleDoctorQueueUpdate);
      socket.off('queue:patient_added', handleDoctorQueueUpdate);
    };
  }, [socket, isConnected, selectedDoctor?.id, loadPublicQueue]);

  // Handle refresh
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshQueue(true);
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
    if (isStaffMode && onBack) {
      onBack();
      return;
    }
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
      // FRONTEND LOCK: If the hook already says they are in queue, block immediately
      if (isInQueue) {
        setToast({ 
          message: 'This patient is already in the queue.', 
          type: 'warning', 
          visible: true,
          duration: 5000
        });
        return;
      }

      setPendingAction('join');
      try {
        const doctorUserId = (selectedDoctor as any).userid || (selectedDoctor as any).userId || selectedDoctor.id || (selectedDoctor as any).doctorId;
        const target = patientInfo.target || 'SELF';
        const reason = reasonForVisit || 'Walk-in consultation';
        const extraFields: Record<string, any> = {};
        if (!doctorUserId) throw new Error('Doctor ID is required');

        extraFields.primary_first_name = patientInfo.firstName || '';
        extraFields.primary_middle_name = patientInfo.middleName || '';
        extraFields.primary_last_name = patientInfo.lastName || '';
        extraFields.primary_phone = patientInfo.phone || '';
        extraFields.primary_gender = patientInfo.gender || '';
        extraFields.primary_dob = patientInfo.dateOfBirth || '';
        extraFields.primary_address = patientInfo.address || '';
        
        // Pass existing patient ID to prevent duplicate creation
        if (patientInfo.patientId || patientInfo.id) {
          extraFields.existing_patient_id = patientInfo.patientId || patientInfo.id;
        }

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

        const result = await joinWalkInQueueAsStaff(doctorUserId, patientInfo.email, reason, target, extraFields);
        setShowJoinModal(false);
        const lowerMsg = (result.message || '').toLowerCase();
        // Be very aggressive in detecting current enrollment
        const isAlreadyJoined = lowerMsg.includes('already') || 
                               lowerMsg.includes('duplicate') || 
                               lowerMsg.includes('exist') || 
                               lowerMsg.includes('enrolled') ||
                               lowerMsg.includes('current') ||
                               lowerMsg.includes('waiting');

        // OPTIMISTIC / IMMEDIATE UPDATE: Set local status with result entry if available
        if (result.data) {
          setLocalQueueStatus({ 
            joined: true, 
            status: result.data.status || 'WAITING', 
            ...result.data,
            doctor: result.data.doctor || selectedDoctor,
            patient: result.data.patient || { email: patientInfo.email, firstName: patientInfo.firstName, lastName: patientInfo.lastName }
          });
        }

        setToast({ 
          message: result.message || `Successfully created queue entry for ${patientInfo.firstName || patientInfo.email}!`, 
          type: 'success', 
          visible: true,
          duration: 3000
        });
        
        // IMPORTANT: Still trigger silent refresh to ensure all global data is synced
        refreshQueue(true).catch(() => {});
        setLastUpdate(new Date());
        if (onClose) {
          // If staff mode, close IMMEDIATELY to trigger parent refresh
          // Staff don't need to wait to see the 'You have joined' card
          if (isStaffMode) {
            onClose();
          } else {
            const delay = isAlreadyJoined ? 3500 : 2000;
            setTimeout(() => { 
              if (isMounted.current) onClose(); 
            }, delay);
          }
        }
      } catch (error: any) {
        setPendingAction(null);
        const errorMessage = error.response?.data?.message || (error as any).message || 'Failed to create queue entry.';
        
        // Ensure modal is closed so the error toast/modal is visible
        setShowJoinModal(false);
        
        if (errorMessage.includes('closed') || errorMessage.includes('8:00')) {
          setQueueClosedMessage(errorMessage);
          setShowQueueClosedModal(true);
        } else {
          setToast({ message: errorMessage, type: 'error', visible: true, duration: 5000 });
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
      const docId = String((selectedDoctor as any).userid || (selectedDoctor as any).userId || selectedDoctor.doctorId || selectedDoctor.id);
      const result = await joinQueue(docId, reasonForVisit, targetPatientId);
      if (!isMounted.current) return;
      if (docId && socket && socket.connected) {
        socket.emit('join', { room: `queue:doctor:${docId}` });
        socket.emit('join', { room: `doctor:${docId}` });
        socket.emit('queue:join', { doctorId: docId });
        joinedDoctorIdRef.current = docId;
      }
      setShowJoinModal(false);
      const lowerMsg = (result?.message || '').toLowerCase();
      // Detection for patient's own join
      const isAlreadyJoined = lowerMsg.includes('already') || 
                             lowerMsg.includes('duplicate') || 
                             lowerMsg.includes('exist') || 
                             lowerMsg.includes('enrolled') ||
                             lowerMsg.includes('current') ||
                             lowerMsg.includes('waiting');

      setToast({ 
        message: result?.message || `Successfully joined Dr. ${selectedDoctor.firstName || selectedDoctor.first_name || selectedDoctor.firstname || ''} ${selectedDoctor.lastName || selectedDoctor.last_name || selectedDoctor.lastname || ''}'s queue!`, 
        type: isAlreadyJoined ? 'warning' : 'success', 
        visible: true,
        duration: isAlreadyJoined ? 5000 : 3000
      });

      // OPTIMISTIC / IMMEDIATE UPDATE: Set local status with result entry if available
      if (result?.data) {
        setLocalQueueStatus({ 
          joined: true, 
          status: result.data.status || 'WAITING', 
          ...result.data,
          doctor: result.data.doctor || selectedDoctor,
          patient: result.data.patient || patients.find(p => p.id === targetPatientId)
        });
      }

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
        setToast({ message: errorMessage, type: 'error', visible: true, duration: 5000 });
      }
    }
  };

  const executeLeaveQueue = async () => {
    try {
      setPendingAction('leave');
      let result;
      
      if (isStaffMode) {
        // Staff can cancel any entry they find - we search for the ID from our status fetch
        const entryId = status?.id || (status as any)?.queueEntryId;
        if (!entryId) {
          throw new Error('Unable to identify the active queue entry for removal.');
        }
        result = await queueService.cancelQueueEntryAsStaff(entryId);
      } else {
        // Standard patient leave
        try { 
          result = await leaveQueue(); 
        } catch (leaveError: any) {
          // If already not in queue, treat as success locally
          if (!leaveError?.message?.toLowerCase()?.includes('not in')) throw leaveError;
          result = { success: true, message: 'Patient not currently in any queue.' };
        }
      }

      const docId = String((joinedDoctorIdRef.current) || (status as any)?.doctorUserId || (status as any)?.userid || (status as any)?.userId || status?.doctorId || status?.doctor?.id || '');
      
      // Emit socket leave event
      if (docId && socket && socket.connected) {
        socket.emit('leave', { room: `queue:doctor:${docId}` });
        socket.emit('leave', { room: `doctor:${docId}` });
        socket.emit('queue:leave', { doctorId: docId });
      }

      joinedDoctorIdRef.current = null;
      setLocalQueueStatus({ joined: false, status: 'CANCELLED' });
      setHasLeftQueue(true);
      
      setToast({ 
        message: result?.message || (isStaffMode ? 'Patient removed from queue.' : 'You have left the queue.'), 
        type: isStaffMode ? 'success' : 'error', 
        visible: true 
      });

      // Refresh data
      refreshQueue(true).catch(() => { });
      setLastUpdate(new Date());
      setForceRefresh(prev => prev + 1);

    } catch (error: any) {
      console.error('[PatientQueue] Leave error:', error);
      setToast({ 
        message: error.message || 'Failed to remove patient from queue. Please try again.', 
        type: 'error', 
        visible: true 
      });
    } finally { 
      setPendingAction(null); 
    }
  };

  const handleLeave = () => {
    setShowLeaveConfirmModal(true); 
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
              onBack={isStaffMode ? onBack : undefined}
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
                {/* Main content area: no longer shows global loading spinner to maintain real-time feel */}
                {false ? <View /> : (
                  <>
                    {/* Error container removed from here and moved to a Toast via useEffect for better visibility */}
                    <NowServingCard
                      key={`serving-${selectedDoctor?.id || 'unknown'}`}
                      nowServing={effectiveStatus?.nowServing || publicServing || undefined}
                      consultationStartTime={effectiveStatus?.nowServingConsultationStartTime}
                      containerStyle={{ marginHorizontal: 16 }}
                    />

                    <NextAndUpcomingPublicCard
                      key={`public-queue-${selectedDoctor?.id || 'unknown'}`}
                      doctorId={String((selectedDoctor as any)?.userid || (selectedDoctor as any)?.userId || (selectedDoctor as any)?.doctorId || selectedDoctor?.id)}
                      lastUpdate={lastUpdate}
                      containerStyle={{ marginHorizontal: 16 }}
                    />

                    <MyQueueCard
                      key={`my-queue-${effectiveStatus.id || 'not-joined'}`}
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
                      isStaffMode={isStaffMode}
                      onDismissSkipped={() => {
                        if (effectiveStatus?.id) {
                          setDismissedSkippedId(effectiveStatus.id);
                        }
                      }}
                      isLoading={(!!pendingAction) || actionLoading}
                      isDoctorClosed={isDoctorClosed}
                      doctorClosedReason={doctorClosedReason}
                      containerStyle={{ marginHorizontal: 16 }}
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
            isClosed={isDoctorClosed}
            closedReason={doctorClosedReason}
          />
        )}
      </Modal>

      <JoinQueueModal
        visible={showJoinModal}
        onClose={() => setShowJoinModal(false)}
        onJoin={(reason) => handleJoin(reason, selectedPatientForQueue?.id)}
        loading={pendingAction === 'join' || actionLoading}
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

      {/* Leave Queue Confirmation Modal (Premium UI for all platforms) */}
      <Modal
        visible={showLeaveConfirmModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowLeaveConfirmModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.premiumModalContainer}>
            <View style={styles.premiumModalHeader}>
              <View style={[styles.premiumModalIconContainer, { backgroundColor: '#fef2f2' }]}>
                <AlertCircle size={28} {...({ color: "#ef4444" } as any)} />
              </View>
              <Text style={styles.premiumModalTitle}>
                {isStaffMode ? 'Remove Patient' : 'Leave Queue'}
              </Text>
              <Text style={styles.premiumModalSubtitle}>
                {isStaffMode 
                  ? 'Are you sure you want to remove this patient from the queue?' 
                  : 'Are you sure you want to leave? You will lose your current position in line.'}
              </Text>
            </View>

            <View style={styles.premiumModalActions}>
              <TouchableOpacity 
                style={[styles.premiumModalButton, styles.premiumCancelButton]} 
                onPress={() => setShowLeaveConfirmModal(false)}
                disabled={pendingAction === 'leave'}
              >
                <Text style={styles.premiumCancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.premiumModalButton, styles.premiumConfirmButton, { backgroundColor: '#ef4444' }, pendingAction === 'leave' && { opacity: 0.7 }]} 
                onPress={handleConfirmLeave}
                disabled={pendingAction === 'leave'}
              >
                {pendingAction === 'leave' ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.premiumConfirmButtonText}>
                    {isStaffMode ? 'Remove' : 'Leave Queue'}
                  </Text>
                )}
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
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FEE2E2',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 20,
    gap: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 14,
    color: '#B91C1C',
    fontWeight: '500',
    lineHeight: 20,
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
    maxWidth: 440,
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
  // Premium Modal Styles
  premiumModalContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    width: '90%',
    maxWidth: 440,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 20,
  },
  premiumModalHeader: {
    paddingTop: 32,
    paddingHorizontal: 24,
    paddingBottom: 24,
    alignItems: 'center',
  },
  premiumModalIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  premiumModalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0f172a',
    textAlign: 'center',
    marginBottom: 8,
  },
  premiumModalSubtitle: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 20,
  },
  premiumModalActions: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    paddingBottom: 32,
    gap: 12,
  },
  premiumModalButton: {
    flex: 1,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  premiumCancelButton: {
    backgroundColor: '#f1f5f9',
  },
  premiumConfirmButton: {
    backgroundColor: '#3b82f6',
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  premiumCancelButtonText: {
    color: '#64748b',
    fontSize: 15,
    fontWeight: '700',
  },
  premiumConfirmButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
});
