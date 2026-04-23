import React, { useEffect, useState } from 'react';
import { Box, Typography, IconButton, Avatar, Paper, Zoom, Fade } from '@mui/material';
import {
  Call as CallIcon,
  CallEnd as CallEndIcon,
  Videocam as VideocamIcon,
  Mic as MicIcon,
  MicOff as MicOffIcon,
  VideocamOff as VideocamOffIcon,
  Fullscreen as FullscreenIcon,
  FullscreenExit as FullscreenExitIcon
} from '@mui/icons-material';

interface CallOverlayProps {
  isCalling: boolean;
  isRinging: boolean;
  callType: 'audio' | 'video';
  remoteStream: MediaStream | null;
  localStream: MediaStream | null;
  partnerName: string;
  partnerAvatar?: string;
  onAnswer: () => void;
  onReject: () => void;
  onEndCall: () => void;
  onToggleMute?: (muted: boolean) => void;
  onToggleVideo?: (enabled: boolean) => void;
}

export const CallOverlay: React.FC<CallOverlayProps> = ({
  isCalling,
  isRinging,
  callType,
  remoteStream,
  localStream,
  partnerName,
  partnerAvatar,
  onAnswer,
  onReject,
  onEndCall,
  onToggleMute,
  onToggleVideo
}) => {
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoEnabled, setIsVideoEnabled] = useState(callType === 'video');
  const [isEnded] = useState(false);
  const [showOverlay, setShowOverlay] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Sync internal visibility with props
  useEffect(() => {
    if (isCalling || isRinging) {
      setShowOverlay(true);
    } else {
      setShowOverlay(false);
    }
  }, [isCalling, isRinging]);

  const handleToggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    if (onToggleMute) onToggleMute(next);
  };

  const handleToggleVideo = () => {
    const next = !isVideoEnabled;
    setIsVideoEnabled(next);
    if (onToggleVideo) onToggleVideo(next);
  };

  if (!showOverlay) return null;

  // ── RINGING STATE (INCOMING) ──
  if (isRinging && !isEnded) {
    return (
      <Box sx={{
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(15px)'
      }}>
        <Zoom in={true}>
          <Paper elevation={24} sx={{
            p: 5, borderRadius: '24px', textAlign: 'center', bgcolor: '#1a1d21', color: '#fff',
            minWidth: 350, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
            border: '1px solid rgba(255,255,255,0.1)'
          }}>
            <Box sx={{ position: 'relative' }}>
              <Box className="ringing-pulse" sx={{
                position: 'absolute', top: -15, left: -15, right: -15, bottom: -15,
                borderRadius: '50%', border: '4px solid #3b82f6', animation: 'ringing 2s infinite'
              }} />
              <Avatar src={partnerAvatar} sx={{ width: 120, height: 120, border: '4px solid #3b82f6', boxShadow: '0 0 30px rgba(59, 130, 246, 0.4)' }}>
                {partnerName.charAt(0)}
              </Avatar>
            </Box>
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 800, mb: 1, fontFamily: 'Outfit' }}>{partnerName}</Typography>
              <Typography variant="body1" sx={{ color: '#3b82f6', fontWeight: 600, letterSpacing: 1 }}>INCOMING {callType.toUpperCase()} CALL</Typography>
            </Box>
            <Box sx={{ display: 'flex', gap: 4 }}>
              <IconButton onClick={onReject} sx={{ bgcolor: '#ef4444', color: '#fff', p: 2.5, '&:hover': { bgcolor: '#dc2626', transform: 'scale(1.1)' }, transition: '0.2s' }}>
                <CallEndIcon fontSize="large" />
              </IconButton>
              <IconButton onClick={onAnswer} sx={{ bgcolor: '#22c55e', color: '#fff', p: 2.5, '&:hover': { bgcolor: '#16a34a', transform: 'scale(1.1)' }, transition: '0.2s' }}>
                {callType === 'video' ? <VideocamIcon fontSize="large" /> : <CallIcon fontSize="large" />}
              </IconButton>
            </Box>
          </Paper>
        </Zoom>
        <style>{`
          @keyframes ringing {
            0% { transform: scale(1); opacity: 1; }
            100% { transform: scale(1.6); opacity: 0; }
          }
        `}</style>
      </Box>
    );
  }

  // ── ACTIVE OR ENDED STATE ──
  return (
    <Box sx={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(5px)',
      p: isFullscreen ? 0 : 4
    }}>
      <Fade in={true}>
        <Paper elevation={24} sx={{
          width: isFullscreen ? '100%' : '90%',
          maxWidth: isFullscreen ? '100%' : 1000,
          height: isFullscreen ? '100%' : '85vh',
          bgcolor: '#000', borderRadius: isFullscreen ? 0 : '24px',
          overflow: 'hidden', position: 'relative',
          display: 'flex', flexDirection: 'column',
          boxShadow: '0 24px 48px rgba(0,0,0,0.8)',
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
        }}>
          {/* Main Video Area */}
          <Box sx={{ flex: 1, position: 'relative', bgcolor: '#0a0a0a' }}>
            {isEnded ? (
              <Box sx={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 3, backdropFilter: 'blur(20px)' }}>
                <Avatar src={partnerAvatar} sx={{ width: 120, height: 120, opacity: 0.5 }}>{partnerName.charAt(0)}</Avatar>
                <Typography variant="h4" sx={{ color: '#fff', fontWeight: 800, fontFamily: 'Outfit' }}>Call Ended</Typography>
                <Typography sx={{ color: 'rgba(255,255,255,0.5)' }}>Duration: --:--</Typography>
              </Box>
            ) : (
              <>
                {callType === 'video' && remoteStream ? (
                  <video
                    autoPlay
                    playsInline
                    ref={v => { if (v) v.srcObject = remoteStream; }}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <Box sx={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 3 }}>
                    <Avatar className="pulse-avatar" src={partnerAvatar} sx={{ width: 180, height: 180, fontSize: 70, border: '4px solid rgba(255,255,255,0.1)' }}>
                      {partnerName.charAt(0)}
                    </Avatar>
                    <Box sx={{ textAlign: 'center' }}>
                      <Typography variant="h4" sx={{ color: '#fff', fontWeight: 700, fontFamily: 'Outfit' }}>{partnerName}</Typography>
                      <Typography sx={{ color: '#3b82f6', fontWeight: 600 }}>{remoteStream ? 'CONNECTED' : 'CONNECTING...'}</Typography>
                    </Box>
                  </Box>
                )}

                {/* Local Video (Floating Messenger style) */}
                {callType === 'video' && localStream && (
                  <Box sx={{
                    position: 'absolute', top: 24, right: 24, width: isFullscreen ? 200 : 160, height: isFullscreen ? 280 : 220,
                    borderRadius: '16px', overflow: 'hidden', border: '2px solid rgba(255,255,255,0.2)',
                    boxShadow: '0 8px 32px rgba(0,0,0,0.6)', zIndex: 10
                  }}>
                    <video
                      autoPlay
                      playsInline
                      muted
                      ref={v => { if (v) v.srcObject = localStream; }}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </Box>
                )}

                {/* Top Controls (Messenger style) */}
                <Box sx={{ position: 'absolute', top: 24, left: 24, display: 'flex', gap: 1 }}>
                  <IconButton onClick={() => setIsFullscreen(!isFullscreen)} sx={{ color: '#fff', bgcolor: 'rgba(0,0,0,0.3)', backdropFilter: 'blur(10px)' }}>
                    {isFullscreen ? <FullscreenExitIcon /> : <FullscreenIcon />}
                  </IconButton>
                </Box>
              </>
            )}
          </Box>

          {/* Messenger Style Controls Bar */}
          {!isEnded && (
            <Box sx={{
              height: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4,
              background: 'linear-gradient(to top, rgba(0,0,0,0.8), transparent)',
              position: 'absolute', bottom: 0, left: 0, right: 0, p: 4
            }}>
              <Box sx={{
                display: 'flex', alignItems: 'center', gap: 3,
                bgcolor: 'rgba(255,255,255,0.1)', backdropFilter: 'blur(20px)',
                px: 4, py: 1.5, borderRadius: '40px', border: '1px solid rgba(255,255,255,0.1)'
              }}>
                <IconButton
                  onClick={handleToggleMute}
                  sx={{ color: '#fff', bgcolor: isMuted ? '#ef4444' : 'transparent', '&:hover': { bgcolor: isMuted ? '#dc2626' : 'rgba(255,255,255,0.1)' } }}
                >
                  {isMuted ? <MicOffIcon /> : <MicIcon />}
                </IconButton>
                <IconButton
                  onClick={handleToggleVideo}
                  sx={{ color: '#fff', bgcolor: !isVideoEnabled ? '#ef4444' : 'transparent', '&:hover': { bgcolor: !isVideoEnabled ? '#dc2626' : 'rgba(255,255,255,0.1)' } }}
                >
                  {!isVideoEnabled ? <VideocamOffIcon /> : <VideocamIcon />}
                </IconButton>
                <IconButton
                  onClick={onEndCall}
                  sx={{ bgcolor: '#ef4444', color: '#fff', p: 1.5, '&:hover': { bgcolor: '#dc2626', transform: 'scale(1.1)' }, transition: '0.2s' }}
                >
                  <CallEndIcon fontSize="large" />
                </IconButton>
              </Box>
            </Box>
          )}
        </Paper>
      </Fade>
      <style>{`
        .pulse-avatar {
          animation: pulse 2s infinite;
        }
        @keyframes pulse {
          0% { box-shadow: 0 0 0 0 rgba(59, 130, 246, 0.4); }
          70% { box-shadow: 0 0 0 20px rgba(59, 130, 246, 0); }
          100% { box-shadow: 0 0 0 0 rgba(59, 130, 246, 0); }
        }
      `}</style>
    </Box>
  );
};
