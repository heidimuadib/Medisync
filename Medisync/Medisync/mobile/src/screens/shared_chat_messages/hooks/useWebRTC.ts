import { useEffect, useRef, useState, useCallback } from 'react';
import { Platform } from 'react-native';
import { Socket } from 'socket.io-client';
import { useToast } from '../../../context/ToastContext';
import { getTurnServers } from '../../../utils/turn';

// For Native, we would need react-native-webrtc. 
// For now, we'll implement the Web logic and provide stubs for Native 
// until the user confirms they can install the native dependency.
let RTCPeerConnection: any;
let RTCSessionDescription: any;
let RTCIceCandidate: any;
let mediaDevices: any;

// Attempt to load native WebRTC if on mobile
if (Platform.OS !== 'web') {
  try {
    // We use a dynamic require to avoid bundling errors if the library is missing
    const WebRTC = require('react-native-webrtc');
    RTCPeerConnection = WebRTC.RTCPeerConnection;
    RTCSessionDescription = WebRTC.RTCSessionDescription;
    RTCIceCandidate = WebRTC.RTCIceCandidate;
    mediaDevices = WebRTC.mediaDevices;
    console.log('[WebRTC] Native react-native-webrtc module found and loaded.');
  } catch (e) {
    console.warn('[WebRTC] Native react-native-webrtc module not found. Signaling will work but media will fail.');
  }
}

if (Platform.OS === 'web') {
  RTCPeerConnection = window.RTCPeerConnection;
  RTCSessionDescription = window.RTCSessionDescription;
  RTCIceCandidate = window.RTCIceCandidate;
  mediaDevices = navigator.mediaDevices;
}

interface UseWebRTCOptions {
  socket: Socket | null;
  userId: string;
  targetId: string | null;
  initialOffer?: any;
  onRemoteStream?: (stream: any) => void;
  onCallEnded?: () => void;
  onConnectionStateChange?: (state: string) => void;
  onRemoteTrackStateChange?: (data: { type: 'audio' | 'video'; enabled: boolean }) => void;
  callType?: 'audio' | 'video';
  sentViaStaffId?: string;
  roomId: string | null;
}

function preferVideoCodecInSdp(sdp: string, codecName: string) {
  try {
    const lines = sdp.split('\r\n');
    const mLineIndex = lines.findIndex((line) => line.startsWith('m=video '));
    if (mLineIndex === -1) return sdp;

    const codecRegex = new RegExp(`^a=rtpmap:(\\d+)\\s${codecName}\/`, 'i');
    const preferredPayloads = lines
      .map((line) => {
        const match = line.match(codecRegex);
        return match ? match[1] : null;
      })
      .filter((pt): pt is string => !!pt);

    if (preferredPayloads.length === 0) return sdp;

    const mLineParts = lines[mLineIndex].split(' ');
    if (mLineParts.length <= 3) return sdp;

    const header = mLineParts.slice(0, 3);
    const payloads = mLineParts.slice(3);
    const preferredSet = new Set(preferredPayloads);
    const reorderedPayloads = [
      ...payloads.filter((pt) => preferredSet.has(pt)),
      ...payloads.filter((pt) => !preferredSet.has(pt)),
    ];

    lines[mLineIndex] = [...header, ...reorderedPayloads].join(' ');
    return lines.join('\r\n');
  } catch (error) {
    console.warn('[WebRTC] Failed to reorder SDP codecs:', error);
    return sdp;
  }
}

