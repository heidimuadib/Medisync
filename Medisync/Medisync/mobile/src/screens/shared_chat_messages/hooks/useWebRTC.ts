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
let RNMediaStream: any;

// Attempt to load native WebRTC if on mobile
if (Platform.OS !== 'web') {
  try {
    // We use a dynamic require to avoid bundling errors if the library is missing
    const WebRTC = require('react-native-webrtc');
    RTCPeerConnection = WebRTC.RTCPeerConnection;
    RTCSessionDescription = WebRTC.RTCSessionDescription;
    RTCIceCandidate = WebRTC.RTCIceCandidate;
    mediaDevices = WebRTC.mediaDevices;
    RNMediaStream = WebRTC.MediaStream;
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
    
    // Move preferred payloads to the front, preserve everything else
    const reorderedPayloads = [
      ...payloads.filter((pt) => preferredSet.has(pt)),
      ...payloads.filter((pt) => !preferredSet.has(pt)),
    ];

    lines[mLineIndex] = [...header, ...reorderedPayloads].join(' ');
    
    // Add specific H.264 profile-level-id compatible with both Android Hardware and Browser Software
    // 42e01f = Constrained Baseline Profile (CBP), Level 3.1
    // This is the most widely supported profile that works across almost all mobile browsers and android chips.
    if (codecName.toUpperCase() === 'H264' && preferredPayloads.length > 0) {
        const h264Params = 'a=fmtp:' + preferredPayloads[0] + ' profile-level-id=42e01f;level-asymmetry-allowed=1;packetization-mode=1';
        const h264LineIndex = lines.findIndex(l => l.startsWith('a=fmtp:' + preferredPayloads[0]));
        if (h264LineIndex !== -1) {
            lines[h264LineIndex] = h264Params;
        } else {
            lines.splice(mLineIndex + 1, 0, h264Params);
        }
    }

    // Add bitrate constraints to the SDP for mobile stability
    const bitrateLine = 'b=AS:1200'; // 1.2 Mbps max for mobile
    const bandwidthLimitLine = lines.find(l => l.startsWith('b=AS:'));
    if (!bandwidthLimitLine) {
        lines.splice(mLineIndex + 1, 0, bitrateLine);
    }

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
  const [iceServers, setIceServers] = useState<RTCIceServer[]>([]);

  // 1. Pre-fetch TURN credentials immediately on hook mount
  useEffect(() => {
    let mounted = true;
    getTurnServers().then(servers => {
      if (mounted) {
        setIceServers(servers);
        console.log('[WebRTC] Pre-fetched TURN servers ready.');
      }
    });
    return () => { mounted = false; };
  }, []);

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

    // 🛡️ Safety: If iceServers are empty (race condition on mount), fetch them now or use robust defaults
    let finalIceServers = iceServers;
    if (finalIceServers.length === 0) {
        console.log('[WebRTC] ICE servers state empty, fetching robust defaults...');
        try {
            // Attempt fast async fetch, but don't block forever if it hangs
            finalIceServers = await Promise.race([
                getTurnServers(),
                new Promise<RTCIceServer[]>((resolve) => setTimeout(() => resolve([]), 1500))
            ]);
            
            if (finalIceServers.length === 0) throw new Error('Timeout');
            setIceServers(finalIceServers);
        } catch (e) {
            console.warn('[WebRTC] FALLBACK: Use hardcoded STUN/TURN for LTE stability');
            finalIceServers = [
                { urls: 'stun:stun.l.google.com:19302' },
                { urls: 'stun:stun1.l.google.com:19302' },
                { urls: 'stun:stun.metered.ca:80' },
                // Dedicated fallback TURN for Medisync (Metered.ca Public Cloud)
                {
                    urls: 'turn:turn.metered.ca:80',
                    username: 'metered',
                    credential: 'metered_password'
                }
            ];
        }
    }

    console.log('[WebRTC] Creating RTCPeerConnection with', finalIceServers.length, 'ICE servers');
    const pc = new RTCPeerConnection({ 
      iceServers: finalIceServers,
      sdpSemantics: 'unified-plan', // CRITICAL: Standard for modern mobile browsers
      bundlePolicy: 'max-bundle',
      rtcpMuxPolicy: 'require' 
    });

    pc.onicecandidate = (event: any) => {
      // 🛡️ Safety: Always use the Ref to ensure candidates go to the most recent participant (handles handovers/re-routing)
      const currentTarget = currentTargetIdRef.current;
      
      console.log('[WebRTC] onicecandidate fired. candidate:', !!event.candidate, 'socket:', !!socket, 'targetId:', currentTarget);
      
      if (event.candidate && socket && currentTarget) {
        console.log(`[WebRTC] Emit ICE to ${currentTarget} ->`, event.candidate.type, event.candidate.protocol);
        socket.emit('call:ice-candidate', {
          targetId: currentTarget,
          candidate: event.candidate,
          roomId: roomId // 🔑 Essential for backend room-based routing
        });
      } else if (!event.candidate) {
        console.log('[WebRTC] ICE gathering complete');
      } else {
        console.warn('[WebRTC] Cannot emit ICE candidate: missing socket or currentTarget!', { hasSocket: !!socket, currentTarget });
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
      const track = event.track;
      console.log('[WebRTC] ontrack', {
        kind: track?.kind,
        id: track?.id,
        enabled: track?.enabled,
        muted: track?.muted,
        readyState: track?.readyState,
        streams: event.streams?.map((s: any) => ({
          id: s.id,
          audioTracks: s.getAudioTracks().map((t: any) => ({
            id: t.id,
            enabled: t.enabled,
            readyState: t.readyState,
          })),
          videoTracks: s.getVideoTracks().map((t: any) => ({
            id: t.id,
            enabled: t.enabled,
            readyState: t.readyState,
          })),
        })),
      });

      if (event.track) {
        if (onRemoteTrackStateChangeRef.current && (track.kind === 'audio' || track.kind === 'video')) {
          onRemoteTrackStateChangeRef.current({
            type: track.kind,
            enabled: track.enabled && track.readyState !== 'ended',
          });
        }

        event.track.onmute = () => {
          console.log(`[WebRTC] Remote track muted: ${track.kind}`);
          if (onRemoteTrackStateChangeRef.current && track.kind === 'audio') {
            onRemoteTrackStateChangeRef.current({ type: 'audio', enabled: false });
          }
          setTrackUpdateTrigger(prev => prev + 1);
        };
        event.track.onunmute = () => {
          console.log(`[WebRTC] Remote track unmuted: ${track.kind}`);
          if (onRemoteTrackStateChangeRef.current && track.kind === 'audio') {
            onRemoteTrackStateChangeRef.current({ type: 'audio', enabled: true });
          }
          if (onRemoteTrackStateChangeRef.current && track.kind === 'video') {
            onRemoteTrackStateChangeRef.current({ type: 'video', enabled: true });
          }
          setTrackUpdateTrigger(prev => prev + 1);
        };
        event.track.onended = () => {
          console.log(`[WebRTC] Remote track ended: ${track.kind}`);
          if (onRemoteTrackStateChangeRef.current && track.kind === 'audio') {
            onRemoteTrackStateChangeRef.current({ type: 'audio', enabled: false });
          }
          if (onRemoteTrackStateChangeRef.current && track.kind === 'video') {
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
        
        const attachStream = () => {
          if (!remoteStreamRef.current) {
              console.log('[WebRTC] Setting remote stream AFTER track is confirmed ready/unmuted');
              remoteStreamRef.current = stream;
              setRemoteStream(stream);
              if (onRemoteStreamRef.current) onRemoteStreamRef.current(stream);
          }
          setTrackUpdateTrigger(prev => prev + 1);
        };

        // If the track just arrived and is muted, wait until the first keyframe arrives (unmute) 
        // to attach it to the DOM. This strictly prevents the Web browser from permanently freezing on a black slate.
        // NOTE: On Native, we attach immediately because react-native-webrtc hardware tracks 
        // often stay "muted: true" until the decoder wakes up, but onunmute might not fire reliably.
        if (event.track && event.track.muted && Platform.OS === 'web') {
          console.log(`[WebRTC] Track ${event.track.kind} is muted (Web). Waiting for unmute to attach stream...`);
          
          const originalOnUnmute = event.track.onunmute;
          event.track.onunmute = (e: any) => {
             console.log(`[WebRTC] TRACK UNMUTED (Delayed Attach): ${event.track.kind}`);
             attachStream();
             if (originalOnUnmute) originalOnUnmute(e);
          };
        } else {
          // Already unmuted (or Native), attach immediately
          if (Platform.OS !== 'web') console.log(`[WebRTC] Native track (${event.track.kind}) attaching immediately.`);
          attachStream();
        }
        
        return;
      }

      // Fallback 2: Create/extend MediaStream from incoming track when event.streams is empty
      if (event.track) {
        console.log('[WebRTC] No stream in event, creating/updating MediaStream from track');

        if (!remoteStreamRef.current) {
          let newStream: any;
          if (Platform.OS === 'web' && typeof MediaStream !== 'undefined') {
            newStream = new MediaStream([event.track]);
            console.log('[WebRTC] Created new Web remote stream from single track:', newStream.id);
          } else if (Platform.OS !== 'web' && RNMediaStream) {
            newStream = new RNMediaStream([event.track]);
            console.log('[WebRTC] Created new Native RNMediaStream from single track:', newStream.id);
          } else {
            console.warn('[WebRTC] Isolated track received but MediaStream constructor unavailable.');
          }

          if (newStream) {
            const attachSynthesizedStream = () => {
              if (!remoteStreamRef.current) {
                  console.log('[WebRTC] Setting synthesized remote stream');
                  remoteStreamRef.current = newStream;
                  setRemoteStream(newStream);
                  if (onRemoteStreamRef.current) onRemoteStreamRef.current(newStream);
              }
              setTrackUpdateTrigger(prev => prev + 1);
            };

            // 🛡️ Safety: Only wait for unmute on Web. Native tracks attach immediately 
            // as they often stay "muted" until packets actually start flowing.
            if (event.track && event.track.muted && Platform.OS === 'web') {
              console.log(`[WebRTC] Synthesized Track ${event.track.kind} is muted (Web). Waiting for unmute...`);
              const originalOnUnmuteFallback = event.track.onunmute;
              event.track.onunmute = (e: any) => {
                 console.log(`[WebRTC] SYNTHESIZED TRACK UNMUTED (Web): ${event.track.kind}`);
                 attachSynthesizedStream();
                 if (originalOnUnmuteFallback) originalOnUnmuteFallback(e);
              };
            } else {
              attachSynthesizedStream();
            }
          }
          return;
        }

        if (remoteStreamRef.current) {
          const existingTracks = remoteStreamRef.current.getTracks();
          const trackExists = existingTracks.some((t: any) => t.id === event.track.id);

          if (!trackExists) {
            console.log('[WebRTC] Adding', event.track.kind, 'track to existing remote stream');
            
            const processTrackAddition = (streamToUpdate: any) => {
              const attachRebuiltStream = () => {
                console.log('[WebRTC] Rebuilt remote stream with tracks:', streamToUpdate.getTracks().map((t: any) => `${t.kind}:${t.readyState}`));
                remoteStreamRef.current = streamToUpdate;
                setRemoteStream(streamToUpdate);
                setTrackUpdateTrigger(prev => prev + 1);
                if (onRemoteStreamRef.current) onRemoteStreamRef.current(streamToUpdate);
              };

              if (event.track && event.track.muted) {
                console.log(`[WebRTC] Rebuilt stream new track ${event.track.kind} is muted. Waiting for unmute...`);
                const origUnmute = event.track.onunmute;
                event.track.onunmute = (e: any) => {
                   console.log(`[WebRTC] REBUILT TRACK UNMUTED: ${event.track.kind}`);
                   attachRebuiltStream();
                   if (origUnmute) origUnmute(e);
                };
              } else {
                attachRebuiltStream();
              }
            };

            if (Platform.OS === 'web' && typeof MediaStream !== 'undefined') {
              const rebuiltStream = new MediaStream(existingTracks);
              rebuiltStream.addTrack(event.track);
              processTrackAddition(rebuiltStream);
            } else if (Platform.OS !== 'web' && RNMediaStream) {
              // 🧪 Native Fix: Create a NEW stream object to force React to update the RemoteStream component.
              // Reusing the same object doesn't always trigger a re-render when tracks are added.
              const rebuiltStream = new RNMediaStream([...existingTracks, event.track]);
              processTrackAddition(rebuiltStream);
            } else {
              console.log('[WebRTC] Fallback: Appending track to existing stream object');
              remoteStreamRef.current.addTrack(event.track);
              processTrackAddition(remoteStreamRef.current);
            }
          } else {
            console.log('[WebRTC] Track already exists on remote stream, skipping add:', event.track.id);
          }
        } else {
          console.warn('[WebRTC] No existing remote stream and MediaStream unavailable, cannot attach track');
        }
      }
    };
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
              width: { ideal: 640 },
              height: { ideal: 480 },
              frameRate: { ideal: 30, max: 30 }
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
      
      // 🔑 CRITICAL: Must pin the targetId early so socket listeners (Answer, ICE) 
      // accept events from this participant.
      currentTargetIdRef.current = targetId;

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
          stream.getTracks().forEach((track: any) => {
            if (typeof pc.addTransceiver === 'function') {
              console.log('[WebRTC] Adding track via addTransceiver (caller):', track.kind, 'stream:', stream.id);
              // CRITICAL FACTOR: react-native-webrtc often negotiates 'sendonly' if addTrack is used
              // on the caller. Forcing addTransceiver ensures the Web side knows to send media back.
              pc.addTransceiver(track, { direction: 'sendrecv', streams: [stream] });
            } else {
              console.log('[WebRTC] Adding track via legacy addTrack (caller):', track.kind);
              pc.addTrack(track, stream);
            }
          });
        } catch (error) {
          console.error('[WebRTC] Error adding tracks to PC:', error);
        }
      } else {
        console.warn('[WebRTC] No local stream available to add tracks');
      }

      try {
        let offer = await pc.createOffer({
          offerToReceiveAudio: true,
          offerToReceiveVideo: true
        });

        // 🛡️ Codec Normalization: Prioritize VP8 for cross-platform and Android-to-Android stability.
        // Many Android hardware decoders prefer VP8 over H264 profiles.
        if (offer.sdp) {
          offer.sdp = preferVideoCodecInSdp(offer.sdp, 'VP8');
        }

        await pc.setLocalDescription(offer);

        // 🛡️ Double Flush: Some ICE stacks (especially Android native) reject candidates if injected before localDescription.
        // We ensure any candidates waiting in the queue are processed again now that we have a stable local state.
        await processIceQueue();

        console.log('[WebRTC] Emitting call:initiate to', targetId);
        socket.emit('call:initiate', {
          targetId,
          offer: offer,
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

      console.log('[WebRTC] Adding local tracks to PC for answer (Platform:', Platform.OS, ')');

      try {
        const localTracks = stream.getTracks();
        
        if (Platform.OS !== 'web' && typeof pc.getTransceivers === 'function') {
          console.log('[WebRTC] Attempting to hook into Offer transceivers (Native Answerer Handshake)');
          const transceivers = pc.getTransceivers();
          
          localTracks.forEach((track: any) => {
            const transceiver = transceivers.find((t: any) => 
               t.receiver?.track?.kind === track.kind || t.sender?.track?.kind === track.kind
            );
            
            if (transceiver) {
              console.log(`[WebRTC] Found existing ${track.kind} transceiver. Pairing track.`);
              if (transceiver.sender && typeof transceiver.sender.replaceTrack === 'function') {
                transceiver.sender.replaceTrack(track);
              }
              if (typeof transceiver.setDirection === 'function') {
                transceiver.setDirection('sendrecv');
              }
            } else {
              console.log(`[WebRTC] No existing transceiver for ${track.kind}. Creating new one.`);
              pc.addTransceiver(track, { direction: 'sendrecv', streams: [stream] });
            }
          });
        } else {
          // Standard addTrack for Web and legacy native fallbacks
          localTracks.forEach((track: any) => {
            console.log('[WebRTC] Adding track via addTrack (answer):', track.kind);
            pc.addTrack(track, stream);
          });
        }
      } catch (error) {
        console.error('[WebRTC] Error adding tracks to PC for answer:', error);
      }

      let answer = await pc.createAnswer();

      // 🛡️ Codec Normalization: Force VP8 on answer SDP too.
      if (answer.sdp) {
        answer.sdp = preferVideoCodecInSdp(answer.sdp, 'VP8');
      }

      if (RTCSessionDescription) {
        await pc.setLocalDescription(answer);
        
        // 🛡️ Double Flush (Answer Path): Ensure buffered candidates are re-read once local state is ready.
        await processIceQueue();
      } else {
        console.warn('[WebRTC] RTCSessionDescription missing, skipping setLocalDescription (Signal-Only)');
      }

      console.log('[WebRTC] Emitting call:respond with answer to', targetId);
      socket.emit('call:respond', {
        targetId,
        answer: answer,
        roomId: roomId // 🔑 Explicit room context for Answer too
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

  const handleIceCandidateEvent = useCallback(({ from, candidate, roomId: msgRoomId }: any) => {
    console.log(`[WebRTC] ICE candidate event received from ${from}, currentTarget: ${currentTargetIdRef.current}, roomId: ${msgRoomId}`);
    
    // Check room continuity identically to Offer
    const myRoomId = roomId;
    const isCorrectRoom = msgRoomId && myRoomId && String(msgRoomId) === String(myRoomId);

    if (from === currentTargetIdRef.current || isCorrectRoom) {
      handleIceCandidate(candidate);
    } else {
      console.warn(`[WebRTC] Blocked ICE candidate from ${from} (Target is ${currentTargetIdRef.current}, Room mismatch)`);
    }
  }, [handleIceCandidate, roomId]);

  const handleTrackStateEvent = useCallback(({ from, type, enabled }: any) => {
    if (from === currentTargetIdRef.current && onRemoteTrackStateChangeRef.current) {
      onRemoteTrackStateChangeRef.current({ type, enabled });
      setTrackUpdateTrigger(prev => prev + 1);
    }
  }, []);

  const handleEndedEvent = useCallback(({ from, wasTakeover, roomId: msgRoomId }: any) => {
    console.log(`[WebRTC] Call termination event received from ${from}, sessionRoom: ${roomId}, incomingRoom: ${msgRoomId}, wasTakeover: ${wasTakeover}`);
    
    // 🔑 Room-Based Context Isolation: 
    // If a call ends, only act if it matches OUR specific room session.
    // This prevents termination events from OTHER calls on the team from killing this session.
    const myRoomId = roomId;
    const isCorrectRoom = msgRoomId && myRoomId && String(msgRoomId) === String(myRoomId);
    const isDirectTarget = from === currentTargetIdRef.current;

    if (!isCorrectRoom && !isDirectTarget) {
      console.log('[WebRTC] Ignoring termination event: Room ID mismatch or unknown sender');
      return;
    }

    if (wasTakeover) {
        // 🛡️ DO NOT trigger onCallEnded yet. We are waiting for the doctor takeover.
        console.log('[WebRTC] Call is being taken over. Cleaning up current PeerConnection...');
        cleanup();
        return;
    }

    cleanup();
    if (onCallEndedRef.current) onCallEndedRef.current();
  }, [cleanup, roomId]);

  useEffect(() => {
    if (!socket) return;

    socket.on('call:offer', handleOfferEvent);
    socket.on('call:answer', handleAnswerEvent);
    socket.on('call:ice-candidate', handleIceCandidateEvent);
    socket.on('call:track-state', handleTrackStateEvent);
    socket.on('call:ended', handleEndedEvent);
    socket.on('call:end', handleEndedEvent);

    return () => {
      socket.off('call:offer', handleOfferEvent);
      socket.off('call:answer', handleAnswerEvent);
      socket.off('call:ice-candidate', handleIceCandidateEvent);
      socket.off('call:track-state', handleTrackStateEvent);
      socket.off('call:ended', handleEndedEvent);
      socket.off('call:end', handleEndedEvent);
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
