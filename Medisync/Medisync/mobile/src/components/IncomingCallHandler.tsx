import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, Platform, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { useChatSocket } from '../screens/shared_chat_messages/hooks/useChatSocket';
import { secureStorage } from '../utils/secureStorage';
import { getBackendUrl } from '../utils/networkConfig';

export default function IncomingCallHandler() {
  const { user } = useAuth();
  const navigation = useNavigation();
  const [token, setToken] = useState<string | null>(null);
  const [incomingCall, setIncomingCall] = useState<{
    from: string;
    fromName?: string;
    fromAvatar?: string;
    offer: any;
    type: 'audio' | 'video';
  } | null>(null);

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

    const handleOffer = (data: { 
      from: string; 
      fromName?: string;
      fromAvatar?: string;
      offer: any; 
      type: 'audio' | 'video' 
    }) => {
      console.log('[IncomingCallHandler] 📞 Received call:offer event:', {
        from: data.from,
        fromName: data.fromName,
        type: data.type,
        hasOffer: !!data.offer
      });
      setIncomingCall(data);
    };

    console.log('[IncomingCallHandler] Subscribing to call:offer on socket:', socket.id);
    socket.on('call:offer', handleOffer);

    return () => {
      console.log('[IncomingCallHandler] Unsubscribing from call:offer');
      socket.off('call:offer', handleOffer);
    };
  }, [socket, user]);

  const handleAccept = () => {
    if (!incomingCall) {
      console.warn('[IncomingCallHandler] Cannot accept call: no incomingCall data');
      return;
    }
    
    console.log('[IncomingCallHandler] Accepting call from:', incomingCall.from);
    const screenName = user?.role === 'PATIENT' ? 'Call' : 
                      user?.role === 'DOCTOR' ? 'DoctorCall' : 'StaffCall';
    
    console.log('[IncomingCallHandler] Navigating to:', screenName, 'with offer');
    // @ts-ignore
    navigation.navigate(screenName, {
      targetId: incomingCall.from,
      targetName: incomingCall.fromName || 'Incoming Call',
      type: incomingCall.type,
      offer: incomingCall.offer
    });
    
    setIncomingCall(null);
  };

  const handleDecline = () => {
    if (socket && incomingCall) {
      console.log('[IncomingCallHandler] Declining call from:', incomingCall.from);
      socket.emit('call:end', { targetId: incomingCall.from });
    } else {
      console.warn('[IncomingCallHandler] Cannot decline call: socket or incomingCall missing', { hasSocket: !!socket, hasCall: !!incomingCall });
    }
    setIncomingCall(null);
  };

  if (!incomingCall) return null;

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