export function useWebRTC({
  socket,
  userId,
  targetId,
  initialOffer,
  onRemoteStream,
  onCallEnded,
  onConnectionStateChange,
  onRemoteTrackStateChange,
  callType = 'video',
  sentViaStaffId,
  roomId
}: UseWebRTCOptions) {
  const { showToast } = useToast();
  const [localStream, setLocalStream] = useState<any>(null);
  const [remoteStream, setRemoteStream] = useState<any>(null);
  const [connectionState, setConnectionState] = useState<string>('new');
  const [trackUpdateTrigger, setTrackUpdateTrigger] = useState(0);
  const pcRef = useRef<any>(null);
  const localStreamRef = useRef<any>(null);
  const remoteStreamRef = useRef<any>(null);
  const hasHandledInitialOffer = useRef(false);
  const reconnectAttempts = useRef(0);
  const maxReconnectAttempts = 3;
  const iceCandidatesQueue = useRef<any[]>([]);
  const intentionalEndRef = useRef(false);
  const currentTargetIdRef = useRef(targetId);

  // Sync currentTargetIdRef whenever targetId prop changes
  useEffect(() => {
    currentTargetIdRef.current = targetId;
  }, [targetId]);

  // Use refs for callbacks to prevent re-initialization loops
  const onRemoteStreamRef = useRef(onRemoteStream);
  const onCallEndedRef = useRef(onCallEnded);
  const onConnectionStateChangeRef = useRef(onConnectionStateChange);
  const onRemoteTrackStateChangeRef = useRef(onRemoteTrackStateChange);

  useEffect(() => { onRemoteStreamRef.current = onRemoteStream; }, [onRemoteStream]);
  useEffect(() => { onCallEndedRef.current = onCallEnded; }, [onCallEnded]);
  useEffect(() => { onConnectionStateChangeRef.current = onConnectionStateChange; }, [onConnectionStateChange]);
  useEffect(() => { onRemoteTrackStateChangeRef.current = onRemoteTrackStateChange; }, [onRemoteTrackStateChange]);

  const handleConnectionFailure = useCallback(() => {
    if (reconnectAttempts.current >= maxReconnectAttempts) {
      console.error('[WebRTC] Max reconnection attempts reached. Ending call.');
      showToast('Unable to establish connection. Call ended.', 'error');
      cleanup();
      if (onCallEndedRef.current) onCallEndedRef.current();
      return;
    }

    reconnectAttempts.current += 1;
    console.log(`[WebRTC] Reconnection attempt ${reconnectAttempts.current}/${maxReconnectAttempts}`);

    // Attempt ICE restart
    if (pcRef.current) {
      console.log('[WebRTC] Attempting ICE restart...');
      pcRef.current.restartIce();
    }
  }, [onCallEnded]);

  const cleanup = useCallback(() => {
    console.log('[WebRTC] Cleaning up WebRTC resources...');
    intentionalEndRef.current = true; // Prevent reconnection attempts
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track: any) => track.stop());
      localStreamRef.current = null;
      setLocalStream(null);
    }
    remoteStreamRef.current = null;
    iceCandidatesQueue.current = [];
    hasHandledInitialOffer.current = false;
    setRemoteStream(null);
    setConnectionState('closed');
    reconnectAttempts.current = 0;
  }, []);

  const createPeerConnection = useCallback(async () => {
    // Reset intentional end flag for new connection
    intentionalEndRef.current = false;

    // Always close existing connection before creating new one
    if (pcRef.current) {
      console.log('[WebRTC] Closing existing PeerConnection before creating new one');
      try {
        pcRef.current.close();
      } catch (e) {
        console.warn('[WebRTC] Error closing existing PC:', e);
      }
      pcRef.current = null;
    }

    if (!RTCPeerConnection) {
      const errorMsg = '[WebRTC] RTCPeerConnection is not defined. On Native, ensure react-native-webrtc is installed and configured.';
      console.error(errorMsg);
      showToast('Video calls require react-native-webrtc on mobile.', 'error');
      return null;
    }

    console.log('[WebRTC] Creating RTCPeerConnection with dynamic TURN servers...');

    // Fetch TURN servers from Metered API
    const iceServers = await getTurnServers();

    const pc = new RTCPeerConnection({ iceServers });

    pc.onicecandidate = (event: any) => {
      if (event.candidate && socket && targetId) {
        console.log('[WebRTC] ICE candidate:', event.candidate.type, event.candidate.protocol);
        socket.emit('call:ice-candidate', {
          targetId,
          candidate: event.candidate,
        });
      } else if (!event.candidate) {
        console.log('[WebRTC] ICE gathering complete');
      }
    };

    // Monitor ICE connection state
    pc.oniceconnectionstatechange = () => {
      const state = pc.iceConnectionState;
      console.log('[WebRTC] ICE Connection State:', state);

      if (state === 'failed' || state === 'disconnected') {
        if (intentionalEndRef.current) {
          console.log('[WebRTC] ICE disconnected after intentional end – ignoring.');
          return;
        }
        console.warn('[WebRTC] ICE connection failed/disconnected. Attempting to reconnect...');
        handleConnectionFailure();
      } else if (state === 'connected' || state === 'completed') {
        console.log('[WebRTC] ICE connection established successfully');
        reconnectAttempts.current = 0; // Reset reconnect attempts on success
      }
    };

    // Monitor overall connection state
    pc.onconnectionstatechange = () => {
      const state = pc.connectionState;
      console.log(`[WebRTC] Connection State: ${state}, Signaling State: ${pc.signalingState}, Ice Connection State: ${pc.iceConnectionState}`);
      setConnectionState(state);

      if (onConnectionStateChangeRef.current) {
        onConnectionStateChangeRef.current(state);
      }

      if (state === 'failed') {
        if (intentionalEndRef.current) {
          console.log('[WebRTC] Connection failed after intentional end – ignoring.');
          return;
        }
        console.error('[WebRTC] Connection failed completely');
        showToast('Call connection failed. Please try again.', 'error');
        handleConnectionFailure();
      } else if (state === 'disconnected') {
        if (intentionalEndRef.current) {
          console.log('[WebRTC] Connection disconnected after intentional end – ignoring.');
          return;
        }
        console.warn('[WebRTC] Connection disconnected');
        showToast('Connection lost. Reconnecting...', 'info');
      } else if (state === 'connected') {
        console.log('[WebRTC] Connection established successfully');
      }
    };

    // Monitor ICE gathering state
    pc.onicegatheringstatechange = () => {
      console.log('[WebRTC] ICE Gathering State:', pc.iceGatheringState);
    };

    // Use ontrack for both web and native (onaddstream is deprecated but useful fallback for native)
    pc.ontrack = (event: any) => {
      const kind = event.track?.kind;
      console.log(`[WebRTC] Received remote track: ${kind}`);

      if (event.track) {
        if (onRemoteTrackStateChangeRef.current && (kind === 'audio' || kind === 'video')) {
          onRemoteTrackStateChangeRef.current({
            type: kind,
            enabled: event.track.enabled && event.track.readyState !== 'ended',
          });
        }

        event.track.onmute = () => {
          console.log(`[WebRTC] Remote track muted: ${kind}`);
          if (onRemoteTrackStateChangeRef.current && kind === 'audio') {
            onRemoteTrackStateChangeRef.current({ type: 'audio', enabled: false });
          }
          setTrackUpdateTrigger(prev => prev + 1);
        };
        event.track.onunmute = () => {
          console.log(`[WebRTC] Remote track unmuted: ${kind}`);
          if (onRemoteTrackStateChangeRef.current && kind === 'audio') {
            onRemoteTrackStateChangeRef.current({ type: 'audio', enabled: true });
          }
          if (onRemoteTrackStateChangeRef.current && kind === 'video') {
            onRemoteTrackStateChangeRef.current({ type: 'video', enabled: true });
          }
          setTrackUpdateTrigger(prev => prev + 1);
        };
        event.track.onended = () => {
          console.log(`[WebRTC] Remote track ended: ${kind}`);
          if (onRemoteTrackStateChangeRef.current && kind === 'audio') {
            onRemoteTrackStateChangeRef.current({ type: 'audio', enabled: false });
          }
          if (onRemoteTrackStateChangeRef.current && kind === 'video') {
            onRemoteTrackStateChangeRef.current({ type: 'video', enabled: false });
          }
          setTrackUpdateTrigger(prev => prev + 1);
        };
      }

      let stream = event.streams?.[0];

      // Fallback 1: Try getRemoteStreams for native
      if (!stream && pc.getRemoteStreams) {
        stream = pc.getRemoteStreams()[0];
      }

      // Primary path: stream is provided by ontrack/onaddstream-compatible implementations
      if (stream) {
        console.log('[WebRTC] Remote stream available from event:', stream.id, 'tracks:', stream.getTracks().map((t: any) => `${t.kind}:${t.readyState}`));
        remoteStreamRef.current = stream;
        setRemoteStream(stream);
        setTrackUpdateTrigger(prev => prev + 1);
        if (onRemoteStreamRef.current) onRemoteStreamRef.current(stream);
        return;
      }

      // Fallback 2: Create/extend MediaStream from incoming track when event.streams is empty
      if (event.track) {
        console.log('[WebRTC] No stream in event, creating/updating MediaStream from track');

        if (!remoteStreamRef.current && typeof MediaStream !== 'undefined') {
          const newStream = new MediaStream([event.track]);
          console.log('[WebRTC] Created new remote stream from single track:', newStream.id);
          remoteStreamRef.current = newStream;
          setRemoteStream(newStream);
          setTrackUpdateTrigger(prev => prev + 1);
          if (onRemoteStreamRef.current) onRemoteStreamRef.current(newStream);
          return;
        }

        if (remoteStreamRef.current) {
          const existingTracks = remoteStreamRef.current.getTracks();
          const trackExists = existingTracks.some((t: any) => t.id === event.track.id);

          if (!trackExists) {
            console.log('[WebRTC] Adding', event.track.kind, 'track to existing remote stream');
            if (typeof MediaStream !== 'undefined') {
              const rebuiltStream = new MediaStream(existingTracks);
              rebuiltStream.addTrack(event.track);
              console.log('[WebRTC] Rebuilt remote stream with tracks:', rebuiltStream.getTracks().map((t: any) => `${t.kind}:${t.readyState}`));
              remoteStreamRef.current = rebuiltStream;
              setRemoteStream(rebuiltStream);
              setTrackUpdateTrigger(prev => prev + 1);
              if (onRemoteStreamRef.current) onRemoteStreamRef.current(rebuiltStream);
            } else {
              remoteStreamRef.current.addTrack(event.track);
              setRemoteStream(remoteStreamRef.current);
              setTrackUpdateTrigger(prev => prev + 1);
              if (onRemoteStreamRef.current) onRemoteStreamRef.current(remoteStreamRef.current);
            }
          } else {
            console.log('[WebRTC] Track already exists on remote stream, skipping add:', event.track.id);
          }
        } else {
          console.warn('[WebRTC] No existing remote stream and MediaStream unavailable, cannot attach track');
        }
      }
    };

    // Fallback for older implementations or when addStream is used
    if (pc.onaddstream !== undefined) {
      pc.onaddstream = (event: any) => {
        console.log('[WebRTC] Received remote stream via onaddstream:', event.stream?.id);
        if (event.stream) {
          console.log('[WebRTC] Remote stream tracks (onaddstream):', event.stream.getTracks().length);
          remoteStreamRef.current = event.stream;
          setRemoteStream(event.stream);
          setTrackUpdateTrigger(prev => prev + 1);
          if (onRemoteStreamRef.current) onRemoteStreamRef.current(event.stream);
        }
      };
    } else {
      console.log('[WebRTC] onaddstream not supported on this platform');
    }

    pc.onsignalingstatechange = () => {
      console.log(`[WebRTC] Signaling State Changed: ${pc.signalingState}`);
    };

    pcRef.current = pc;
    return pc;
  }, [socket, targetId, getTurnServers]);

  const startLocalStream = useCallback(async () => {
    try {
      // Reuse existing stream if active
      if (localStreamRef.current) {
        console.log('[WebRTC] Using existing local stream');
        return localStreamRef.current;
      }

      // Messenger-style behavior: Always request both audio and video permission at start 
      // so switch to video is instant and doesn't require renegotiation or extra popups.
      // Privacy is handled in useCall.ts which disables the track immediately for audio calls.
      const shouldRequestVideo = true;
      console.log('[WebRTC] Starting local stream. Platform:', Platform.OS, 'Requesting Video:', shouldRequestVideo);

      if (Platform.OS === 'web') {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          console.error('[WebRTC] mediaDevices.getUserMedia not supported on this browser/context');
          showToast('Media devices not supported (Check HTTPS or browser permissions)', 'error');
          return null;
        }

        const attemptConstraints = async (constraints: MediaStreamConstraints) => {
          try {
            const stream = await navigator.mediaDevices.getUserMedia(constraints);
            return stream;
          } catch (err: any) {
            console.warn('[WebRTC] getUserMedia failed, constraints:', constraints, 'error:', err?.name || err);
            throw err;
          }
        };

        let stream: MediaStream | null = null;
        try {
          stream = await attemptConstraints({ video: true, audio: true });
        } catch (err: any) {
          // If both fail, retry audio-only as last resort
          if (err?.name === 'NotFoundError' || err?.name === 'OverconstrainedError' || err?.name === 'NotAllowedError') {
            try {
              stream = await attemptConstraints({ video: false, audio: true });
              showToast('Camera not available. Continuing with audio-only.', 'info');
            } catch (err2) {
              console.error('[WebRTC] Audio-only fallback failed:', err2);
            }
          }
        }

        if (stream) {
          console.log('[WebRTC] Local stream acquired (Web):', stream.id);
          const isVideoCall = callType === 'video';
          stream.getTracks().forEach((track: any) => {
            console.log(`[WebRTC] Local track (Web): ${track.kind}, Enabled: ${track.enabled}, ReadyState: ${track.readyState}`);
            // For audio calls, explicitly ensure any accidentally acquired video track is disabled (though getUserMedia(video: false) should prevent it)
            if (track.kind === 'video' && !isVideoCall) {
              track.enabled = false;
              // Messenger Style: We don't stop the track so it's ready to flip back on
            } else {
              track.enabled = true;
            }
            track.onmute = () => console.log(`[WebRTC] Local track muted (Web): ${track.kind}`);
            track.onunmute = () => console.log(`[WebRTC] Local track unmuted (Web): ${track.kind}`);
          });
          localStreamRef.current = stream;
          setLocalStream(stream);
        }
        return stream;
      }

      // Native handled by react-native-webrtc (when installed)
      if (mediaDevices && mediaDevices.getUserMedia) {
        console.log('[WebRTC] Using native mediaDevices from react-native-webrtc');
        let stream: any = null;
        try {
          // Always request both on native too for switchability
          stream = await mediaDevices.getUserMedia({
            audio: true,
            video: {
              facingMode: 'user',
              width: 640,
              height: 480,
              frameRate: 30
            }
          });
        } catch (err: any) {
          console.warn('[WebRTC] Native getUserMedia failed, retrying audio-only', err?.name || err);
          try {
            stream = await mediaDevices.getUserMedia({ audio: true, video: false });
            showToast('Camera not available. Continuing with audio-only.', 'info');
          } catch (err2) {
            console.error('[WebRTC] Native audio-only fallback failed:', err2);
          }
        }

        if (stream) {
          console.log('[WebRTC] Local stream acquired (Native):', stream.id);
          const isVideoCall = callType === 'video';
          stream.getTracks().forEach((track: any) => {
            console.log(`[WebRTC] Local track (Native): ${track.kind}, Enabled: ${track.enabled}, ReadyState: ${track.readyState}`);
            if (track.kind === 'video' && !isVideoCall) {
              track.enabled = false;
            } else {
              track.enabled = true;
            }
            track.onmute = () => console.log(`[WebRTC] Local track muted (Native): ${track.kind}`);
            track.onunmute = () => console.log(`[WebRTC] Local track unmuted (Native): ${track.kind}`);
          });
          localStreamRef.current = stream;
          setLocalStream(stream);
        }
        return stream;
      } else {
        console.warn('[WebRTC] Native mediaDevices not available. Install react-native-webrtc and rebuild.');
        showToast('Media access requires native library on this platform', 'error');
        return null;
      }
    } catch (error) {
      console.error('[WebRTC] Error accessing media devices:', error);
      showToast('Could not access microphone/camera.', 'error');
      return null;
    }
  }, [callType, showToast]);

  const initiateCall = useCallback(async () => {
    if (!targetId || !socket) {
      console.warn('[WebRTC] Cannot initiate call: missing targetId or socket', { targetId, socket: !!socket });
      return;
    }

    try {
      console.log('[WebRTC] Initiating call to', targetId, 'from platform:', Platform.OS);

      // Ensure clean state before initiating
      if (pcRef.current) {
        console.log('[WebRTC] Cleaning up existing connection before initiating');
        cleanup();
      }

      // Start local stream first
      const stream = await startLocalStream();
      if (!stream) {
        console.error('[WebRTC] No local media available; aborting call initiation');
        showToast('Unable to access camera/mic for call.', 'error');
        cleanup();
        return;
      }

      // Create peer connection
      const pc = await createPeerConnection();
      pcRef.current = pc;

      if (!pc) {
        console.warn('[WebRTC] PeerConnection could not be created. Falling back to SIGNAL-ONLY call.');
        socket.emit('call:initiate', {
          targetId,
          offer: { type: 'offer', sdp: 'dummy-sdp-for-testing-signaling' },
          type: callType
        });
        return;
      }

      // Add local stream to peer connection
      if (stream) {
        console.log('[WebRTC] Adding local tracks to PC. Track count:', stream.getTracks().length);

        try {
          // Always use addTrack for maximum compatibility (works on both web and native)
          // This ensures web browsers receive tracks via ontrack event
          if (pc.addTrack) {
            console.log('[WebRTC] Using addTrack (platform:', Platform.OS, ')');
            stream.getTracks().forEach((track: any) => {
              console.log('[WebRTC] Adding track via addTrack:', track.kind, 'stream:', stream.id);
              pc.addTrack(track, stream);
            });
          } else if (pc.addStream) {
            // Fallback to addStream only if addTrack not available
            console.log('[WebRTC] Falling back to addStream');
            pc.addStream(stream);
          } else {
            console.warn('[WebRTC] No method available to add tracks');
          }
        } catch (error) {
          console.error('[WebRTC] Error adding tracks to PC:', error);
        }
      } else {
        console.warn('[WebRTC] No local stream available to add tracks');
      }

      try {
        console.log('[WebRTC] Creating offer...');
        const offer = await pc.createOffer();
        const preferredOffer = offer?.sdp
          ? { ...offer, sdp: preferVideoCodecInSdp(offer.sdp, 'VP8') }
          : offer;
        await pc.setLocalDescription(preferredOffer);

        console.log('[WebRTC] Emitting call:initiate to', targetId);
        socket.emit('call:initiate', {
          targetId,
          offer: preferredOffer,
          type: callType,
          sentViaStaffId
        });
      } catch (error) {
        console.error('[WebRTC] Error creating offer:', error);
      }
    } catch (error) {
      console.error('[WebRTC] Error creating offer:', error);
    }
  }, [targetId, socket, cleanup, startLocalStream, createPeerConnection, sentViaStaffId]);

  const handleOffer = useCallback(async (offer: any) => {
    if (!socket || !targetId) return;

    console.log('[WebRTC] Handling received offer from', targetId, 'on platform:', Platform.OS);

    // Ensure clean state before answering
    if (pcRef.current) {
      console.log('[WebRTC] Cleaning up existing connection before answering');
      cleanup();
    }

    const pc = await createPeerConnection();
    pcRef.current = pc;

    if (!pc) {
      console.warn('[WebRTC] PeerConnection could not be created for answer. Falling back to SIGNAL-ONLY response.');
      socket.emit('call:respond', {
        targetId,
        answer: { type: 'answer', sdp: 'dummy-sdp-for-testing-signaling' }
      });
      return;
    }

    try {
      if (RTCSessionDescription) {
        console.log('[WebRTC] Setting remote description from offer before adding local tracks');
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        if (pc.getTransceivers) {
          const transceivers = pc.getTransceivers();
          console.log('[WebRTC] Transceivers after setRemoteDescription:', transceivers.map((t: any) => ({
            mid: t.mid,
            direction: t.direction,
            currentDirection: t.currentDirection,
            senderKind: t.sender?.track?.kind,
            receiverKind: t.receiver?.track?.kind
          })));
        }
        await processIceQueue();
      } else {
        console.warn('[WebRTC] RTCSessionDescription missing, skipping setRemoteDescription (Signal-Only)');
      }

      const stream = await startLocalStream();
      if (!stream) {
        console.error('[WebRTC] No local stream available for answer; aborting');
        showToast('Unable to access camera/mic for call.', 'error');
        cleanup();
        return;
      }

      console.log('[WebRTC] Adding local tracks to PC for answer. Track count:', stream.getTracks().length);

      try {
        // Always use addTrack for maximum compatibility (works on both web and native)
        if (pc.addTrack) {
          console.log('[WebRTC] Using addTrack (answer, platform:', Platform.OS, ')');
          stream.getTracks().forEach((track: any) => {
            console.log('[WebRTC] Adding track via addTrack (answer):', track.kind, 'stream:', stream.id);
            pc.addTrack(track, stream);
          });
          if (pc.getTransceivers) {
            const transceivers = pc.getTransceivers();
            console.log('[WebRTC] Transceivers after addTrack(answer):', transceivers.map((t: any) => ({
              mid: t.mid,
              direction: t.direction,
              currentDirection: t.currentDirection,
              senderKind: t.sender?.track?.kind,
              receiverKind: t.receiver?.track?.kind
            })));
          }
        } else if (pc.addStream) {
          // Fallback to addStream only if addTrack not available
          console.log('[WebRTC] Falling back to addStream (answer)');
          pc.addStream(stream);
        } else {
          console.warn('[WebRTC] No method available to add tracks (answer)');
        }
      } catch (error) {
        console.error('[WebRTC] Error adding tracks to PC for answer:', error);
      }

      const answer = await pc.createAnswer();
      const preferredAnswer = answer?.sdp
        ? { ...answer, sdp: preferVideoCodecInSdp(answer.sdp, 'VP8') }
        : answer;

      if (RTCSessionDescription) {
        await pc.setLocalDescription(preferredAnswer);
      } else {
        console.warn('[WebRTC] RTCSessionDescription missing, skipping setLocalDescription (Signal-Only)');
      }

      console.log('[WebRTC] Emitting call:respond with answer to', targetId);
      socket.emit('call:respond', {
        targetId,
        answer: preferredAnswer
      });
    } catch (error) {
      console.error('[WebRTC] Error handling offer:', error);
      // Even if it fails, try to respond if in signal-only mode
      if (!RTCSessionDescription) {
        console.log('[WebRTC] Attempting fallback signal-only response after error');
        socket.emit('call:respond', {
          targetId,
          answer: { type: 'answer', sdp: 'dummy-sdp-after-error' }
        });
      }
    }
  }, [socket, targetId, cleanup, startLocalStream, createPeerConnection]);

  const handleAnswer = useCallback(async (answer: any) => {
    if (pcRef.current && RTCSessionDescription) {
      try {
        await pcRef.current.setRemoteDescription(new RTCSessionDescription(answer));
        console.log('[WebRTC] Successfully set remote description from answer');
        await processIceQueue();
      } catch (e) {
        console.error('[WebRTC] Error setting remote description from answer:', e);
      }
    } else {
      console.warn('[WebRTC] Skipping handleAnswer: PC missing or RTCSessionDescription undefined');
    }
  }, []);

  const addIceCandidateSafely = useCallback(async (candidate: any) => {
    if (!pcRef.current || !candidate) return;

    try {
      // Some web runtimes accept plain RTCIceCandidateInit objects directly.
      if (RTCIceCandidate) {
        await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate));
      } else {
        await pcRef.current.addIceCandidate(candidate);
      }
      console.log('[WebRTC] Successfully added ICE candidate');
    } catch (e) {
      console.error('[WebRTC] Error adding ICE candidate:', e);
    }
  }, []);

  const processIceQueue = useCallback(async () => {
    if (!pcRef.current || iceCandidatesQueue.current.length === 0) return;

    if (!pcRef.current.remoteDescription || !pcRef.current.remoteDescription.type) {
      console.log('[WebRTC] Remote description still missing, keeping ICE queue intact');
      return;
    }

    console.log(`[WebRTC] Processing ${iceCandidatesQueue.current.length} queued ICE candidates`);
    while (iceCandidatesQueue.current.length > 0) {
      const candidate = iceCandidatesQueue.current.shift();
      await addIceCandidateSafely(candidate);
    }
  }, [addIceCandidateSafely]);

  const handleIceCandidate = useCallback(async (candidate: any) => {
    if (!candidate) return;

    if (!pcRef.current) {
      console.log('[WebRTC] PeerConnection not ready yet, queuing ICE candidate');
      iceCandidatesQueue.current.push(candidate);
      return;
    }

    if (!pcRef.current.remoteDescription || !pcRef.current.remoteDescription.type) {
      console.log('[WebRTC] Remote description not set yet, queuing ICE candidate');
      iceCandidatesQueue.current.push(candidate);
      return;
    }

    await addIceCandidateSafely(candidate);
  }, [addIceCandidateSafely]);

  useEffect(() => {
    if (socket && targetId && initialOffer && !hasHandledInitialOffer.current) {
      hasHandledInitialOffer.current = true;
      handleOffer(initialOffer);
    }
  }, [socket, targetId, initialOffer, handleOffer]);

  const handleOfferEvent = useCallback(({ from, offer, roomId: msgRoomId }: any) => {
    // 🔑 ROOM-BASED CONTINUITY: If a new offer arrives for the SAME room, 
    // accept it regardless of 'from' ID (Doctor taking over for Staff).
    const myRoomId = roomId; 
    const isCorrectRoom = msgRoomId && myRoomId && String(msgRoomId) === String(myRoomId);
    
    if (from === currentTargetIdRef.current || isCorrectRoom) {
      if (isCorrectRoom && from !== currentTargetIdRef.current) {
          console.log(`🔄 [WebRTC] Room Continuity: Switching target from ${currentTargetIdRef.current} to ${from}`);
          currentTargetIdRef.current = from;
      }
      handleOffer(offer);
    }
  }, [handleOffer, roomId]);

  const handleAnswerEvent = useCallback(({ from, answer }: any) => {
    if (from === currentTargetIdRef.current) {
      handleAnswer(answer);
    }
  }, [handleAnswer]);

  const handleIceCandidateEvent = useCallback(({ from, candidate }: any) => {
    if (from === currentTargetIdRef.current) {
      handleIceCandidate(candidate);
    }
  }, [handleIceCandidate]);

  const handleTrackStateEvent = useCallback(({ from, type, enabled }: any) => {
    if (from === currentTargetIdRef.current && onRemoteTrackStateChangeRef.current) {
      onRemoteTrackStateChangeRef.current({ type, enabled });
      setTrackUpdateTrigger(prev => prev + 1);
    }
  }, []);

  const handleEndedEvent = useCallback(({ from, wasTakeover }: any) => {
    console.log('[WebRTC] Call termination event. wasTakeover:', wasTakeover);
    
    if (wasTakeover) {
        // 🛡️ DO NOT trigger onCallEnded yet. We are waiting for the doctor takeover.
        console.log('[WebRTC] Call is being taken over. Cleaning up current PeerConnection...');
        cleanup();
        return;
    }

    cleanup();
    if (onCallEndedRef.current) onCallEndedRef.current();
  }, [cleanup]);

  useEffect(() => {
    if (!socket) return;

    socket.on('call:offer', handleOfferEvent);
    socket.on('call:answer', handleAnswerEvent);
    socket.on('call:ice-candidate', handleIceCandidateEvent);
    socket.on('call:track-state', handleTrackStateEvent);
    socket.on('call:ended', handleEndedEvent);
    socket.on('call:end', handleEndedEvent);
    socket.on('call:dismissed', handleEndedEvent);

    return () => {
      socket.off('call:offer', handleOfferEvent);
      socket.off('call:answer', handleAnswerEvent);
      socket.off('call:ice-candidate', handleIceCandidateEvent);
      socket.off('call:track-state', handleTrackStateEvent);
      socket.off('call:ended', handleEndedEvent);
      socket.off('call:end', handleEndedEvent);
      socket.off('call:dismissed', handleEndedEvent);
    };
  }, [socket, handleOfferEvent, handleAnswerEvent, handleIceCandidateEvent, handleTrackStateEvent, handleEndedEvent]);

  // Ensure all state is reset when the hook unmounts or dependencies change
  useEffect(() => {
    return () => {
      cleanup();
    };
  }, [cleanup]);

  return {
    localStream,
    remoteStream,
    trackUpdateTrigger,
    initiateCall,
    endCall: cleanup,
    cleanup,
  };
}
