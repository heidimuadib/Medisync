import React from 'react';

interface Props {
  stream?: MediaStream;
}

export default function VideoStream({ stream }: Props) {
  const videoRef = React.useRef<HTMLVideoElement>(null);

  React.useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  if (!stream) {
    return (
      <div style={{ width: 320, height: 180, background: 'rgba(59,130,246,0.12)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: 8 }}>
        <span style={{ color: '#0f172a', fontWeight: 700, fontSize: 14 }}>No Video Stream</span>
      </div>
    );
  }

  return (
    <video
      ref={videoRef}
      autoPlay
      playsInline
      style={{
        width: 320,
        height: 180,
        backgroundColor: '#000',
        borderRadius: 12,
        margin: 8,
        objectFit: 'cover'
      }}
    />
  );
}
