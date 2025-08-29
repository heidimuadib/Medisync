import React from 'react';
import type { DesktopDoctor, FormatLastMessageTime } from './types';

type Props = {
  conversations: DesktopDoctor[];
  onSelect: (doctor: DesktopDoctor) => void;
  formatLastMessageTime: FormatLastMessageTime;
};

export default function DesktopConversationList({ conversations, onSelect, formatLastMessageTime }: Props) {
  if (conversations.length === 0) {
    return (
      <div className="desktop-empty">
        <div className="desktop-empty-icon">💬</div>
        <div className="desktop-empty-title">No conversations yet</div>
        <div className="desktop-empty-sub">Start a conversation with your doctor</div>
      </div>
    );
  }

  return (
    <div className="desktop-list">
      {conversations.map(doctor => (
        <div className="desktop-row" key={doctor.id} onClick={() => onSelect(doctor)}>
          <div className="desktop-avatar">
            <div className="desktop-avatar-text">
              {doctor.first_name.charAt(0)}{doctor.last_name.charAt(0)}
            </div>
          </div>
          <div className="desktop-row-main">
            <div className="desktop-row-name">Dr. {doctor.first_name} {doctor.last_name}</div>
            <div className="desktop-row-meta">
              <div className="desktop-row-time">{formatLastMessageTime(doctor.lastMessageTime)}</div>
            </div>
            <div className="desktop-row-last">{doctor.lastMessage}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
