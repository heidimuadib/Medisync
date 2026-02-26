import { useState, useCallback, useEffect, useRef } from 'react';
import { useWebRTC } from './useWebRTC';
import { Socket } from 'socket.io-client';
import { Audio } from 'expo-av';
import { useNavigation } from '@react-navigation/native';

interface UseCallProps {
  socket: Socket | null;
  userId: string;
  targetId: string | null;
  initialOffer?: any;
  initialType?: 'audio' | 'video';
  onCallEnded?: (duration?: number, initiator?: boolean) => void;
}

export function useCall({ socket, userId, targetId, initialOffer, initialType = 'video', onCallEnded }: UseCallProps) {
  // Use a safer way to access navigation that won't crash on web/outside NavigationContainer
  const navigation = (() => {
    try {
      return useNavigation();
    } catch (e) {
      return null;
    }
  })();

  const [isMuted, setIsMuted] = useState(false);
  const [isVideoEnabled, setIsVideoEnabled] = useState(initialType === 'video');
  const [isSpeakerOn, setIsSpeakerOn] = useState(false);
  const [inCall, setInCall] = useState(!!initialOffer);
  const [callType, setCallType] = useState<'video' | 'audio'>(initialType);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [remoteVideoEnabled, setRemoteVideoEnabled] = useState(true);
  const [remoteMuted, setRemoteMuted] = useState(false);
  const [isInitiator, setIsInitiator] = useState(false);
  const [formattedDuration, setFormattedDuration] = useState('00:00');
  const hasHandledInitialOffer = useRef(false);

  const handleCallEnded = useCallback((durationOverride?: number, wasInitiatorOverride?: boolean) => {
    const endTime = Date.now();
    let duration = durationOverride || 0;
    if (!duration && startTime) {
      duration = Math.floor((endTime - startTime) / 1000);
    }

    // Capture values for callback before resetting
    const finalWasInitiator = wasInitiatorOverride !== undefined ? wasInitiatorOverride : isInitiator;

    console.log('[useCall] handleCallEnded. Duration:', duration, 'WasInitiator:', finalWasInitiator);

    setInCall(false);
    setStartTime(null);
    setIsInitiator(false);

    if (onCallEnded) {
      onCallEnded(duration, finalWasInitiator);
    } else if (navigation && navigation.canGoBack && navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation, onCallEnded, startTime, isInitiator]);

  const onRemoteStreamCallback = useCallback((stream: any) => {
    console.log('[useCall] onRemoteStreamCallback. StreamID:', stream?.id);
    if (!startTime) setStartTime(Date.now());
    setInCall(true);
  }, [startTime]);

  const onRemoteTrackStateChangeCallback = useCallback((data: { type: 'audio' | 'video'; enabled: boolean }) => {
    console.log('[useCall] onRemoteTrackStateChange:', data);
    if (data.type === 'video') setRemoteVideoEnabled(data.enabled);
    if (data.type === 'audio') setRemoteMuted(!data.enabled);
  }, []);

  const {
    localStream,
    remoteStream,
    initiateCall,
    endCall: webrtcEndCall,
    trackUpdateTrigger,
  } = useWebRTC({
    socket,
    userId,
    targetId,
    initialOffer,
    onRemoteStream: onRemoteStreamCallback,
    onCallEnded: handleCallEnded,
    onRemoteTrackStateChange: onRemoteTrackStateChangeCallback,
    callType
  });

  const toggleMute = useCallback(() => {
    if (localStream) {
      const tracks = localStream.getAudioTracks();
      const nextState = !isMuted;
      tracks.forEach((track: any) => {
        track.enabled = !nextState;
      });
      setIsMuted(nextState);

      if (socket && targetId) {
        socket.emit('call:track-state', {
          targetId,
          type: 'audio',
          enabled: !nextState
        });
      }
      console.log('[useCall] Mute toggled:', nextState);
    }
  }, [localStream, isMuted, socket, targetId]);

  const toggleVideo = useCallback(async () => {
    if (localStream) {
      const tracks = localStream.getVideoTracks();
      const nextState = !isVideoEnabled;

      if (tracks.length > 0) {
        tracks.forEach((track: any) => {
          track.enabled = nextState;
        });
        setIsVideoEnabled(nextState);

        if (socket && targetId) {
          socket.emit('call:track-state', {
            targetId,
            type: 'video',
            enabled: nextState
          });
        }
        console.log('[useCall] Video toggled via track.enabled:', nextState);
      } else if (nextState) {
        console.warn('[useCall] Cannot toggle video: No video tracks found in current stream.');
        setInCall(prev => prev); // dummy to trigger re-render
      }
    }
  }, [localStream, isVideoEnabled, socket, targetId]);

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
    // Always reset the WebRTC stack before starting a new call to avoid stuck peer connections
    console.log('[useCall] Starting call. Type:', type, 'Target:', targetId, 'wasInCall:', inCall, 'hasSocket:', !!socket);

    if (!socket || !targetId) {
      console.warn('[useCall] Cannot start call: missing socket or targetId');
      setInCall(false);
      return;
    }

    try {
      // Proactively tell the other side the previous call is over to avoid stuck busy state
      if (socket && targetId) {
        console.log('[useCall] Emitting call:ended pre-start to clear remote state');
        socket.emit('call:ended', { targetId });
      }
      webrtcEndCall();
    } catch (e) {
      console.warn('[useCall] webrtcEndCall pre-cleanup failed (safe to ignore if no PC):', e);
    }

    setCallType(type);
    setIsInitiator(true);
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
      // If initiation fails, release inCall flag so the user can retry immediately
      setInCall(false);
    }
  }, [initiateCall, targetId, inCall, webrtcEndCall, socket]);

  const endCall = useCallback(() => {
    console.log('[useCall] Ending call. Target:', targetId);
    if (socket && targetId) {
      console.log('[useCall] Emitting call:ended to', targetId);
      socket.emit('call:ended', { targetId });
    }
    webrtcEndCall();
    handleCallEnded();
  }, [socket, targetId, webrtcEndCall, handleCallEnded]);

  useEffect(() => {
    if (socket && targetId && initialOffer && !hasHandledInitialOffer.current) {
      console.log('[useCall] Initial offer detected, ensuring inCall is true');
      setInCall(true);
    }
  }, [socket, targetId, initialOffer]);

  useEffect(() => {
    if (socket && targetId && initialOffer && inCall && !startTime) {
      setStartTime(Date.now());
    }
  }, [socket, targetId, initialOffer, inCall, startTime]);

  useEffect(() => {
    if (!initialOffer && targetId && socket && !inCall) {
      console.log('[useCall] No initial offer, but have targetId. Auto-initiating call...');
      startCall(callType);
    }
  }, [initialOffer, targetId, socket, startCall, inCall, callType]);

  // Effect to handle initial track state based on callType
  useEffect(() => {
    if (localStream && callType === 'audio' && isVideoEnabled) {
      console.log('[useCall] Disabling video tracks for audio call');
      const tracks = localStream.getVideoTracks();
      tracks.forEach((track: any) => {
        track.enabled = false;
      });
      setIsVideoEnabled(false);
    }
  }, [localStream, callType]);

  useEffect(() => {
    if (!inCall || !startTime) {
      setFormattedDuration('00:00');
      return;
    }

    const interval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTime) / 1000);
      const mins = Math.floor(elapsed / 60);
      const secs = elapsed % 60;
      setFormattedDuration(`${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`);
    }, 1000);

    return () => clearInterval(interval);
  }, [inCall, startTime]);

  return {
    isMuted,
    isVideoEnabled,
    isSpeakerOn,
    inCall,
    isInitiator,
    callType,
    localStream,
    remoteStream,
    remoteVideoEnabled,
    remoteMuted,
    formattedDuration,
    trackUpdateTrigger,
    toggleMute,
    toggleVideo,
    toggleSpeaker,
    startCall,
    endCall,
  };
}
