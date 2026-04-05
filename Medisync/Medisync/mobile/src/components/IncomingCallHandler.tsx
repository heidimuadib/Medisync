import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, Platform, Image } from 'react-native';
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
          console.log('[IncomingCallHandler] 🩺 Fetching assigned staff for doctor:', user.id);
          const res = await axios.get(getBackendUrl() + '/api/chat/staff', {
            headers: { Authorization: `Bearer ${await secureStorage.getItem('access_token')}` }
          });
          const staff = res.data?.map((s: any) => String(s.id));
          if (staff && staff.length > 0) {
            console.log('[IncomingCallHandler] 🩺 Auto-loaded assigned staff IDs:', staff);
            setAssignedStaffIds(staff);
            // If nothing is selected, default to the first one for visibility check
            if (!selectedStaffId) {
              console.log('[IncomingCallHandler] 🩺 No staff selected, defaulting to staff ID:', staff[0]);
              setSelectedStaffId(staff[0]);
              setHasSelectedStaff(true);
            }
          } else {
            console.log('[IncomingCallHandler] 🩺 No assigned staff found for this doctor');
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

      console.log('[IncomingCallHandler] 📞 Received call:offer event:', {
        from: data.fromName || data.from,
        type: data.type,
        sentViaStaffId: data.sentViaStaffId,
        roomId: data.roomId
      });
      setIncomingCall(data);
    };

    const handleClearCall = () => {
      console.log('[IncomingCallHandler] 📞 Received call clear event (ended or accepted elsewhere)');
      setIncomingCall(null);
    };

    console.log('[IncomingCallHandler] Subscribing to call events on globalSocket:', globalSocket.id);
    globalSocket.on('call:offer', handleOffer);
    globalSocket.on('call:ended', handleClearCall);
    globalSocket.on('call:dismissed', handleClearCall);
    globalSocket.on('call:declined', handleClearCall);

    // 🔥 STATE SOURCE OF TRUTH: If we have an incoming call, periodically check if it's still alive
    // This handles cases where we missed a termination event (e.g. backgrounded app)
    let checkInterval: any = null;
    if (incomingCall?.roomId) {
      console.log('[IncomingCallHandler] 🩺 Validating active call with server:', incomingCall.roomId);
      globalSocket.emit('call:check_status', { roomId: incomingCall.roomId });
      
      checkInterval = setInterval(() => {
        if (incomingCall?.roomId && globalSocket.connected) {
          globalSocket.emit('call:check_status', { roomId: incomingCall.roomId });
        }
      }, 5000); // Check every 5s while modal is up
    }

    return () => {
      console.log('[IncomingCallHandler] Unsubscribing from call events');
      if (checkInterval) clearInterval(checkInterval);
      globalSocket.off('call:offer', handleOffer);
      globalSocket.off('call:ended', handleClearCall);
      globalSocket.off('call:dismissed', handleClearCall);
      globalSocket.off('call:declined', handleClearCall);
    };
  }, [globalSocket, user, incomingCall?.roomId]);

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
      console.log('[IncomingCallHandler] Declining call from:', incomingCall.from);
      globalSocket.emit('call:end', { targetId: incomingCall.from });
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
