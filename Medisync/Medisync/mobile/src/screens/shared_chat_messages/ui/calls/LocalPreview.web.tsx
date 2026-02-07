import React, { useEffect, useRef } from 'react';

interface Props {
  stream?: MediaStream;
  muted?: boolean;
}

export default function LocalPreview({ stream, muted }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  if (!stream) {
    return (
      <div style={{ width: 120, height: 160, background: 'rgba(59,130,246,0.12)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: 8 }}>
        <span style={{ color: '#0f172a', fontWeight: 700, fontSize: 12 }}>No Stream</span>
      </div>
    );
  }

  return (
    <div style={{ position: 'relative', width: 120, height: 160, margin: 8 }}>
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          borderRadius: 12,
          backgroundColor: '#000',
          transform: 'scaleX(-1)' // Mirror local preview
        }}
      />
      {muted && (
        <div style={{ position: 'absolute', bottom: 8, right: 8, background: 'rgba(239, 68, 68, 0.8)', borderRadius: '50%', padding: 4 }}>
           <span style={{ fontSize: 10, color: 'white' }}>🔇</span>
        </div>
      )}
    </div>
  );
}
