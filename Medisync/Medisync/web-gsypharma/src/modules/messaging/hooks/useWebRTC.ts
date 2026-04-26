import { useEffect, useRef, useState, useCallback } from 'react';
import socket from '../../../socket';

// 🛡️ METERED.CA TURN Configuration for Medisync
const METERED_API_KEY = 'c894110990b6ff2e4f529060618e4d42b22b';

async function getTurnServers(): Promise<RTCIceServer[]> {
  try {
    const response = await fetch(`https://gsypharma.metered.live/api/v1/turn/credentials?apiKey=${METERED_API_KEY}`);
    if (!response.ok) throw new Error('TURN API error');
    return await response.json();
  } catch (error) {
    console.warn('[WebRTC] TURN fetch failed, falling back to public STUN');
    return [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun.metered.ca:80' }
    ];
  }
}

interface UseWebRTCOptions {
  userId: string;
  onCallEnded?: (details: { type: 'audio' | 'video', status: 'ended' | 'missed' | 'rejected', duration?: number }) => void;
  onRemoteStream?: (stream: MediaStream) => void;
  onRemoteTrackStateChange?: (data: { type: 'audio' | 'video', enabled: boolean }) => void;
}

export function useWebRTC({
  userId,
  onCallEnded,
  onRemoteStream,
  onRemoteTrackStateChange
}: UseWebRTCOptions) {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [isCalling, setIsCalling] = useState(false);
  const [isRinging, setIsRinging] = useState(false);
  const [callType, setCallType] = useState<'audio' | 'video'>('video');
  const [incomingOffer, setIncomingOffer] = useState<any>(null);
  const [iceServers, setIceServers] = useState<RTCIceServer[]>([]);
  
  // 🔑 PERSISTENT SESSION STATE
  // We use refs to lock the call context so it survives navigation/conversation changes.
  const activeRoomIdRef = useRef<string | null>(null);
  const activeTargetIdRef = useRef<string | null>(null);


  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const iceCandidatesQueue = useRef<RTCIceCandidateInit[]>([]);
  const startTimeRef = useRef<number | null>(null);
  const callTypeRef = useRef<'audio' | 'video'>('video');
  const intentionalEndRef = useRef(false);

  // Pre-fetch TURN servers
  useEffect(() => {
    getTurnServers().then(setIceServers);
  }, []);


  const isInitiatorRef = useRef(false);

  const cleanup = useCallback(() => {
    console.log('[WebRTC] Cleaning up call state...');
    intentionalEndRef.current = true;
    isInitiatorRef.current = false;
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop());
      localStreamRef.current = null;
    }
    setLocalStream(null);
    setRemoteStream(null);
    setIsCalling(false);
    setIsRinging(false);
    setIncomingOffer(null);
    iceCandidatesQueue.current = [];
  }, []);

  const getDuration = () => {
    if (!startTimeRef.current) return 0;
    return Math.floor((Date.now() - startTimeRef.current) / 1000);
  };

  const createPeerConnection = useCallback(() => {
    intentionalEndRef.current = false;
    const pc = new RTCPeerConnection({ 
      iceServers: iceServers.length ? iceServers : [{ urls: 'stun:stun.l.google.com:19302' }] 
    });

    pc.onicecandidate = (event) => {
      const target = activeTargetIdRef.current;
      const room = activeRoomIdRef.current;
      if (event.candidate && target) {
        socket.emit('call:ice-candidate', {
          targetId: target,
          candidate: event.candidate,
          roomId: room
        });
      }
    };

    pc.ontrack = (event) => {
      console.log('[WebRTC] Received remote track');
      const stream = event.streams[0];
      if (!startTimeRef.current && stream) {
        startTimeRef.current = Date.now();
      }
      setRemoteStream(stream);
      if (onRemoteStream) onRemoteStream(stream);
    };

    pc.onconnectionstatechange = () => {
      const state = pc.connectionState;
      console.log(`[WebRTC] Connection state: ${state}`);
      
      if (state === 'connected' && !startTimeRef.current) {
        startTimeRef.current = Date.now();
      }
      
      if (state === 'failed' || state === 'closed') {
        if (intentionalEndRef.current) return;
        console.error('[WebRTC] Call failed or closed unexpectedly');
        const duration = getDuration();
        cleanup();
        if (onCallEnded) onCallEnded({ type: callTypeRef.current, status: 'ended', duration });
        startTimeRef.current = null;
      } else if (state === 'disconnected') {
        console.warn('[WebRTC] Call disconnected - waiting for reconnect or failure');
      }
    };

    pcRef.current = pc;
    return pc;
  }, [onRemoteStream, onCallEnded, cleanup, iceServers]);

  const startLocalStream = useCallback(async (type: 'audio' | 'video') => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: type === 'video',
        audio: true
      });
      setLocalStream(stream);
      localStreamRef.current = stream;
      return stream;
    } catch (err) {
      console.error('[WebRTC] Failed to get local stream', err);
      return null;
    }
  }, []);

  const initiateCall = useCallback(async (targetId: string, roomId: string | null, type: 'audio' | 'video' = 'video') => {
    if (!targetId) return;
    console.log(`[WebRTC] Initiating ${type} call to ${targetId}, Room: ${roomId}`);
    activeTargetIdRef.current = targetId;
    activeRoomIdRef.current = roomId;
    isInitiatorRef.current = true;
    
    callTypeRef.current = type;
    setCallType(type);
    setIsCalling(true);
    startTimeRef.current = null;

    const stream = await startLocalStream(type);
    if (!stream) {
      cleanup();
      return;
    }

    const pc = createPeerConnection();
    stream.getTracks().forEach(track => pc.addTrack(track, stream));

    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);

    socket.emit('call:initiate', {
      targetId,
      offer,
      type,
      roomId: roomId || `chat_${[userId, targetId].sort().join('-')}`
    });
  }, [userId, startLocalStream, createPeerConnection, cleanup]);

  const answerCall = useCallback(async () => {
    if (!incomingOffer || !incomingOffer.from) return;
    const incomingRoom = incomingOffer.roomId || activeRoomIdRef.current;
    
    activeTargetIdRef.current = incomingOffer.from;
    activeRoomIdRef.current = incomingRoom;
    isInitiatorRef.current = false;

    console.log('[WebRTC] Answering call from:', incomingOffer.from, 'Room:', incomingRoom);
    setIsCalling(true);
    setIsRinging(false);
    startTimeRef.current = null;

    const stream = await startLocalStream(callType);
    if (!stream) {
      cleanup();
      return;
    }

    const pc = createPeerConnection();
    stream.getTracks().forEach(track => pc.addTrack(track, stream));

    await pc.setRemoteDescription(new RTCSessionDescription(incomingOffer.offer));

    while (iceCandidatesQueue.current.length > 0) {
      const candidate = iceCandidatesQueue.current.shift();
      if (candidate) await pc.addIceCandidate(new RTCIceCandidate(candidate));
    }

    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);

    socket.emit('call:respond', {
      targetId: incomingOffer.from,
      answer,
      roomId: incomingRoom
    });
  }, [incomingOffer, callType, startLocalStream, createPeerConnection, cleanup]);

  const endCall = useCallback(() => {
    const target = activeTargetIdRef.current || (incomingOffer ? incomingOffer.from : null);
    const room = activeRoomIdRef.current;
    const duration = getDuration();
    console.log('[WebRTC] Ending call manually. Target:', target, 'Room:', room);
    if (target) {
      socket.emit('call:end', { targetId: target, roomId: room });
    }
    cleanup();
    if (onCallEnded) {
      onCallEnded({ type: callTypeRef.current, status: 'ended', duration });
    }
    startTimeRef.current = null;
  }, [cleanup, onCallEnded, incomingOffer]);

  const toggleMute = useCallback((muted: boolean) => {
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach(t => t.enabled = !muted);
      const target = activeTargetIdRef.current;
      if (target) {
        socket.emit('call:track-state', { targetId: target, type: 'audio', enabled: !muted, roomId: activeRoomIdRef.current });
      }
    }
  }, []);

  const toggleVideo = useCallback((enabled: boolean) => {
    if (localStreamRef.current) {
      localStreamRef.current.getVideoTracks().forEach(t => t.enabled = enabled);
      const target = activeTargetIdRef.current;
      if (target) {
        socket.emit('call:track-state', { targetId: target, type: 'video', enabled, roomId: activeRoomIdRef.current });
      }
    }
  }, []);

  useEffect(() => {
    const handleOffer = (data: any) => {
      console.log('[WebRTC] Received call offer');
      if (pcRef.current && !data.wasTakeover) return;
      isInitiatorRef.current = false;
      setIncomingOffer(data);
      setCallType(data.type);
      callTypeRef.current = data.type;
      setIsRinging(true);
      startTimeRef.current = null;
    };

    const handleAnswer = async (data: any) => {
      console.log('[WebRTC] Received call answer');
      if (pcRef.current) {
        await pcRef.current.setRemoteDescription(new RTCSessionDescription(data.answer));
        while (iceCandidatesQueue.current.length > 0) {
          const candidate = iceCandidatesQueue.current.shift();
          if (candidate) await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate));
        }
      }
    };

    const handleIceCandidate = async (data: any) => {
      if (pcRef.current && pcRef.current.remoteDescription) {
        await pcRef.current.addIceCandidate(new RTCIceCandidate(data.candidate));
      } else {
        iceCandidatesQueue.current.push(data.candidate);
      }
    };

    const handleCallEnded = (data: any) => {
      const incomingRoom = data?.roomId;
      const myRoom = activeRoomIdRef.current;
      
      // 🛡️ Room Isolation: Only end if the room matches or it's a direct signal
      if (incomingRoom && myRoom && String(incomingRoom) !== String(myRoom)) {
        console.log('[WebRTC] Ignoring call:ended from different room:', incomingRoom);
        return;
      }

      console.log('[WebRTC] Call ended by remote. Room:', incomingRoom || 'N/A');
      const duration = getDuration();
      cleanup();
      if (onCallEnded) onCallEnded({ type: callTypeRef.current, status: 'ended', duration });
    };

    const handleTrackState = (data: any) => {
      if (onRemoteTrackStateChange) onRemoteTrackStateChange(data);
    };

    const handleDismissed = (data: any) => {
      const incomingRoom = data?.roomId;
      const myRoom = activeRoomIdRef.current;

      if (incomingRoom && myRoom && String(incomingRoom) !== String(myRoom)) {
        console.log('[WebRTC] Ignoring call:dismissed from different room:', incomingRoom);
        return;
      }

      // 🛡️ INITIATOR PROTECTION:
      // If we are the one who started the call, we should ignore "dismissed" events.
      // These events are usually broadcast by the server to other devices to "clear" ringing.
      if (isInitiatorRef.current) {
        console.log('[WebRTC] Ignoring dismissal as we are the initiator. Room:', incomingRoom);
        return;
      }

      console.log('[WebRTC] Call dismissed/rejected by remote. Room:', incomingRoom || 'N/A');
      const wasRinging = isRinging;
      
      // 🛡️ Handshake Protection: If we already have a remote description, 
      // treat "dismissed" as a late signal and ignore it unless the connection is actually dead.
      if (!pcRef.current?.remoteDescription) {
        cleanup();
        if (onCallEnded && wasRinging) onCallEnded({ type: callTypeRef.current, status: 'rejected' });
      } else {
        console.log('[WebRTC] Ignoring late dismissal signal (Call already connected)');
      }
    };

    socket.on('call:offer', handleOffer);
    socket.on('call:answer', handleAnswer);
    socket.on('call:ice-candidate', handleIceCandidate);
    socket.on('call:ended', handleCallEnded);
    socket.on('call:end', handleCallEnded);
    socket.on('call:track-state', handleTrackState);
    socket.on('call:dismissed', handleDismissed);

    return () => {
      socket.off('call:offer', handleOffer);
      socket.off('call:answer', handleAnswer);
      socket.off('call:ice-candidate', handleIceCandidate);
      socket.off('call:ended', handleCallEnded);
      socket.off('call:end', handleCallEnded);
      socket.off('call:track-state', handleTrackState);
      socket.off('call:dismissed', handleDismissed);
    };
  }, [userId, cleanup, onCallEnded, onRemoteTrackStateChange, isRinging]);

  return {
    localStream,
    remoteStream,
    isCalling,
    isRinging,
    callType,
    incomingOffer,
    initiateCall,
    answerCall,
    endCall,
    toggleMute,
    toggleVideo,
    cleanup
  };
}
