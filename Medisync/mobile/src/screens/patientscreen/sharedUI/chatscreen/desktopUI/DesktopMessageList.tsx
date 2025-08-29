import React, { useRef, useEffect } from 'react';
import DesktopMessageItem from './DesktopMessageItem';
import type { DesktopMessage, FormatTime, FormatDate } from './types';

type Props = {
  userId?: string;
  messages: DesktopMessage[];
  isTyping?: boolean;
  formatTime: FormatTime;
  formatDate: FormatDate;
};

export default function DesktopMessageList({ userId, messages, isTyping, formatTime, formatDate }: Props) {
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isTyping]);

  return (
    <div className="desktop-chat-messages">
      {messages.length === 0 ? (
        <div className="desktop-chat-empty-messages">
          <div className="desktop-chat-empty-messages-icon">💬</div>
          <div className="desktop-chat-empty-messages-title">No messages yet</div>
          <div className="desktop-chat-empty-messages-sub">Start the conversation with your doctor</div>
        </div>
      ) : (
        <div className="desktop-chat-messages-list">
          {messages.map((m, idx) => {
            const isOwn = m.sender_id === userId;
            const showDate = idx === 0 || formatDate(m.timestamp) !== formatDate(messages[idx - 1].timestamp);
            return (
              <DesktopMessageItem
                key={m.id}
                message={m}
                isOwn={isOwn}
                showDate={showDate}
                formatTime={formatTime}
                formatDate={formatDate}
              />
            );
          })}
          {isTyping && (
            <div className="desktop-chat-typing">
              <div className="desktop-chat-typing-dots">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>
      )}
    </div>
  );
}
