import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, Platform, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { useChatSocket } from '../screens/shared_chat_messages/hooks/useChatSocket';
import { secureStorage } from '../utils/secureStorage';
import { getBackendUrl } from '../utils/networkConfig';
import { useWebNav } from '../navigation/web/WebNavContext';
import { sendMessageViaAPI } from '../screens/shared_chat_messages/services/chat.service';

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

  const [token, setToken] = useState<string | null>(null);
  const [incomingCall, setIncomingCall] = useState<{
    from: string;
    fromName?: string;
    fromAvatar?: string;
    offer: any;
    type: 'audio' | 'video';
    sentViaStaffId?: string;
  } | null>(null);
  const [hasSelectedStaff, setHasSelectedStaff] = useState(false);
  const [selectedStaffId, setSelectedStaffId] = useState<string | null>(null);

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
          setHasSelectedStaff(hasStaff);
          if (hasStaff) {
            try {
              const parsed = JSON.parse(raw!);
              setSelectedStaffId(parsed.id || null);
            } catch {
              setSelectedStaffId(null);
            }
          } else {
            setSelectedStaffId(null);
          }
        } else {
          try {
            const SecureStore: any = await import('expo-secure-store');
            const getItemAsync = SecureStore?.getItemAsync || SecureStore?.default?.getItemAsync;
            if (typeof getItemAsync === 'function') {
              const raw = await getItemAsync('doctor_selected_staff');
              const hasStaff = !!(raw && raw !== 'null');
              setHasSelectedStaff(hasStaff);
              if (hasStaff) {
                try {
                  const parsed = JSON.parse(raw!);
                  setSelectedStaffId(parsed.id || null);
                } catch {
                  setSelectedStaffId(null);
                }
              } else {
                setSelectedStaffId(null);
              }
            }
          } catch (e) {
            // Fallback for native if secure store fails or is missing
            setHasSelectedStaff(false);
            setSelectedStaffId(null);
          }
        }
      } catch (e) {
        console.warn('[IncomingCallHandler] Staff check failed', e);
      }
    };

    checkStaff();
    const interval = setInterval(checkStaff, 2000); // Poll every 2s for changes

    if (Platform.OS === 'web') {
      window.addEventListener('storage', checkStaff);
    }

    return () => {
      clearInterval(interval);
      if (Platform.OS === 'web') {
        window.removeEventListener('storage', checkStaff);
      }
    };
  }, [user]);

  useEffect(() => {
    secureStorage.getItem('access_token').then(t => setToken(t || null));
  }, []);

  const { socket } = useChatSocket(token);

  useEffect(() => {
    if (socket) {
      console.log('[IncomingCallHandler] Socket state changed. Connected:', socket.connected, 'ID:', socket.id);

      const onConnect = () => console.log('[IncomingCallHandler] Socket connected manually:', socket.id);
      const onDisconnect = (reason: string) => console.log('[IncomingCallHandler] Socket disconnected:', reason);

      socket.on('connect', onConnect);
      socket.on('disconnect', onDisconnect);

      return () => {
        socket.off('connect', onConnect);
        socket.off('disconnect', onDisconnect);
      };
    }
  }, [socket]);

  useEffect(() => {
    if (!socket || !user) {
      console.log('[IncomingCallHandler] Waiting for socket/user...', { hasSocket: !!socket, hasUser: !!user });
      return;
    }

    const handleOffer = async (data: {
      from: string;
      fromName?: string;
      fromAvatar?: string;
      offer: any;
      type: 'audio' | 'video';
      sentViaStaffId?: string;
    }) => {
      // Don't show incoming call modal if I am the one who started it
      if (user?.id && String(data.from) === String(user.id)) {
        console.log('[IncomingCallHandler] 📞 Ignoring offer from ourselves');
        return;
      }

      if (user?.role === 'DOCTOR') {
        // We now allow setting incomingCall even if no staff is selected yet.
        // The UI will be hidden until hasSelectedStaff becomes true via the polling effect.
        console.log('[IncomingCallHandler] 📞 Received offer for Doctor. hasSelectedStaff status:', hasSelectedStaff, 'SentViaStaffId:', data.sentViaStaffId);
      }

      console.log('[IncomingCallHandler] 📞 Received call:offer event:', {
        from: data.from,
        fromName: data.fromName,
        type: data.type,
        hasOffer: !!data.offer,
        sentViaStaffId: data.sentViaStaffId
      });
      setIncomingCall(data);
    };

    const handleClearCall = () => {
      console.log('[IncomingCallHandler] 📞 Received call clear event (ended or accepted elsewhere)');
      setIncomingCall(null);
    };

    console.log('[IncomingCallHandler] Subscribing to call:offer on socket:', socket.id, '| connected:', socket.connected);
    socket.on('call:offer', handleOffer);
    socket.on('call:ended', handleClearCall);
    socket.on('call:dismissed', handleClearCall);

    return () => {
      console.log('[IncomingCallHandler] Unsubscribing from call events');
      socket.off('call:offer', handleOffer);
      socket.off('call:ended', handleClearCall);
      socket.off('call:dismissed', handleClearCall);
    };
  }, [socket, user]);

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

    // 🔥 MULTI-DEVICE SYNC: Tell the backend that we've taken this call 
    // so other sessions/devices of this same user can hide their incoming call modal.
    if (socket && incomingCall) {
      socket.emit('call:dismissed', { from: incomingCall.from });
    }

    setIncomingCall(null);
  };

  const handleDecline = async () => {
    if (socket && incomingCall) {
      console.log('[IncomingCallHandler] Declining call from:', incomingCall.from);
      socket.emit('call:end', { targetId: incomingCall.from });
      // 🔥 MULTI-DEVICE SYNC: Tell other devices of this user to hide the modal
      socket.emit('call:dismissed', { from: incomingCall.from });
    }
    setIncomingCall(null);
  };

  // Only show UI if we have a call AND (not a doctor OR has a staff selected)
  const shouldShowModal = !!incomingCall && (user?.role !== 'DOCTOR' || hasSelectedStaff);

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
