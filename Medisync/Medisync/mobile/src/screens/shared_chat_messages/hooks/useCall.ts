import { useState, useCallback, useEffect } from 'react';
import { useWebRTC } from './useWebRTC';
import { Socket } from 'socket.io-client';
import { Audio } from 'expo-av';
import { useNavigation } from '@react-navigation/native';

interface UseCallProps {
  socket: Socket | null;
  userId: string;
  targetId: string | null;
  initialOffer?: any;
  onCallEnded?: () => void;
}

export function useCall({ socket, userId, targetId, initialOffer, onCallEnded }: UseCallProps) {
  // Try to use navigation, but handle case where it might not be available (web navigator)
  let navigation: any = null;
  try {
    navigation = useNavigation();
  } catch (error) {
    // Navigation not available (e.g., web navigator), use fallback
    navigation = null;
  }
  
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isSpeakerOn, setIsSpeakerOn] = useState(false);
  const [inCall, setInCall] = useState(!!initialOffer);
  const [callType, setCallType] = useState<'audio' | 'video'>('video');

  const handleCallEnded = useCallback(() => {
    setInCall(false);
    if (onCallEnded) {
      onCallEnded();
    } else if (navigation && navigation.canGoBack && navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation, onCallEnded]);

  const {
    localStream,
    remoteStream,
    initiateCall,
    endCall: webrtcEndCall,
  } = useWebRTC({
    socket,
    userId,
    targetId,
    initialOffer,
    onCallEnded: handleCallEnded,
  });

  const toggleMute = useCallback(() => {
    if (localStream) {
      localStream.getAudioTracks().forEach((track: any) => {
        track.enabled = !track.enabled;
      });
      setIsMuted(m => !m);
    }
  }, [localStream]);

  const toggleVideo = useCallback(() => {
    if (localStream) {
      localStream.getVideoTracks().forEach((track: any) => {
        track.enabled = !track.enabled;
      });
      setIsVideoEnabled(v => !v);
    }
  }, [localStream]);

  const toggleSpeaker = useCallback(async () => {
    try {
      const newSpeakerState = !isSpeakerOn;
      // Note: fine-grained speaker control on iOS often requires native modules 
      // or specific Audio.setAudioModeAsync configurations.
      // On Android, we can use playThroughEarpieceAndroid.
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        staysActiveInBackground: true,
        // interruptionModeIOS: InterruptionModeIOS.DoNotMix, // Requires enum import
        // interruptionModeAndroid: InterruptionModeAndroid.DoNotMix, // Requires enum import
      });
      setIsSpeakerOn(newSpeakerState);
      console.log('[useCall] Speaker toggle requested:', newSpeakerState);
    } catch (error) {
      console.error('[useCall] Error toggling speaker:', error);
    }
  }, [isSpeakerOn]);

  const startCall = useCallback(async (type: 'audio' | 'video' = 'video') => {
    console.log('[useCall] Starting call. Type:', type, 'Target:', targetId);
    setCallType(type);
    setInCall(true);
    
    // Default to speaker for video calls
    if (type === 'video') {
      try {
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: true,
          playsInSilentModeIOS: true,
          staysActiveInBackground: true,
        });
        setIsSpeakerOn(true);
      } catch (e) {
        console.warn('[useCall] Failed to set initial speaker mode:', e);
      }
    }

    try {
      await initiateCall();
      console.log('[useCall] initiateCall() completed');
    } catch (error) {
      console.error('[useCall] Error in initiateCall:', error);
    }
  }, [initiateCall, targetId]);

  const endCall = useCallback(() => {
    console.log('[useCall] Ending call. Target:', targetId);
    if (socket && targetId) {
      console.log('[useCall] Emitting call:end to', targetId);
      socket.emit('call:end', { targetId });
    }
    webrtcEndCall();
    handleCallEnded();
  }, [socket, targetId, webrtcEndCall, handleCallEnded]);

  useEffect(() => {
    if (!initialOffer && targetId && socket && !inCall) {
      console.log('[useCall] No initial offer, but have targetId. Auto-initiating call...');
      startCall('video');
    }
  }, [initialOffer, targetId, socket, startCall, inCall]);

  return {
    isMuted,
    isVideoEnabled,
    isSpeakerOn,
    inCall,
    callType,
    localStream,
    remoteStream,
    toggleMute,
    toggleVideo,
    toggleSpeaker,
    startCall,
    endCall,
  };
}
