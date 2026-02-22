import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StreamComponentProps } from './types';

export default function RemoteStream({ stream, muted, videoEnabled = true }: StreamComponentProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isAutoplayMuted, setIsAutoplayMuted] = useState(false);

  const tryUnmute = useCallback(async () => {
    if (!videoRef.current) return;
    try {
      videoRef.current.muted = false;
      await videoRef.current.play();
      setIsAutoplayMuted(false);
      console.log('[RemoteStream.web] Unmuted remote video successfully');
    } catch (e) {
      console.warn('[RemoteStream.web] Unmute blocked by browser policy:', e);
      videoRef.current.muted = true;
      setIsAutoplayMuted(true);
    }
  }, []);

  useEffect(() => {
    // We attach the stream if it exists, regardless of videoEnabled, 
    // because audio tracks need a media element to play.
    if (videoRef.current && stream) {
      console.log('[RemoteStream.web] Attaching stream to media element. Stream:', stream.id, 'VideoEnabled:', videoEnabled);
      stream.getTracks().forEach((track: any) => {
        console.log('[RemoteStream.web] Track found:', track.kind, 'enabled:', track.enabled, 'readyState:', track.readyState);
      });

      const videoEl = videoRef.current;

      // Only set srcObject if it's different to avoid unnecessary reloads
      if (videoEl.srcObject !== stream) {
        videoEl.srcObject = stream;
      }

      // Try playing
      const playMedia = async () => {
        try {
          videoEl.muted = false;
          await videoEl.play();
          setIsAutoplayMuted(false);
          console.log('[RemoteStream.web] Playback started successfully');
        } catch (e) {
          console.warn('[RemoteStream.web] Initial play blocked, retrying muted:', e);
          try {
            videoEl.muted = true;
            await videoEl.play();
            setIsAutoplayMuted(true);
            console.log('[RemoteStream.web] Playing muted (requires user interaction to unmute)');
          } catch (e2) {
            console.error('[RemoteStream.web] Playback failed completely:', e2);
          }
        }
      };

      playMedia();

      const logVideoState = () => {
        console.log('[RemoteStream.web] Media element state:', {
          readyState: videoEl.readyState,
          videoWidth: videoEl.videoWidth,
          paused: videoEl.paused,
          muted: videoEl.muted
        });
      };

      videoEl.addEventListener('loadedmetadata', logVideoState);
      videoEl.addEventListener('canplay', logVideoState);

      return () => {
        videoEl.removeEventListener('loadedmetadata', logVideoState);
        videoEl.removeEventListener('canplay', logVideoState);
      };
    } else if (videoRef.current) {
      console.log('[RemoteStream.web] Detaching stream: No stream provided');
      videoRef.current.srcObject = null;
      setIsAutoplayMuted(false);
    }
  }, [stream, videoEnabled]); // Keep videoEnabled in deps to trigger re-check if user interaction state changes or UI needs update

  // Render the persistent media element regardless of video status to ensure audio tracks play
  const mediaElement = (
    <video
      ref={videoRef}
      autoPlay
      playsInline
      muted={isAutoplayMuted}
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
      <div
        style={{
          position: 'absolute',
          top: 14,
          left: 14,
          background: 'rgba(15,23,42,0.58)',
          border: '1px solid rgba(148,163,184,0.35)',
          borderRadius: 999,
          padding: '5px 10px',
          color: '#f8fafc',
          fontSize: 11,
          fontWeight: 700,
          letterSpacing: 0.5,
          textTransform: 'uppercase'
        }}
      >
        Live
      </div>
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
