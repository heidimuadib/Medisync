import React from 'react';
import type { DesktopMessage, FormatTime, FormatDate } from './types';

type Props = {
  message: DesktopMessage;
  isOwn: boolean;
  showDate: boolean;
  formatTime: FormatTime;
  formatDate: FormatDate;
};

export default function DesktopMessageItem({ message, isOwn, showDate, formatTime, formatDate }: Props) {
  return (
    <>
      {showDate && (
        <div className="desktop-chat-date-divider">{formatDate(message.timestamp)}</div>
      )}
      <div className={`desktop-chat-message ${isOwn ? 'own' : 'other'}`}>
        <div className="desktop-chat-message-content">{message.content}</div>
        <div className="desktop-chat-message-time">{formatTime(message.timestamp)}</div>
      </div>
    </>
  );
}
