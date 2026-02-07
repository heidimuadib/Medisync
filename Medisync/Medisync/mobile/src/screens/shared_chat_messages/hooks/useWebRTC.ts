import { useEffect, useRef, useState, useCallback } from 'react';
import { Platform } from 'react-native';
import { Socket } from 'socket.io-client';
import { useToast } from '../../../context/ToastContext';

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
}

export function useWebRTC({ socket, userId, targetId, initialOffer, onRemoteStream, onCallEnded, onConnectionStateChange }: UseWebRTCOptions) {
  const { showToast } = useToast();
  const [localStream, setLocalStream] = useState<any>(null);
  const [remoteStream, setRemoteStream] = useState<any>(null);
  const [connectionState, setConnectionState] = useState<string>('new');
  const pcRef = useRef<any>(null);
  const localStreamRef = useRef<any>(null);
  const hasHandledInitialOffer = useRef(false);
  const reconnectAttempts = useRef(0);
  const maxReconnectAttempts = 3;

  const handleConnectionFailure = useCallback(() => {
    if (reconnectAttempts.current >= maxReconnectAttempts) {
      console.error('[WebRTC] Max reconnection attempts reached. Ending call.');
      showToast('Unable to establish connection. Call ended.', 'error');
      cleanup();
      if (onCallEnded) onCallEnded();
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
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track: any) => track.stop());
      localStreamRef.current = null;
      setLocalStream(null);
    }
    setRemoteStream(null);
    setConnectionState('closed');
    reconnectAttempts.current = 0;
  }, []);

  const createPeerConnection = useCallback(() => {
    if (!RTCPeerConnection) {
      const errorMsg = '[WebRTC] RTCPeerConnection is not defined. On Native, ensure react-native-webrtc is installed and configured.';
      console.error(errorMsg);
      showToast('Video calls require react-native-webrtc on mobile.', 'error');
      return null;
    }

    console.log('[WebRTC] Creating RTCPeerConnection with STUN/TURN servers...');
    
    // Get TURN credentials from environment variables
    // For now, using free Metered.ca TURN servers as fallback
    // Replace with your own TURN server in production
    const turnUsername = process.env.TURN_USERNAME || 'metered';
    const turnCredential = process.env.TURN_CREDENTIAL || 'metered';
    const turnUrls = process.env.TURN_URLS ? process.env.TURN_URLS.split(',') : [
      'turn:a.relay.metered.ca:80',
      'turn:a.relay.metered.ca:80?transport=tcp',
      'turn:a.relay.metered.ca:443',
      'turn:a.relay.metered.ca:443?transport=tcp'
    ];
    
    const pc = new RTCPeerConnection({
      iceServers: [
        // STUN servers for NAT traversal
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        // TURN servers for relaying when direct connection fails
        {
          urls: turnUrls,
          username: turnUsername,
          credential: turnCredential
        }
      ],
      iceCandidatePoolSize: 10,
    });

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
      console.log('[WebRTC] Connection State:', state);
      setConnectionState(state);
      
      if (onConnectionStateChange) {
        onConnectionStateChange(state);
      }
      
      if (state === 'failed') {
        console.error('[WebRTC] Connection failed completely');
        showToast('Call connection failed. Please try again.', 'error');
        handleConnectionFailure();
      } else if (state === 'disconnected') {
        console.warn('[WebRTC] Connection disconnected');
        showToast('Connection lost. Reconnecting...', 'info');
      } else if (state === 'connected') {
        console.log('[WebRTC] Connection established successfully');
        showToast('Call connected', 'success');
      }
    };

    // Monitor ICE gathering state
    pc.onicegatheringstatechange = () => {
      console.log('[WebRTC] ICE Gathering State:', pc.iceGatheringState);
    };

    // Use ontrack for both web and native (onaddstream is deprecated)
    pc.ontrack = (event: any) => {
      console.log('[WebRTC] Received remote stream via ontrack:', event.streams[0]?.id);
      console.log('[WebRTC] Platform:', Platform.OS, 'Stream type:', typeof event.streams[0]);
      const stream = event.streams[0];
      if (stream) {
        console.log('[WebRTC] Remote stream tracks:', stream.getTracks().length);
        console.log('[WebRTC] Stream has toURL:', typeof stream.toURL);
        
        // For native, the stream from ontrack should already be a native stream object
        // For web, it's a MediaStream object
        setRemoteStream(stream);
        if (onRemoteStream) onRemoteStream(stream);
      }
    };

    pcRef.current = pc;
    return pc;
  }, [socket, targetId, onRemoteStream]);

  const startLocalStream = async () => {
    try {
      // Reuse existing stream if active
      if (localStreamRef.current) {
        console.log('[WebRTC] Using existing local stream');
        return localStreamRef.current;
      }

      console.log('[WebRTC] Starting local stream. Platform:', Platform.OS);
      
      if (Platform.OS === 'web') {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          console.error('[WebRTC] mediaDevices.getUserMedia not supported on this browser/context');
          showToast('Media devices not supported (Check HTTPS or browser permissions)', 'error');
          return null;
        }
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        if (stream) {
          console.log('[WebRTC] Local stream acquired (Web):', stream.id, 'Tracks:', stream.getTracks().length);
          localStreamRef.current = stream;
          setLocalStream(stream);
        }
        return stream;
      }
      
      // Native handled by react-native-webrtc (when installed)
      if (mediaDevices && mediaDevices.getUserMedia) {
        console.log('[WebRTC] Using native mediaDevices from react-native-webrtc');
        const stream = await mediaDevices.getUserMedia({ 
          audio: true, 
          video: {
            facingMode: 'user',
            width: 640,
            height: 480,
            frameRate: 30
          } 
        });
        if (stream) {
          console.log('[WebRTC] Local stream acquired (Native):', stream.id, 'Tracks:', stream.getTracks().length);
          localStreamRef.current = stream;
          setLocalStream(stream);
        }
        return stream;
      } else {
        console.warn('[WebRTC] Native mediaDevices not available. Install react-native-webrtc and rebuild.');
        showToast('Camera access requires react-native-webrtc native library', 'error');
        return null;
      }
    } catch (error) {
      console.error('[WebRTC] Error accessing media devices:', error);
      showToast('Could not access camera/microphone.', 'error');
      return null;
    }
  };

  const initiateCall = async () => {
    if (!targetId || !socket) {
      console.warn('[WebRTC] Cannot initiate call: missing targetId or socket', { targetId, socket: !!socket });
      return;
    }

    try {
      console.log('[WebRTC] Initiating call to', targetId, 'from platform:', Platform.OS);
      
      // Start local stream first
      const stream = await startLocalStream();
      
      // Create peer connection
      const pc = createPeerConnection();
      pcRef.current = pc;

      if (!pc) {
        console.warn('[WebRTC] PeerConnection could not be created. Falling back to SIGNAL-ONLY call.');
        socket.emit('call:initiate', {
          targetId,
          offer: { type: 'offer', sdp: 'dummy-sdp-for-testing-signaling' },
          type: 'video'
        });
        return;
      }

      // Add local stream to peer connection
      if (stream) {
        console.log('[WebRTC] Adding local tracks to PC. Track count:', stream.getTracks().length);
        stream.getTracks().forEach((track: any) => {
          console.log('[WebRTC] Adding track:', track.kind, 'enabled:', track.enabled);
          pc.addTrack(track, stream);
        });
      } else {
        console.warn('[WebRTC] No local stream available to add tracks');
      }

      try {
        console.log('[WebRTC] Creating offer...');
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        
        console.log('[WebRTC] Emitting call:initiate to', targetId);
        socket.emit('call:initiate', {
          targetId,
          offer,
          type: 'video'
        });
      } catch (error) {
        console.error('[WebRTC] Error creating offer:', error);
      }
    } catch (error) {
      console.error('[WebRTC] Error creating offer:', error);
    }
  };

  const handleOffer = useCallback(async (offer: any) => {
    if (!socket || !targetId) return;

    console.log('[WebRTC] Handling received offer from', targetId, 'on platform:', Platform.OS);
    const stream = await startLocalStream();
    const pc = createPeerConnection();
    pcRef.current = pc;

    if (!pc) {
      console.warn('[WebRTC] PeerConnection could not be created for answer. Falling back to SIGNAL-ONLY response.');
      socket.emit('call:respond', {
        targetId,
        answer: { type: 'answer', sdp: 'dummy-sdp-for-testing-signaling' }
      });
      return;
    }

    if (stream) {
      console.log('[WebRTC] Adding local tracks to PC for answer. Track count:', stream.getTracks().length);
      stream.getTracks().forEach((track: any) => {
        console.log('[WebRTC] Adding track:', track.kind, 'enabled:', track.enabled);
        pc.addTrack(track, stream);
      });
    } else {
      console.warn('[WebRTC] No local stream available for answer');
    }

    try {
      if (RTCSessionDescription) {
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
      } else {
        console.warn('[WebRTC] RTCSessionDescription missing, skipping setRemoteDescription (Signal-Only)');
      }
      
      const answer = await pc.createAnswer();
      
      if (RTCSessionDescription) {
        await pc.setLocalDescription(answer);
      } else {
        console.warn('[WebRTC] RTCSessionDescription missing, skipping setLocalDescription (Signal-Only)');
      }
      
      console.log('[WebRTC] Emitting call:respond with answer to', targetId);
      socket.emit('call:respond', {
        targetId,
        answer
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
  }, [socket, targetId]);

  const handleAnswer = useCallback(async (answer: any) => {
    if (pcRef.current && RTCSessionDescription) {
      try {
        await pcRef.current.setRemoteDescription(new RTCSessionDescription(answer));
        console.log('[WebRTC] Successfully set remote description from answer');
      } catch (e) {
        console.error('[WebRTC] Error setting remote description from answer:', e);
      }
    } else {
      console.warn('[WebRTC] Skipping handleAnswer: PC missing or RTCSessionDescription undefined');
    }
  }, []);

  const handleIceCandidate = useCallback(async (candidate: any) => {
    if (pcRef.current && RTCIceCandidate) {
      try {
        await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate));
        console.log('[WebRTC] Successfully added ICE candidate');
      } catch (e) {
        console.error('[WebRTC] Error adding ICE candidate:', e);
      }
    } else {
      console.warn('[WebRTC] Skipping handleIceCandidate: PC missing or RTCIceCandidate undefined');
    }
  }, []);

  useEffect(() => {
    if (socket && targetId && initialOffer && !hasHandledInitialOffer.current) {
      hasHandledInitialOffer.current = true;
      handleOffer(initialOffer);
    }
  }, [socket, targetId, initialOffer, handleOffer]);

  useEffect(() => {
    if (!socket) return;

    socket.on('call:offer', ({ from, offer }) => {
      if (from === targetId) {
        handleOffer(offer);
      }
    });

    socket.on('call:answer', ({ from, answer }) => {
      if (from === targetId) {
        handleAnswer(answer);
      }
    });

    socket.on('call:ice-candidate', ({ from, candidate }) => {
      if (from === targetId) {
        handleIceCandidate(candidate);
      }
    });

    socket.on('call:ended', ({ from }) => {
      if (from === targetId) {
        cleanup();
        if (onCallEnded) onCallEnded();
      }
    });

    return () => {
      socket.off('call:offer');
      socket.off('call:answer');
      socket.off('call:ice-candidate');
      socket.off('call:ended');
    };
  }, [socket, targetId, handleOffer, handleAnswer, handleIceCandidate, cleanup, onCallEnded]);

  return {
    localStream,
    remoteStream,
    initiateCall,
    endCall: cleanup,
    cleanup,
  };
}
