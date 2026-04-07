import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StreamComponentProps } from './types';

export default function RemoteStream({ stream, muted, videoEnabled = true, trackUpdateTrigger }: StreamComponentProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isAutoplayMuted, setIsAutoplayMuted] = useState(false);

  const tryUnmute = useCallback(() => {
    if (!videoRef.current) return;
    videoRef.current.muted = false;
    videoRef.current.play().then(() => {
      setIsAutoplayMuted(false);
    }).catch(e => {
        console.warn('[RemoteStream.web] Manual unmute failed:', e);
    });
  }, []);

  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl) return;

    if (stream) {
      console.log('[RemoteStream.web] Evaluated stream:', stream.id, 'Tracks:', stream.getTracks().length);
      
      let needsPlay = false;
      if (videoEl.srcObject !== stream) {
        console.log('[RemoteStream.web] Attaching new stream to srcObject');
        videoEl.srcObject = stream;
        needsPlay = true;
      }
      
      // If a track update fired (e.g. video track arrived late or unmuted), we must explicitly
      // assure the video element plays, since some browsers freeze on black if unmuted asynchronously
      if (videoEl.paused) {
        needsPlay = true;
      }

      videoEl.onloadedmetadata = () => {
        console.log('[RemoteStream.web] Metadata loaded, forcing play');
        videoEl.play().catch(e => console.warn('[RemoteStream.web] Metadata AutoPlay blocked:', e));
      };
      
      if (needsPlay) {
        const playPromise = videoEl.play();
        if (playPromise !== undefined) {
            playPromise.then(() => {
                setIsAutoplayMuted(false);
                console.log('[RemoteStream.web] Play succeeded natively');
            }).catch((err) => {
                console.warn('[RemoteStream.web] Play blocked, falling back to muted auto-play', err);
                videoEl.muted = true;
                videoEl.play().then(() => {
                   setIsAutoplayMuted(true);
                }).catch(e => console.error('[RemoteStream.web] Muted fallback play failed:', e));
            });
        }
      }
    } else {
      videoEl.srcObject = null;
    }
  }, [stream, trackUpdateTrigger]);

  // Render the persistent media element regardless of video status to ensure audio tracks play
  const mediaElement = (
    <video
      ref={videoRef}
      autoPlay
      playsInline
      muted={isAutoplayMuted}
      disablePictureInPicture
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        borderRadius: 20,
        backgroundColor: '#000',
        display: videoEnabled ? 'block' : 'none' // Hide video visually but keep element for audio
      }}
    />
  );

  if (!stream || !videoEnabled) {
    console.log('[RemoteStream.web] Showing placeholder for audio-only or connecting state. Stream:', !!stream, 'VideoEnabled:', videoEnabled);
    return (
      <div style={{
        width: '100%',
        height: '100%',
        borderRadius: 20,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'radial-gradient(circle at 28% 22%, #123b7a 0%, #0f172a 48%, #020617 100%)',
        border: '1px solid rgba(148,163,184,0.28)',
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Hidden media element for continuous audio processing during placeholder view */}
        {mediaElement}

        <div style={{
          position: 'absolute',
          width: 280,
          height: 280,
          borderRadius: '50%',
          background: 'rgba(45,212,191,0.12)',
          filter: 'blur(8px)',
          top: -120,
          right: -90
        }} />
        <div style={{
          width: 92,
          height: 92,
          borderRadius: 46,
          background: 'linear-gradient(160deg, #2563eb 0%, #1d4ed8 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 14,
          boxShadow: '0 10px 24px rgba(29,78,216,0.45)',
          border: '1px solid rgba(191,219,254,0.55)',
          zIndex: 5
        }}>
          <span style={{ fontSize: 32 }}>👤</span>
        </div>
        <span style={{ color: '#e2e8f0', fontWeight: 700, fontSize: 16, zIndex: 5 }}>
          {!stream ? 'Connecting stream...' : 'Voice Call Active'}
        </span>
        <span style={{ color: '#94a3b8', fontWeight: 500, fontSize: 13, marginTop: 6, zIndex: 5 }}>
          {!stream ? 'Searching for stable connection' : 'Secure encrypted audio transmission'}
        </span>

        {isAutoplayMuted && (
          <div
            onClick={tryUnmute}
            style={{
              marginTop: 20,
              background: 'rgba(59, 130, 246, 0.25)',
              border: '1px solid rgba(59, 130, 246, 0.5)',
              borderRadius: 999,
              padding: '8px 16px',
              color: '#FFFFFF',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
              zIndex: 10
            }}
          >
            Click to hear audio
          </div>
        )}
      </div>
    );
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', minHeight: 300, borderRadius: 20, overflow: 'hidden' }}>
      {mediaElement}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 100,
          background: 'linear-gradient(180deg, rgba(2,6,23,0.6) 0%, rgba(2,6,23,0) 100%)',
          pointerEvents: 'none'
        }}
      />

      {isAutoplayMuted && (
        <div
          onClick={tryUnmute}
          style={{
            position: 'absolute',
            left: 16,
            bottom: 16,
            background: 'rgba(15, 23, 42, 0.78)',
            border: '1px solid rgba(148,163,184,0.35)',
            borderRadius: 999,
            padding: '8px 12px',
            color: '#E2E8F0',
            fontSize: 12,
            fontWeight: 700,
            cursor: 'pointer'
          }}
        >
          Tap to enable sound
        </div>
      )}
      {muted && (
        <div style={{ position: 'absolute', top: 16, right: 16, background: 'rgba(190, 24, 93, 0.84)', border: '1px solid rgba(249,168,212,0.75)', borderRadius: 999, padding: '5px 10px', display: 'flex', alignItems: 'center' }}>
          <span style={{ fontSize: 11, color: 'white', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.4 }}>Partner muted</span>
        </div>
      )}
    </div>
  );
}
