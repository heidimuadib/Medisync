import React, { useEffect, useRef } from 'react';

interface Props {
  stream?: MediaStream;
  muted?: boolean;
}

export default function RemoteStream({ stream, muted }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  if (!stream) {
    return (
      <div style={{ width: '100%', height: '100%', background: 'rgba(15, 23, 42, 0.9)', borderRadius: 18, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(59, 130, 246, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
          <span style={{ fontSize: 32 }}>👤</span>
        </div>
        <span style={{ color: '#94a3b8', fontWeight: 600, fontSize: 16 }}>Waiting for connection...</span>
      </div>
    );
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', minHeight: 300 }}>
      <video
        ref={videoRef}
        autoPlay
        playsInline
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          borderRadius: 18,
          backgroundColor: '#000'
        }}
      />
      {muted && (
        <div style={{ position: 'absolute', top: 16, right: 16, background: 'rgba(239, 68, 68, 0.8)', borderRadius: 8, padding: '4px 8px', display: 'flex', alignItems: 'center' }}>
           <span style={{ fontSize: 12, color: 'white', fontWeight: 600 }}>Partner Muted</span>
        </div>
      )}
    </div>
  );
}
