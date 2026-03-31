import React, { useEffect, useRef } from 'react';
import { StreamComponentProps } from './types';

export default function LocalPreview({ stream, muted, videoEnabled = true, trackUpdateTrigger }: StreamComponentProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      if (videoRef.current.srcObject !== stream) {
        videoRef.current.srcObject = stream;
      }
    } else if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, [stream, videoEnabled, trackUpdateTrigger]);

  if (!stream || !videoEnabled) {
    return (
      <div style={{
        width: '100%',
        height: '100%',
        background: 'linear-gradient(180deg, #0f172a 0%, #020617 100%)',
        borderRadius: 14,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        border: '1px solid rgba(148,163,184,0.3)',
        boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.02)'
      }}>
        <span style={{ fontSize: 24, marginBottom: 6 }}>👤</span>
        <span style={{ color: '#cbd5e1', fontWeight: 700, fontSize: 10, letterSpacing: 0.4, textTransform: 'uppercase' }}>
          Camera off
        </span>
      </div>
    );
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', borderRadius: 14, overflow: 'hidden' }}>
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        disablePictureInPicture
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          borderRadius: 14,
          backgroundColor: '#000',
          transform: 'scaleX(-1)' // Mirror local preview
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          border: '1px solid rgba(226,232,240,0.35)',
          borderRadius: 14,
          pointerEvents: 'none'
        }}
      />
      {muted && (
        <div style={{ position: 'absolute', bottom: 8, right: 8, background: 'rgba(190, 24, 93, 0.86)', border: '1px solid rgba(249,168,212,0.7)', borderRadius: 999, padding: '3px 8px' }}>
          <span style={{ fontSize: 10, color: 'white', fontWeight: 700, textTransform: 'uppercase' }}>Muted</span>
        </div>
      )}
    </div>
  );
}
