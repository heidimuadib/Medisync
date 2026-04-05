import { useState, useCallback, useEffect, useRef } from 'react';
import { useWebRTC } from './useWebRTC';
import { Socket } from 'socket.io-client';
import { Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';

// Use InCallManager for proper Android/iOS speaker & audio routing during WebRTC calls.
// expo-av's Audio.setAudioModeAsync does NOT control WebRTC audio output – it only
// manages the expo-av playback session, which react-native-webrtc's native layer overrides.
let InCallManager: any = null;
if (Platform.OS !== 'web') {
  try {
    InCallManager = require('react-native-incall-manager').default;
    console.log('[useCall] InCallManager loaded successfully');
  } catch (e) {
    console.warn('[useCall] react-native-incall-manager not available, speaker control will be limited');
  }
}

interface UseCallProps {
  socket: Socket | null;
  userId: string;
  targetId: string | null;
  initialOffer?: any;
  initialType?: 'audio' | 'video';
  onCallEnded?: (duration?: number, initiator?: boolean) => void;
  sentViaStaffId?: string;
  roomId?: string;
}

export function useCall({ socket, userId, targetId, initialOffer, initialType = 'video', onCallEnded, sentViaStaffId, roomId }: UseCallProps) {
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
  // Speaker is always OFF by default – user must manually tap to enable
  const [isSpeakerOn, setIsSpeakerOn] = useState(false);
  const [inCall, setInCall] = useState(!!initialOffer);
  const [callType, setCallType] = useState<'video' | 'audio'>(initialType);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [remoteVideoEnabled, setRemoteVideoEnabled] = useState(true);
  const [remoteMuted, setRemoteMuted] = useState(false);
  const [isInitiator, setIsInitiator] = useState(false);
  const [formattedDuration, setFormattedDuration] = useState('00:00');
  const [isEnding, setIsEnding] = useState(false);
  const hasHandledInitialOffer = useRef(false);
  const hasAutoDialed = useRef(false);

  // ---------- InCallManager helpers ----------

  /** Start InCallManager audio session.
   *  Messenger-like defaults:
   *    • Video calls → speaker ON  (loud, everyone can hear)
   *    • Audio calls → speaker OFF (earpiece, private)
   */
  const startAudioSession = useCallback((mediaType: 'audio' | 'video') => {
    if (!InCallManager) return;
    try {
      // Platform-independent start
      InCallManager.start({ media: mediaType, auto: true });
      InCallManager.setKeepScreenOn(true);
      InCallManager.setMicrophoneMute(false);

      const useSpeaker = mediaType === 'video';

      if (Platform.OS === 'ios') {
        // iOS: PLAY_AND_RECORD with 'VIDEO' or 'VOICE' categories ensures high quality
        InCallManager.setCategory(useSpeaker ? 'PLAY_AND_RECORD' : 'PLAY_AND_RECORD', useSpeaker ? 'VIDEO' : 'VOICE', 'DEFAULT');
      }

      // Force route to speaker for video
      InCallManager.setForceSpeakerphoneOn(useSpeaker);
      InCallManager.setSpeakerphoneOn(useSpeaker);

      // Proximity sensor should be OFF for video calls to prevent screen dimming/volume capping that feels "lower" than standard.
      try {
        InCallManager.setProximitySensor(!useSpeaker);
      } catch (e) {
        console.warn('[useCall] setProximitySensor failed:', e);
      }

      if (useSpeaker) {
        // Explicitly choose speaker route
        InCallManager.chooseAudioRoute('SPEAKER');
      }

      console.log('[useCall] InCallManager started. Media:', mediaType, '| Speaker:', useSpeaker ? 'ON' : 'OFF');

      // Safety re-check: hardware sometimes needs a moment to catch up after stream starts
      setTimeout(() => {
        if (useSpeaker && InCallManager) {
          InCallManager.setSpeakerphoneOn(true);
          InCallManager.setForceSpeakerphoneOn(true);
          try {
            InCallManager.setProximitySensor(false);
          } catch (e) { }
        }
      }, 2000);

    } catch (e) {
      console.warn('[useCall] InCallManager.start failed:', e);
    }
  }, []);

  /** Stop InCallManager audio session */
  const stopAudioSession = useCallback(() => {
    if (!InCallManager) return;
    try {
      InCallManager.stop();
      console.log('[useCall] InCallManager stopped');
    } catch (e) {
      console.warn('[useCall] InCallManager.stop failed:', e);
    }
  }, []);

  /** Toggle the hardware speaker on/off via InCallManager */
  const setSpeaker = useCallback((on: boolean) => {
    if (!InCallManager) {
      console.warn('[useCall] InCallManager not available – cannot toggle speaker');
      return;
    }
    try {
      InCallManager.setForceSpeakerphoneOn(on);
      InCallManager.setSpeakerphoneOn(on);

      if (on) {
        InCallManager.chooseAudioRoute('SPEAKER');
      } else {
        InCallManager.chooseAudioRoute('EARPIECE');
      }

      console.log('[useCall] Speaker set to:', on);
    } catch (e) {
      console.warn('[useCall] setSpeaker failed:', e);
    }
  }, []);

  // ---------- End helpers ----------

  const handleCallEnded = useCallback((durationOverride?: number, wasInitiatorOverride?: boolean) => {
    const endTime = Date.now();
    let duration = durationOverride || 0;
    if (!duration && startTime) {
      duration = Math.floor((endTime - startTime) / 1000);
    }

    // Capture values for callback before resetting
    const finalWasInitiator = wasInitiatorOverride !== undefined ? wasInitiatorOverride : isInitiator;

    console.log('[useCall] handleCallEnded. Duration:', duration, 'WasInitiator:', finalWasInitiator);
    setIsEnding(true);

    setInCall(false);
    setStartTime(null);
    setIsInitiator(false);
    setIsSpeakerOn(false);

    // Stop InCallManager audio session
    stopAudioSession();

    if (onCallEnded) {
      onCallEnded(duration, finalWasInitiator);
    } else if (navigation && navigation.canGoBack && navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation, onCallEnded, startTime, isInitiator, stopAudioSession]);

  const onRemoteStreamCallback = useCallback((stream: any) => {
    console.log('[useCall] onRemoteStreamCallback. StreamID:', stream?.id);
    // 🔑 Only start the timer NOW — when we actually have a media connection.
    // This prevents the timer from running while the call is still "Connecting...".
    setStartTime(Date.now());
    setInCall(true);
  }, []);

  const onRemoteTrackStateChangeCallback = useCallback((data: { type: 'audio' | 'video'; enabled: boolean }) => {
    console.log('[useCall] onRemoteTrackStateChange:', data);
    if (data.type === 'video') setRemoteVideoEnabled(data.enabled);
    if (data.type === 'audio') setRemoteMuted(!data.enabled);
  }, []);

  // 🔑 Room ID Consistency: Must match useChat context
  // If the initiator is acting via a staff member (Doctor via Staff), we must use the staff ID
  // for building the room ID so signaling/continuity correctly find the right thread.
  const effectiveInitiatorId = sentViaStaffId || userId;
  const finalRoomId = roomId || (targetId ? `chat_${[effectiveInitiatorId, targetId].sort().join('-')}` : null);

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
    callType,
    sentViaStaffId,
    roomId: finalRoomId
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

  const toggleSpeaker = useCallback(() => {
    const newSpeakerState = !isSpeakerOn;
    setSpeaker(newSpeakerState);
    setIsSpeakerOn(newSpeakerState);
    console.log('[useCall] Speaker toggled:', newSpeakerState);
  }, [isSpeakerOn, setSpeaker]);

  const startCall = useCallback(async (type: 'audio' | 'video' = 'video') => {
    const finalRoomId = roomId || `chat_${[userId, targetId].sort().join('-')}`;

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
        console.log('[useCall] Emitting call:end pre-start to clear remote state. Room:', finalRoomId);
        socket.emit('call:end', { targetId, from: userId, roomId: finalRoomId });
      }
      webrtcEndCall();
    } catch (e) {
      console.warn('[useCall] webrtcEndCall pre-cleanup failed (safe to ignore if no PC):', e);
    }

    setCallType(type);
    setIsInitiator(true);
    setInCall(true);

    // Start InCallManager audio session – Messenger-like: video=speaker ON, audio=speaker OFF
    startAudioSession(type);
    setIsSpeakerOn(type === 'video');

    try {
      await initiateCall();
      console.log('[useCall] initiateCall() completed');
    } catch (error) {
      console.error('[useCall] Error in initiateCall:', error);
      // If initiation fails, release inCall flag so the user can retry immediately
      setInCall(false);
      stopAudioSession();
    }
  }, [initiateCall, targetId, inCall, webrtcEndCall, socket, startAudioSession, stopAudioSession]);

  const endCall = useCallback(() => {
    console.log('[useCall] endCall triggered. Setting isEnding=true');
    setIsEnding(true);

    // Small delay ensures the UI re-renders with 'isEnding=true' 
    // before the streams are nullified and navigation starts.
    setTimeout(() => {
      console.log('[useCall] Proceeding with call termination teardown');
      if (socket && targetId) {
        socket.emit('call:end', { targetId, from: userId });
      }
      webrtcEndCall();
      handleCallEnded();
    }, 100);
  }, [socket, targetId, userId, webrtcEndCall, handleCallEnded]);

  useEffect(() => {
    if (socket && targetId && initialOffer && !hasHandledInitialOffer.current) {
      console.log('[useCall] Initial offer detected, ensuring inCall is true');
      setInCall(true);

      // Start InCallManager for incoming calls – Messenger-like: video=speaker ON, audio=speaker OFF
      startAudioSession(initialType);
      setIsSpeakerOn(initialType === 'video');
    }
  }, [socket, targetId, initialOffer, initialType, startAudioSession]);

  // REMOVED: Do NOT set startTime on offer receipt.
  // The timer only starts in onRemoteStreamCallback when media is actually connected.

  useEffect(() => {
    if (!initialOffer && targetId && socket && !inCall && !hasAutoDialed.current) {
      console.log('[useCall] No initial offer, auto-initiating call once...');
      hasAutoDialed.current = true;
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

  // Cleanup InCallManager on unmount
  useEffect(() => {
    return () => {
      stopAudioSession();
    };
  }, [stopAudioSession]);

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
    isEnding,
  };
}
