import { useState, useCallback } from 'react';

export function useCall() {
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isSpeakerOn, setIsSpeakerOn] = useState(false);
  const [inCall, setInCall] = useState(false);

  const toggleMute = useCallback(() => setIsMuted(m => !m), []);
  const toggleVideo = useCallback(() => setIsVideoEnabled(v => !v), []);
  const toggleSpeaker = useCallback(() => setIsSpeakerOn(s => !s), []);
  const startCall = useCallback(() => setInCall(true), []);
  const endCall = useCallback(() => setInCall(false), []);

  return {
    isMuted,
    isVideoEnabled,
    isSpeakerOn,
    inCall,
    toggleMute,
    toggleVideo,
    toggleSpeaker,
    startCall,
    endCall,
  };
}
