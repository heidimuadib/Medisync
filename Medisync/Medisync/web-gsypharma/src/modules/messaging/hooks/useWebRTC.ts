import { useEffect, useRef, useState, useCallback } from 'react';
import socket from '../../../socket';

interface UseWebRTCOptions {
  userId: string;
  targetId: string | null;
  roomId: string | null;
  onCallEnded?: (details: { type: 'audio' | 'video', status: 'ended' | 'missed' | 'rejected', duration?: number }) => void;
  onRemoteStream?: (stream: MediaStream) => void;
  onRemoteTrackStateChange?: (data: { type: 'audio' | 'video', enabled: boolean }) => void;
}

export function useWebRTC({
  userId,
  targetId,
  roomId,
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

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const iceCandidatesQueue = useRef<RTCIceCandidateInit[]>([]);
  const currentTargetIdRef = useRef<string | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const callTypeRef = useRef<'audio' | 'video'>('video');

  useEffect(() => {
    currentTargetIdRef.current = targetId;
  }, [targetId]);

  const iceServers = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ];

  const cleanup = useCallback(() => {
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
    const pc = new RTCPeerConnection({ iceServers });

    pc.onicecandidate = (event) => {
      const target = currentTargetIdRef.current;
      if (event.candidate && target) {
        socket.emit('call:ice-candidate', {
          targetId: target,
          candidate: event.candidate,
          roomId
        });
      }
    };

    pc.ontrack = (event) => {
      const stream = event.streams[0];
      if (!startTimeRef.current && stream) {
        startTimeRef.current = Date.now();
      }
      setRemoteStream(stream);
      if (onRemoteStream) onRemoteStream(stream);
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected' && !startTimeRef.current) {
        startTimeRef.current = Date.now();
      }
      if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed' || pc.connectionState === 'closed') {
        const duration = getDuration();
        cleanup();
        if (onCallEnded) onCallEnded({ type: callTypeRef.current, status: 'ended', duration });
        startTimeRef.current = null;
      }
    };

    pcRef.current = pc;
    return pc;
  }, [roomId, onRemoteStream, onCallEnded, cleanup]);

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
      return null;
    }
  }, []);

  const initiateCall = useCallback(async (type: 'audio' | 'video' = 'video') => {
    if (!targetId) return;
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
      roomId
    });
  }, [targetId, roomId, startLocalStream, createPeerConnection, cleanup]);

  const answerCall = useCallback(async () => {
    if (!incomingOffer || !incomingOffer.from) return;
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
      roomId
    });
  }, [incomingOffer, callType, startLocalStream, createPeerConnection, cleanup]);

  const endCall = useCallback(() => {
    const target = currentTargetIdRef.current || (incomingOffer ? incomingOffer.from : null);
    const duration = getDuration();
    if (target) {
      socket.emit('call:end', { targetId: target, roomId });
    }
    cleanup();
    if (onCallEnded) {
      onCallEnded({ type: callTypeRef.current, status: 'ended', duration });
    }
    startTimeRef.current = null;
  }, [roomId, cleanup, onCallEnded, incomingOffer]);

  const toggleMute = useCallback((muted: boolean) => {
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach(t => t.enabled = !muted);
      if (targetId) {
        socket.emit('call:track-state', { targetId, type: 'audio', enabled: !muted, roomId });
      }
    }
  }, [targetId, roomId]);

  const toggleVideo = useCallback((enabled: boolean) => {
    if (localStreamRef.current) {
      localStreamRef.current.getVideoTracks().forEach(t => t.enabled = enabled);
      if (targetId) {
        socket.emit('call:track-state', { targetId, type: 'video', enabled, roomId });
      }
    }
  }, [targetId, roomId]);

  useEffect(() => {
    const handleOffer = (data: any) => {
      if (pcRef.current && !data.wasTakeover) {
        return;
      }
      setIncomingOffer(data);
      setCallType(data.type);
      callTypeRef.current = data.type;
      setIsRinging(true);
      startTimeRef.current = null;
    };

    const handleAnswer = async (data: any) => {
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

    const handleCallEnded = (_data: any) => {
      const duration = getDuration();
      cleanup();
      if (onCallEnded) onCallEnded({ type: callTypeRef.current, status: 'ended', duration });
    };

    const handleTrackState = (data: any) => {
      if (onRemoteTrackStateChange) onRemoteTrackStateChange(data);
    };

    const handleDismissed = (_data: any) => {
      const wasRinging = isRinging;
      if (!pcRef.current?.remoteDescription) {
        cleanup();
        if (onCallEnded && wasRinging) onCallEnded({ type: callTypeRef.current, status: 'rejected' });
      }
    };

    socket.on('call:offer', handleOffer);
    socket.on('call:answer', handleAnswer);
    socket.on('call:ice-candidate', handleIceCandidate);
    socket.on('call:ended', handleCallEnded);
    socket.on('call:track-state', handleTrackState);
    socket.on('call:dismissed', handleDismissed);

    return () => {
      socket.off('call:offer', handleOffer);
      socket.off('call:answer', handleAnswer);
      socket.off('call:ice-candidate', handleIceCandidate);
      socket.off('call:ended', handleCallEnded);
      socket.off('call:track-state', handleTrackState);
      socket.off('call:dismissed', handleDismissed);
    };
  }, [userId, targetId, cleanup, onCallEnded, onRemoteTrackStateChange, isRinging]);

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
