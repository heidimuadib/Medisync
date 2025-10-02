import React from 'react';

interface Props {
  stream?: MediaStream;
}

export default function VideoStream({ stream }: Props) {
  // Replace with real video stream rendering (e.g., <video> element)
  return (
    <div style={{ width: 320, height: 180, background: 'rgba(59,130,246,0.12)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: 8 }}>
      <span style={{ color: '#0f172a', fontWeight: 700, fontSize: 14 }}>Video Stream (Web)</span>
    </div>
  );
}
