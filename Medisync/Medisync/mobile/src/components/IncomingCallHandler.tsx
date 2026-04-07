import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, Platform, Image, AppState, AppStateStatus } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import axios from 'axios';
import { secureStorage } from '../utils/secureStorage';
import { getBackendUrl } from '../utils/networkConfig';
import { useWebNav } from '../navigation/web/WebNavContext';

export default function IncomingCallHandler() {
  const { user } = useAuth();

  // Conditionally use navigation hooks based on platform
  let nativeNavigation: any = null;
  let webNav: any = null;

  if (Platform.OS === 'web') {
    try {
      webNav = useWebNav();
    } catch (e) {
      console.warn('[IncomingCallHandler] Web nav context not found');
    }
  } else {
    try {
      nativeNavigation = useNavigation();
    } catch (e) {
      console.warn('[IncomingCallHandler] Native navigation context not found');
    }
  }

  const { socket: globalSocket } = useSocket();
  const [incomingCall, setIncomingCall] = useState<{
    from: string;
    fromName?: string;
    fromAvatar?: string;
    offer: any;
    type: 'audio' | 'video';
    sentViaStaffId?: string;
    roomId?: string;
  } | null>(null);
  const [hasSelectedStaff, setHasSelectedStaff] = useState(false);
  const [selectedStaffId, setSelectedStaffId] = useState<string | null>(null);
  const [assignedStaffIds, setAssignedStaffIds] = useState<string[]>([]);
  const [isLoadingAssigned, setIsLoadingAssigned] = useState(false);

  // Use a ref to prevent AppState loop re-subscriptions
  const incomingCallRef = React.useRef(incomingCall);
  useEffect(() => {
    incomingCallRef.current = incomingCall;
  }, [incomingCall]);

  // Buffer for Doctor staff selection check
  useEffect(() => {
    const checkStaff = async () => {
      if (user?.role !== 'DOCTOR') {
        setHasSelectedStaff(true);
        return;
      }

      try {
        if (Platform.OS === 'web') {
          const raw = typeof window !== 'undefined' ? localStorage.getItem('doctor_selected_staff') : null;
          const hasStaff = !!(raw && raw !== 'null');
          if (hasStaff) {
            try {
              const parsed = JSON.parse(raw!);
              setSelectedStaffId(parsed.id || null);
              setHasSelectedStaff(true);
            } catch {
              setSelectedStaffId(null);
            }
          } else {
            // Keep previous selectedStaffId if missing from local but arrived via API
            if (!selectedStaffId) setHasSelectedStaff(false);
          }
        } else {
          try {
            const raw = await secureStorage.getItem('doctor_selected_staff');
            const hasStaff = !!(raw && raw !== 'null');
            if (hasStaff) {
              try {
                const parsed = JSON.parse(raw!);
                setSelectedStaffId(parsed.id || null);
                setHasSelectedStaff(true);
              } catch {
                setSelectedStaffId(null);
              }
            } else {
              if (!selectedStaffId) setHasSelectedStaff(false);
            }
          } catch (e) {
            setHasSelectedStaff(false);
          }
        }
      } catch (e) {
        console.warn('[IncomingCallHandler] Staff check failed', e);
      }
    };

    // Initial check
    checkStaff();
    const interval = setInterval(checkStaff, 3000); // Poll every 3s
    return () => clearInterval(interval);
  }, [user?.role, selectedStaffId]);

  // 🔥 TEAM SYNC: For Doctors, auto-fetch their assigned staff members
  // This ensures that even if they haven't "selected" a staff in Chat, 
  // they can still receive calls for their team.
  useEffect(() => {
    if (user?.role === 'DOCTOR' && user?.id && !isLoadingAssigned) {
      const fetchAssigned = async () => {
        setIsLoadingAssigned(true);
        try {
          // Use the existing conversations endpoint to find associated staff
          const res = await axios.get(getBackendUrl() + '/api/conversations', {
            headers: { Authorization: `Bearer ${await secureStorage.getItem('access_token')}` }
          });
          // Conversations returns an array of users the doctor has active threads with
          const staff = Array.isArray(res.data) 
            ? res.data.filter((c: any) => c.role === 'STAFF').map((c: any) => String(c.id))
            : [];
          
          if (staff && staff.length > 0) {
            console.log('[IncomingCallHandler] 🩺 Auto-loaded assigned staff:', staff);
            setAssignedStaffIds(staff);
            // Don't auto-set selectedStaffId - just use assignedStaffIds as a whitelist
          }
        } catch (e) {
          console.warn('[IncomingCallHandler] 🩺 Failed to auto-load assigned staff');
        } finally {
          setIsLoadingAssigned(false);
        }
      };
      fetchAssigned();
    }
  }, [user?.role, user?.id]);

  const handleClearCall = useCallback((data?: { roomId?: string; from?: string }) => {
    const currentCall = incomingCallRef.current;
    
    // 🛡️ Context Protection: If we are already ON the Call screen, 
    // ignore global "clear" events to prevent socket flickers from killing the session.
    if (Platform.OS === 'web' && webNav?.activeScreen === 'call') {
      console.log('[IncomingCallHandler] Ignoring clear event (Web is currently in active call screen)');
      return;
    }
    
    if (nativeNavigation) {
      try {
        const state = nativeNavigation.getState();
        const currentRoute = state?.routes[state.index]?.name;
        if (currentRoute === 'Call' || currentRoute === 'DoctorCall' || currentRoute === 'StaffCall') {
          console.log('[IncomingCallHandler] Ignoring clear event (Native is currently in active call screen)');
          return;
        }
      } catch (e) {}
    }

    // 🛡️ Room Isolation: Only clear if the event matches the current modal's room
    if (data?.roomId && currentCall?.roomId && String(data.roomId) !== String(currentCall.roomId)) {
      console.log('[IncomingCallHandler] Ignoring clear event: Room ID mismatch', { eventRoom: data.roomId, modalRoom: currentCall.roomId });
      return;
    }

    console.log('🐞 [DEBUG MOBILE IncomingCallHandler] 📞 handleClearCall executing. Clearing Modal State.');
    setIncomingCall(null);
  }, [webNav, nativeNavigation]);

  // State Fallback: Check if call is still valid on app focus
  const handleAppStateChange = useCallback((nextAppState: AppStateStatus) => {
    // 🛡️ ONLY check if we are connected. If socket is disconnected, we don't clear the UI
    const currentIncomingCall = incomingCallRef.current;
    if (nextAppState === 'active' && currentIncomingCall && globalSocket?.connected) {
      console.log('[IncomingCallHandler] 🔄 App focused. Verifying call status...');
      // Request immediate state check from server
      globalSocket.emit('call:check-status', { 
        roomId: currentIncomingCall.roomId || `chat_${[user?.id, currentIncomingCall.from].sort().join('-')}` 
      }, (response: { active: boolean }) => {
        if (response && response.active === false) {
          console.log('[IncomingCallHandler] 🔄 Server says call is inactive. Force clearing UI.');
          setIncomingCall(null);
        }
      });
    }
  }, [globalSocket, user?.id]);

  useEffect(() => {
    if (!globalSocket) return;

    const handleOffer = async (data: {
      from: string;
      fromName?: string;
      fromAvatar?: string;
      offer: any;
      type: 'audio' | 'video';
      sentViaStaffId?: string;
      roomId?: string;
    }) => {
      // Don't show incoming call modal if I am the one who started it
      if (user?.id && String(data.from) === String(user.id)) {
        console.log('[IncomingCallHandler] 📞 Ignoring offer from ourselves');
        return;
      }

      // Ensure we never show the modal if we are already in the process of making a call
      if (nativeNavigation) {
        try {
          const state = nativeNavigation.getState();
          const currentRoute = state?.routes[state.index]?.name;
          if (currentRoute === 'Call' || currentRoute === 'DoctorCall' || currentRoute === 'StaffCall') {
            console.log(`🐞 [DEBUG] 📞 Ignoring offer because we are actively on the ${currentRoute} screen`);
            return;
          }
        } catch (e) {
          console.warn('🐞 [DEBUG] Could not verify native navigation state', e);
        }
      }

      console.log('🐞 [DEBUG MOBILE IncomingCallHandler] 📞 ALLOWING call:offer event:', {
        from: data.fromName || data.from,
        type: data.type,
        sentViaStaffId: data.sentViaStaffId,
        roomId: data.roomId
      });
      setIncomingCall(data);
    };

    const focusSubscription = AppState.addEventListener('change', handleAppStateChange);

    console.log('[IncomingCallHandler] 📡 Subscribing to call events on globalSocket:', globalSocket.id);
    globalSocket.on('call:offer', handleOffer);
    globalSocket.on('call:ended', handleClearCall);
    globalSocket.on('call:dismissed', handleClearCall);
    globalSocket.on('CALL_DECLINED', handleClearCall); // Added standardized event

    return () => {
      console.log('[IncomingCallHandler] 📡 Unsubscribing from call events');
      focusSubscription.remove();
      globalSocket.off('call:offer', handleOffer);
      globalSocket.off('call:ended', handleClearCall);
      globalSocket.off('call:dismissed', handleClearCall);
      globalSocket.off('CALL_DECLINED', handleClearCall);
    };
    // Excluded handleAppStateChange and handleClearCall from deps
    // to prevent socket re-subscriptions when incomingCall changes.
  }, [globalSocket, user?.id]);

  const handleAccept = () => {
    if (!incomingCall) {
      console.warn('[IncomingCallHandler] Cannot accept call: no incomingCall data');
      return;
    }

    console.log('[IncomingCallHandler] Accepting call from:', incomingCall.from);

    if (Platform.OS === 'web' && webNav) {
      console.log('[IncomingCallHandler] Navigating to Call on Web');
      webNav.setCallParams({
        targetId: incomingCall.from,
        targetName: incomingCall.fromName || 'Incoming Call',
        offer: incomingCall.offer,
        type: incomingCall.type
      });
      webNav.setActiveScreen('call');
    } else if (nativeNavigation) {
      const screenName = user?.role === 'PATIENT' ? 'Call' :
        user?.role === 'DOCTOR' ? 'DoctorCall' : 'StaffCall';

      console.log('[IncomingCallHandler] Navigating to:', screenName, 'on Native with offer');
      // @ts-ignore
      nativeNavigation.navigate(screenName, {
        targetId: incomingCall.from,
        targetName: incomingCall.fromName || 'Incoming Call',
        type: incomingCall.type,
        offer: incomingCall.offer,
        sentViaStaffId: incomingCall.sentViaStaffId || selectedStaffId || undefined
      });
    } else {
      console.error('[IncomingCallHandler] No navigation context available to accept call');
    }

    // The backend now handles multi-device sync via 'call:respond'
    setIncomingCall(null);
  };

  const handleDecline = async () => {
    if (globalSocket && incomingCall) {
      console.log('🐞 [DEBUG MOBILE IncomingCallHandler] >> DECLINING call from:', incomingCall.from, 'Targeting room:', incomingCall.roomId, 'My User ID:', user?.id, 'My Role:', user?.role);
      globalSocket.emit('call:end', { 
        targetId: incomingCall.from,
        roomId: incomingCall.roomId 
      });
    } else {
      console.log('🐞 [DEBUG] Declining failed - missing socket or incomingCall', !!globalSocket, !!incomingCall);
    }
    setIncomingCall(null);
  };

  // Only show UI if we have a call 
  // AND (not a doctor OR the incoming call aligns with our current staff context)
  // For doctors, we also check against their entire assigned team (assignedStaffIds)
  const isCorrectStaffForDoctor = user?.role === 'DOCTOR' && 
                                (incomingCall?.sentViaStaffId === selectedStaffId || 
                                 assignedStaffIds.includes(incomingCall?.sentViaStaffId || '') ||
                                 !incomingCall?.sentViaStaffId);
  
  const shouldShowModal = !!incomingCall && (user?.role !== 'DOCTOR' || isCorrectStaffForDoctor);

  if (!shouldShowModal) return null;

  return (
    <Modal transparent visible animationType="slide">
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <View style={styles.header}>
            <View style={styles.iconContainer}>
              {incomingCall.fromAvatar ? (
                <Image
                  source={{ uri: incomingCall.fromAvatar.startsWith('http') ? incomingCall.fromAvatar : `${getBackendUrl()}${incomingCall.fromAvatar}` }}
                  style={styles.avatar}
                />
              ) : (
                <Ionicons name={incomingCall.type === 'video' ? "videocam" : "call"} size={32} color="#fff" />
              )}
            </View>
            <Text style={styles.title}>Incoming {incomingCall.type === 'video' ? 'Video' : 'Audio'} Call</Text>
            <Text style={styles.subtitle}>{incomingCall.fromName || 'Someone'} is calling you...</Text>
          </View>

          <View style={styles.actions}>
            <TouchableOpacity style={[styles.btn, styles.declineBtn]} onPress={handleDecline}>
              <Ionicons name="close" size={24} color="#fff" />
              <Text style={styles.btnText}>Decline</Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.btn, styles.acceptBtn]} onPress={handleAccept}>
              <Ionicons name="checkmark" size={24} color="#fff" />
              <Text style={styles.btnText}>Accept</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modal: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.1,
        shadowRadius: 20,
      },
      android: {
        elevation: 10,
      },
    }),
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#3b82f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    overflow: 'hidden',
  },
  avatar: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#64748b',
  },
  actions: {
    flexDirection: 'row',
    gap: 16,
    width: '100%',
  },
  btn: {
    flex: 1,
    height: 56,
    borderRadius: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  acceptBtn: {
    backgroundColor: '#10b981',
  },
  declineBtn: {
    backgroundColor: '#ef4444',
  },
});
