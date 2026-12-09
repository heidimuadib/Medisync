import React, { useState } from 'react';
import { Box, Typography, IconButton, Avatar, Paper, Button } from '@mui/material';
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

/**
 * Call overlay (spec §4.9). Solid white panel on a plain dim backdrop —
 * no blur, no gradient, no dark glass, no ringing/pulse animation. The
 * ringing state says plainly who is calling; accept and decline are
 * large labelled buttons, decline first in reading order.
 */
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
  const [isFullscreen, setIsFullscreen] = useState(false);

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

  if (!isCalling && !isRinging) return null;

  // ── RINGING STATE (INCOMING) ──
  if (isRinging) {
    return (
      <Box sx={{
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'rgba(15, 23, 42, 0.45)'
      }}>
        <Paper elevation={0} sx={{
          p: 5, borderRadius: '6px', textAlign: 'center', bgcolor: '#ffffff', color: '#0f172a',
          minWidth: 350, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
          border: '1px solid #e2e8f0', boxShadow: 'none'
        }}>
          <Avatar src={partnerAvatar} sx={{ width: 120, height: 120, border: '4px solid #3b82f6', bgcolor: 'primary.main', fontSize: '2.5rem', fontWeight: 800 }}>
            {partnerName.charAt(0)}
          </Avatar>
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 800, mb: 1 }}>Incoming call from {partnerName}</Typography>
            <Typography variant="body1" sx={{ color: 'text.secondary', fontWeight: 600 }}>Incoming {callType} call</Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 3 }}>
            <Button
              variant="contained"
              onClick={onReject}
              startIcon={<CallEndIcon />}
              sx={{
                bgcolor: '#ef4444', color: '#fff', fontWeight: 800,
                minWidth: 56, minHeight: 56, borderRadius: '6px', px: 3,
                boxShadow: 'none',
                '&:hover': { bgcolor: '#dc2626', boxShadow: 'none' },
              }}
            >
              Decline
            </Button>
            <Button
              variant="contained"
              onClick={onAnswer}
              startIcon={callType === 'video' ? <VideocamIcon /> : <CallIcon />}
              sx={{
                bgcolor: '#22c55e', color: '#fff', fontWeight: 800,
                minWidth: 56, minHeight: 56, borderRadius: '6px', px: 3,
                boxShadow: 'none',
                '&:hover': { bgcolor: '#16a34a', boxShadow: 'none' },
              }}
            >
              Answer
            </Button>
          </Box>
        </Paper>
      </Box>
    );
  }

  // ── ACTIVE / OUTGOING STATE ──
  return (
    <Box sx={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'rgba(15, 23, 42, 0.45)',
      p: isFullscreen ? 0 : 4
    }}>
      <Paper elevation={0} sx={{
        width: isFullscreen ? '100%' : '90%',
        maxWidth: isFullscreen ? '100%' : 1000,
        height: isFullscreen ? '100%' : '85vh',
        bgcolor: '#ffffff', borderRadius: isFullscreen ? 0 : '6px',
        border: '1px solid #e2e8f0',
        overflow: 'hidden', position: 'relative',
        display: 'flex', flexDirection: 'column',
        boxShadow: 'none',
      }}>
        {/* Main Video Area */}
        <Box sx={{ flex: 1, position: 'relative', bgcolor: '#0f172a' }}>
          {callType === 'video' && remoteStream ? (
            <video
              autoPlay
              playsInline
              ref={v => { if (v) v.srcObject = remoteStream; }}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          ) : (
            <Box sx={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 3 }}>
              <Avatar src={partnerAvatar} sx={{ width: 180, height: 180, fontSize: 70, border: '4px solid #e2e8f0', bgcolor: 'primary.main' }}>
                {partnerName.charAt(0)}
              </Avatar>
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="h4" sx={{ color: '#ffffff', fontWeight: 700 }}>
                  {remoteStream ? partnerName : `Calling ${partnerName}…`}
                </Typography>
                <Typography sx={{ color: '#94a3b8', fontWeight: 600 }}>{remoteStream ? 'Connected' : 'Calling…'}</Typography>
              </Box>
            </Box>
          )}

          {/* Local Video (floating) */}
          {callType === 'video' && localStream && (
            <Box sx={{
              position: 'absolute', top: 24, right: 24, width: isFullscreen ? 200 : 160, height: isFullscreen ? 280 : 220,
              borderRadius: '6px', overflow: 'hidden', border: '2px solid #e2e8f0',
              zIndex: 10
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

          {/* Top Controls */}
          <Box sx={{ position: 'absolute', top: 24, left: 24, display: 'flex', gap: 1 }}>
            <IconButton
              onClick={() => setIsFullscreen(!isFullscreen)}
              aria-label={isFullscreen ? 'Exit full screen' : 'Full screen'}
              sx={{ color: '#0f172a', bgcolor: '#ffffff', border: '1px solid #e2e8f0' }}
            >
              {isFullscreen ? <FullscreenExitIcon /> : <FullscreenIcon />}
            </IconButton>
          </Box>
        </Box>

        {/* Controls Bar — solid white, labelled buttons */}
        <Box sx={{
          minHeight: 88, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2,
          background: '#ffffff',
          borderTop: '1px solid #e2e8f0',
          p: 2,
        }}>
          <Button
            variant={isMuted ? 'contained' : 'outlined'}
            onClick={handleToggleMute}
            aria-label={isMuted ? 'Unmute' : 'Mute'}
            startIcon={isMuted ? <MicOffIcon /> : <MicIcon />}
            sx={{ minWidth: 56, minHeight: 56, borderRadius: '6px', fontWeight: 800 }}
          >
            {isMuted ? 'Unmute' : 'Mute'}
          </Button>
          <Button
            variant={!isVideoEnabled ? 'contained' : 'outlined'}
            onClick={handleToggleVideo}
            aria-label={!isVideoEnabled ? 'Turn video on' : 'Turn video off'}
            startIcon={!isVideoEnabled ? <VideocamOffIcon /> : <VideocamIcon />}
            sx={{ minWidth: 56, minHeight: 56, borderRadius: '6px', fontWeight: 800 }}
          >
            {!isVideoEnabled ? 'Video off' : 'Video on'}
          </Button>
          <Button
            variant="contained"
            onClick={onEndCall}
            aria-label="End call"
            startIcon={<CallEndIcon />}
            sx={{
              bgcolor: '#ef4444', color: '#fff', fontWeight: 800,
              minWidth: 56, minHeight: 56, borderRadius: '6px',
              boxShadow: 'none',
              '&:hover': { bgcolor: '#dc2626', boxShadow: 'none' },
            }}
          >
            End call
          </Button>
        </Box>
      </Paper>
    </Box>
  );
};
