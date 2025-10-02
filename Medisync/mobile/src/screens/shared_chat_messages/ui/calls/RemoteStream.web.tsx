import React from 'react';

interface Props {
  stream?: MediaStream;
  muted?: boolean;
}

export default function RemoteStream({ stream, muted }: Props) {
  // Replace with real video stream rendering (e.g., <video> element)
  return (
    <div style={{ width: 240, height: 320, background: 'rgba(59,130,246,0.12)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: 8 }}>
      <span style={{ color: '#0f172a', fontWeight: 700, fontSize: 14 }}>{muted ? 'Remote Mic Off' : 'Remote Mic On'} (Web)</span>
    </div>
  );
}
