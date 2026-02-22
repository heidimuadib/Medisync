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
import Logo from '../../../lsmobileandweb/sharedUI/components/Logo';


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
  } = usePatientQueue({}, { autoRefresh: false, initialLoad: true, pendingAction });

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



  // When not joined, fetch doctor's public queue and derive next/upcoming
  // Note: This is now handled by NextAndUpcomingPublicCard component with caching
  // Keeping this for backward compatibility but component will handle its own loading
  const loadPublicQueue = useCallback(async () => {
    // Force update timestamp to trigger child component refresh
    setLastUpdate(new Date());
  }, []);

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
      // Check for optimistic add (Superadmin added patient)
      const isJoinEvent = data.message?.includes('added') ||
        data.queueEntry?.status === 'WAITING';

      if (data.queueEntry && isJoinEvent) {
        console.log('[PatientQueueContainer] Optimistic update for add event');
        const q = data.queueEntry;
        const optimisticStatus = {
          joined: true,
          id: q.id,
          doctorId: q.doctor_id || q.doctorId,
          doctorUserId: q.doctorUserId || data.doctorId, // Ensure ID mapping for doctor selection check
          queueType: q.queue_type || q.queueType || 'walk-in',
          queueNumber: `MS-${q.queue_number || q.queueNumber}`,
          status: q.status || 'WAITING',
          reasonForVisit: q.reason_for_visit || q.reasonForVisit,
          checkInTime: q.check_in_time || q.checkInTime || new Date().toISOString(),
          peopleAhead: 0,
          etaMinutes: 0,
          doctor: {
            specialization: 'Updating...',
            firstName: '',
            lastName: ''
          }
        };
        setLocalQueueStatus(optimisticStatus);
        setHasLeftQueue(false); // Reset "Left Queue" flag if we just got added
      } else if (data.queueEntry && data.queueEntry.status === 'DONE') {
        // Handle completion
        setLocalQueueStatus(null);
      }

      // Immediately trigger child component refresh
      setLastUpdate(new Date());

      // Then refresh our own queue status
      (refreshQueueRef.current || refreshQueue)(true)
        .then((newStatus: any) => {
          // If we got a real status that matches our optimistic one, clear the local override
          if (newStatus?.joined) {
            setLocalQueueStatus(null);
          }
        })
        .catch((error: any) => { });
    };

    // Listen to all possible doctor room update events
    socket.on('queue:status_update', handleDoctorQueueUpdate);
    socket.on('queue:updated', handleDoctorQueueUpdate);
    socket.on('queue:update', handleDoctorQueueUpdate);
    socket.on('queue:status:changed', handleDoctorQueueUpdate);

    // Listen for patient join/leave events to update position/ETA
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
    try {
      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        if (!isMounted.current) return false;

        // Wait a bit between attempts (except first)
        if (attempt > 1) {
          await new Promise(resolve => setTimeout(resolve, 300 * attempt)); // Increasing delay
        }
        if (!isMounted.current) return false;

        try {
          await refreshQueue(true);
          setLastUpdate(new Date());
        } catch (refreshError) {
          // Continue to next attempt if refresh fails
          console.warn(`[robustRefreshQueue] Refresh attempt ${attempt} failed:`, refreshError);
        }

        // Wait a moment for state to update, then check the fresh status
        await new Promise(resolve => setTimeout(resolve, 100));
        if (!isMounted.current) return false;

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
          // Continue to next attempt
        }
      }

      setPendingAction(null);
      return false;
    } catch (outerError) {
      console.error('[robustRefreshQueue] Unexpected error:', outerError);
      setPendingAction(null);
      return false;
    }
  }, [refreshQueue]);

  const handleDoctorSelected = async (doctor: Doctor) => {
    // Prefetch queue data before showing the component to prevent flickering
    const doctorId = String((doctor as any)?.userid || (doctor as any)?.userId || (doctor as any)?.doctorId || doctor?.id);

    if (doctorId) {
      // Prefetch in background - don't wait to show the screen
      prefetchQueueData(doctorId).catch(() => {
        // Silent fail - component will handle its own loading
      });
    }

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

  const navigateToProfileCompletion = useCallback(() => {
    setShowProfileModal(false);
    const targetPatientId = selectedPatientForQueue?.id || patients.find(p => p.relationship_to_user === 'SELF')?.id;
    try {
      if (navigation?.navigate) {
        navigation.navigate('PatientProfileSettingsScreen', targetPatientId ? { patientId: targetPatientId } : undefined);
      } else {
        console.warn('[ProfileCompletion] Navigation unavailable (web without NavigationContainer)');
      }
    } catch (err) {
      console.warn('[ProfileCompletion] Navigation failed', err);
    }
  }, [navigation, patients, selectedPatientForQueue]);

  const handleJoin = async (reasonForVisit?: string, patientId?: string) => {
    if (!selectedDoctor) return;

    // For staff mode, use joinWalkInQueueAsStaff with patient email
    if (isStaffMode && patientInfo) {
      setPendingAction('join');

      try {
        const doctorUserId = selectedDoctor.userid || selectedDoctor.id;
        const target = patientInfo.target || 'SELF';
        const reason = reasonForVisit || 'Walk-in consultation';
        const extraFields: Record<string, any> = {};

        // Validate required fields
        if (!patientInfo.email) {
          throw new Error('Patient email is required');
        }
        if (!doctorUserId) {
          throw new Error('Doctor ID is required');
        }
        if (!target || (target !== 'SELF' && target !== 'DEPENDENT')) {
          throw new Error('Invalid target type. Must be SELF or DEPENDENT');
        }

        // Check if patient is already in queue (check by email)
        try {
          const staffQueue = await queueService.getStaffQueue({}, 1, 1000);

          const emailLower = patientInfo.email.toLowerCase().trim();
          const activeStatuses = ['WAITING', 'ARRIVED', 'CALLING', 'SERVING', 'SKIPPED'];

          // Check if email matches any active queue entry (primary or dependent)
          const foundInQueue = staffQueue.queue.find((entry: any) => {
            if (!activeStatuses.includes(entry.status)) return false;

            // Check primary email
            const primaryEmail = entry.patient?.email || entry.patient?.primaryUserEmail;
            if (primaryEmail && primaryEmail.toLowerCase().trim() === emailLower) {
              return true;
            }

            // For dependent, also check if the dependent's email matches
            // (Note: dependents might not have separate emails, but check primary email)
            return false;
          });

          if (foundInQueue) {
            const patientName = foundInQueue.patient?.firstName && foundInQueue.patient?.lastName
              ? `${foundInQueue.patient.firstName} ${foundInQueue.patient.lastName}`
              : patientInfo.email;
            throw new Error(`This patient (${patientName}) is already in queue. Queue #${foundInQueue.queueNumber || 'N/A'}`);
          }
        } catch (checkError: any) {
          // If it's our custom error about already in queue, throw it
          if (checkError.message && checkError.message.includes('already in queue')) {
            throw checkError;
          }
          // Otherwise, log but continue (fail open - allow join if check fails)
          console.warn('Warning: Could not check if patient is in queue:', checkError);
        }

        // Add primary patient fields (required by backend even if email exists)
        extraFields.primary_first_name = patientInfo.firstName || '';
        extraFields.primary_middle_name = patientInfo.middleName || '';
        extraFields.primary_last_name = patientInfo.lastName || '';
        extraFields.primary_phone = patientInfo.phone || '';
        extraFields.primary_gender = patientInfo.gender || '';
        extraFields.primary_dob = patientInfo.dateOfBirth || '';
        extraFields.primary_address = patientInfo.address || '';

        // Add dependent info if it's a dependent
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

        const res = await joinWalkInQueueAsStaff(
          doctorUserId,
          patientInfo.email,
          reason,
          target,
          extraFields
        );

        setShowJoinModal(false);

        setToast({
          message: `Successfully created queue entry for ${patientInfo.email}!`,
          type: 'success',
          visible: true,
        });

        // Close the queue screen and refresh staff queue
        if (onClose) {
          setTimeout(() => {
            onClose();
          }, 1500);
        }
      } catch (error: any) {
        setPendingAction(null);

        const errorMessage = error.response?.data?.message || error.message || 'Failed to create queue entry. Please try again.';

        // Show modal for queue time restrictions (before 8 AM or after 12 PM)
        if (errorMessage.includes('closed') || errorMessage.includes('not yet open') || errorMessage.includes('8:00') || errorMessage.includes('12:00')) {
          setQueueClosedMessage(errorMessage);
          setShowQueueClosedModal(true);
        } else {
          // Show toast for other errors
          setToast({
            message: errorMessage,
            type: 'error',
            visible: true,
          });
        }
      }
      return;
    }

    // Regular patient join queue flow (not staff mode)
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
      console.log('[handleJoin] Starting join queue...');

      // Reset the left queue flag immediately
      setHasLeftQueue(false);

      const res = await joinQueue(selectedDoctor.userid || selectedDoctor.id, reasonForVisit, targetPatientId);
      if (!isMounted.current) return;
      console.log('[handleJoin] Join queue result:', res);

      // Prefer doctor id from selectedDoctor or status.
      const docId = String((selectedDoctor as any).userid || selectedDoctor.doctorId || selectedDoctor.id);
      if (docId && docId !== '' && docId !== 'undefined' && socket && socket.connected) {
        try {
          // Join rooms after API success to ensure we receive targeted updates
          socket.emit('join', { room: `queue:doctor:${docId}` });
          socket.emit('join', { room: `doctor:${docId}` });
          // Legacy compatibility
          socket.emit('queue:join', { doctorId: docId });
          joinedDoctorIdRef.current = docId;
          console.log('[handleJoin] Joined socket rooms for doctor:', docId);
        } catch (socketError) {
          console.warn('[handleJoin] Socket emit error:', socketError);
        }
      }
      setShowJoinModal(false);

      // Show success toast immediately
      setToast({
        message: `Successfully joined Dr. ${selectedDoctor.firstName || selectedDoctor.first_name || selectedDoctor.firstname || ''} ${selectedDoctor.lastName || selectedDoctor.last_name || selectedDoctor.lastname || ''}'s queue!`,
        type: 'success',
        visible: true,
      });

      // Refresh queue status (non-blocking)
      refreshQueue(true).catch((refreshErr) => {
        console.warn('[handleJoin] Post-join refresh error:', refreshErr);
      });

      setLastUpdate(new Date());
      setPendingAction(null);
      console.log('[handleJoin] Join queue completed successfully');
    } catch (error: any) {
      console.error('[handleJoin] Join queue error:', error?.message || error);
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

      const errorMessage = error.message || 'Failed to join queue. Please try again.';

      // Show modal for queue time restrictions (before 8 AM or after 12 PM)
      if (errorMessage.includes('closed') || errorMessage.includes('not yet open') || errorMessage.includes('8:00') || errorMessage.includes('12:00')) {
        setQueueClosedMessage(errorMessage);
        setShowQueueClosedModal(true);
      } else {
        // Show toast for other errors
        setToast({
          message: errorMessage,
          type: 'error',
          visible: true,
        });
      }
    }
  };

  const executeLeaveQueue = async () => {
    // Execute leave queue logic
    try {
      setPendingAction('leave');
      console.log('[handleLeave] Starting leave queue...');

      // Call leave queue API
      let leaveResult;
      try {
        leaveResult = await leaveQueue();
        if (!isMounted.current) return;
        console.log('[handleLeave] Leave queue result:', leaveResult);
      } catch (leaveError: any) {
        console.warn('[handleLeave] Leave queue API error:', leaveError);
        // If error is "not in queue", treat as success
        if (leaveError?.message?.toLowerCase()?.includes('not in') ||
          leaveError?.message?.toLowerCase()?.includes('not found') ||
          leaveError?.code === '404' ||
          leaveError?.code === '400') {
          console.log('[handleLeave] Patient already not in queue, treating as success');
        } else {
          throw leaveError;
        }
      }

      // Leave socket rooms (with null checks)
      const docId = String((joinedDoctorIdRef.current) || (status as any)?.doctorUserId || status?.doctorId || status?.doctor?.id || '');

      // Only leave socket rooms if we are NOT currently viewing this doctor
      // (The useEffect hook manages the room for the selected doctor)
      const isCurrentDoctor = selectedDoctor && (
        String((selectedDoctor as any).userid || selectedDoctor.id) === docId ||
        String((selectedDoctor as any).doctorId) === docId
      );

      if (!isCurrentDoctor && docId && docId !== '' && docId !== 'undefined' && docId !== 'null' && socket && socket.connected) {
        try {
          socket.emit('leave', { room: `queue:doctor:${docId}` });
          socket.emit('leave', { room: `doctor:${docId}` });
          socket.emit('queue:leave', { doctorId: docId });
          console.log('[handleLeave] Left socket rooms for doctor:', docId);
        } catch (socketError) {
          console.warn('[handleLeave] Socket emit error:', socketError);
        }
      }
      joinedDoctorIdRef.current = null;

      // Show success toast immediately
      setToast({
        message: 'You have left the queue.',
        type: 'error', // Red color as requested
        visible: true,
      });

      // Set persistent flag that we've left the queue
      setHasLeftQueue(true);

      // Refresh queue status (non-blocking)
      refreshQueue(true).catch((refreshErr) => {
        console.warn('[handleLeave] Post-leave refresh error:', refreshErr);
      });

      setLastUpdate(new Date());
      setForceRefresh(prev => prev + 1);
      console.log('[handleLeave] Leave queue completed successfully');
    } catch (error: any) {
      console.error('[handleLeave] Leave queue error:', error?.message || error);

      // Check if the operation actually succeeded by refreshing the queue
      try {
        await refreshQueue(true);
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
    } finally {
      // Always reset pending action
      setPendingAction(null);
    }
  };

  const handleLeave = () => {
    // On web, show custom modal; on native, use Alert.alert
    if (Platform.OS === 'web') {
      setShowLeaveConfirmModal(true);
    } else {
      Alert.alert(
        'Leave Queue',
        'Are you sure you want to leave the queue? You will lose your position and need to join again.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Leave Queue', style: 'destructive', onPress: () => executeLeaveQueue() },
        ]
      );
    }
  };

  const handleConfirmLeave = () => {
    setShowLeaveConfirmModal(false);
    executeLeaveQueue();
  };

  const hideToast = useCallback(() => {
    setToast(prev => ({ ...prev, visible: false }));
  }, []);

  const containerStyle = Platform.OS === 'web' ? styles.containerWeb : styles.container;
  const scrollContentStyle = Platform.OS === 'web' ? styles.scrollContentWeb : styles.scrollContent;

  // Handle viewing doctor details from doctor selection
  const handleDoctorView = useCallback((doctor: any) => {
    console.log('[Queue] handleDoctorView called:', doctor);
    setViewingDoctor(doctor);
    // Prefetch schedule data
    const doctorId = doctor.userid || doctor.userId || doctor.id;
    if (doctorId) {
      prefetchDoctorSchedule(doctorId).catch(() => { });
    }
  }, []);

  // Show doctor selection screen first
  if (showDoctorSelection) {
    return (
      <>
        <DoctorSelectionScreen
          onDoctorSelected={handleDoctorSelected as (doctor: any) => void}
          onDoctorView={handleDoctorView}
        />
        {/* Doctor Profile Modal (visible from doctor selection) */}
        <Modal
          visible={!!viewingDoctor}
          onRequestClose={() => setViewingDoctor(null)}
          animationType="slide"
          transparent={false}
        >
          {viewingDocLoading ? (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' }}>
              <ActivityIndicator size="large" color="#3B82F6" />
            </View>
          ) : (
            <DoctorProfile
              doctor={{ ...viewingDoctor, ...viewingDocDetail }}
              scheduleBlocks={viewingDocSchedule}
              bookButtonText="Join Queue"
              onBook={() => {
                const selected = viewingDocDetail ?? viewingDoctor;
                setViewingDoctor(null);
                handleDoctorSelected(selected);
              }}
              onClose={() => setViewingDoctor(null)}
            />
          )}
        </Modal>
      </>
    );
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
          {isStaffMode && onClose ? (
            <TouchableOpacity onPress={onClose} style={styles.backButton}>
              {Platform.OS === 'web' ? (
                <Text style={styles.backButtonText}>← Close</Text>
              ) : (
                <ChevronLeft size={32} {...({ color: '#3B82F6' } as any)} />
              )}
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={handleBackToDoctorSelection} style={styles.backButton}>
              {Platform.OS === 'web' ? (
                <Text style={styles.backButtonText}>← Back</Text>
              ) : (
                <ChevronLeft size={32} {...({ color: '#3B82F6' } as any)} />
              )}
            </TouchableOpacity>
          )}

          <View style={styles.headerLeft}>
            <Logo size="small" showSubtitle={false} />
            <Text style={styles.title} numberOfLines={1} ellipsizeMode="tail">
              Dr. {(selectedDoctor?.firstName || selectedDoctor?.first_name || selectedDoctor?.firstname || '')} {(selectedDoctor?.lastName || selectedDoctor?.last_name || selectedDoctor?.lastname || '')}
            </Text>
          </View>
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
                <NowServingCard
                  nowServing={status?.nowServing}
                  consultationStartTime={
                    status?.nowServingConsultationStartTime ||
                    status?.consultation_start_time ||
                    status?.consultationStartTime ||
                    status?.startedAt
                  }
                />
                {selectedDoctor && (
                  <NextAndUpcomingPublicCard
                    key={String((selectedDoctor as any)?.userid || (selectedDoctor as any)?.userId || (selectedDoctor as any)?.doctorId || selectedDoctor?.id)}
                    doctorId={String((selectedDoctor as any)?.userid || (selectedDoctor as any)?.userId || (selectedDoctor as any)?.doctorId || selectedDoctor?.id)}
                    lastUpdate={lastUpdate}
                  />
                )}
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
                  isStaffMode={isStaffMode}
                  isQueuedWithOtherDoctor={isQueuedWithOtherDoctor}
                  otherDoctorName={otherDoctorName}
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
    </View>
  );
}

const styles = StyleSheet.create({
  // Mobile styles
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
    fontSize: 16,
    fontWeight: '600',
    color: '#0F172A',
    flex: 1,
    letterSpacing: 0.2,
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
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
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

