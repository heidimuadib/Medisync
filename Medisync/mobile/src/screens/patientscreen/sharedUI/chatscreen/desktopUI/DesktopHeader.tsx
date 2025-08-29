import React from 'react';

type Props = {
  doctorName: string;
  specialization?: string;
  initials: string;
  onBack: () => void;
};

export default function DesktopHeader({ doctorName, specialization, initials, onBack }: Props) {
  return (
    <div className="desktop-chat-header">
      <button className="desktop-chat-back-btn" onClick={onBack}>← Back</button>
      <div className="desktop-chat-doctor-info">
        <div className="desktop-chat-doctor-avatar">
          <div className="desktop-chat-doctor-avatar-text">{initials}</div>
        </div>
        <div className="desktop-chat-doctor-details">
          <div className="desktop-chat-doctor-name">{doctorName}</div>
          {specialization ? (
            <div className="desktop-chat-doctor-specialization">{specialization}</div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
