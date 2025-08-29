import React from 'react';
import DesktopHeader from './DesktopHeader';
import DesktopMessageList from './DesktopMessageList';
import DesktopInput from './DesktopInput';
import type { DesktopDoctor, DesktopMessage, FormatTime, FormatDate } from './types';

type Props = {
  userId?: string;
  doctor: DesktopDoctor | null;
  messages: DesktopMessage[];
  newMessage: string;
  isTyping?: boolean;
  onBack: () => void;
  onChangeMessage: (text: string) => void;
  onSend: () => void;
  onTyping?: () => void;
  formatTime: FormatTime;
  formatDate: FormatDate;
  getInitials: (firstName: string, lastName: string) => string;
};

export default function DesktopChatLayout({ userId, doctor, messages, newMessage, isTyping, onBack, onChangeMessage, onSend, onTyping, formatTime, formatDate, getInitials }: Props) {
  if (!doctor) {
    return (
      <div className="desktop-chat-container">
        <div className="desktop-chat-empty">
          <div className="desktop-chat-empty-icon">💬</div>
          <div className="desktop-chat-empty-title">No doctor selected</div>
          <div className="desktop-chat-empty-sub">Please select a doctor to start chatting</div>
          <button className="desktop-chat-back-btn" onClick={onBack}>← Back to Messages</button>
        </div>
        <style dangerouslySetInnerHTML={{ __html: `
          .desktop-chat-container { display:flex; flex-direction:column; min-height: 80vh; background:#fff; border:1px solid #e2e8f0; border-radius:8px; }
          .desktop-chat-empty { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center; color:#64748b; padding:24px; }
          .desktop-chat-empty-icon { font-size:32px; margin-bottom:8px; }
          .desktop-chat-empty-title { font-weight:700; color:#1e293b; }
          .desktop-chat-empty-sub { font-size:14px; }
          .desktop-chat-back-btn { margin-top:12px; padding:8px 12px; border-radius:8px; border:1px solid #e2e8f0; background:#f8fafc; cursor:pointer; }
        ` }} />
      </div>
    );
  }

  return (
    <div className="desktop-chat-container">
      <DesktopHeader
        doctorName={`Dr. ${doctor.first_name} ${doctor.last_name}`}
        specialization={doctor.specialization}
        initials={getInitials(doctor.first_name, doctor.last_name)}
        onBack={onBack}
      />

      <DesktopMessageList
        userId={userId}
        messages={messages}
        isTyping={isTyping}
        formatTime={formatTime}
        formatDate={formatDate}
      />

      <DesktopInput
        value={newMessage}
        onChange={onChangeMessage}
        onSend={onSend}
        onTyping={onTyping}
      />
      <style dangerouslySetInnerHTML={{ __html: `
        .desktop-chat-container { display:flex; flex-direction:column; min-height: 80vh; background:#fff; border:1px solid #e2e8f0; border-radius:8px; }
        .desktop-chat-header { display:flex; align-items:center; gap:12px; padding:12px; border-bottom:1px solid #e2e8f0; }
        .desktop-chat-back-btn { padding:8px 12px; border-radius:8px; border:1px solid #e2e8f0; background:#f8fafc; cursor:pointer; }
        .desktop-chat-doctor-info { display:flex; align-items:center; gap:12px; }
        .desktop-chat-doctor-avatar { width:36px; height:36px; border-radius:50%; background:#3b82f6; display:flex; align-items:center; justify-content:center; }
        .desktop-chat-doctor-avatar-text { color:#fff; font-weight:700; }
        .desktop-chat-doctor-name { font-weight:700; color:#1e293b; }
        .desktop-chat-doctor-specialization { font-size:12px; color:#64748b; }
        .desktop-chat-messages { flex:1; overflow:auto; background:#f8fafc; }
        .desktop-chat-empty-messages { text-align:center; color:#64748b; padding:24px; }
        .desktop-chat-empty-messages-icon { font-size:32px; margin-bottom:8px; }
        .desktop-chat-empty-messages-title { font-weight:700; color:#1e293b; }
        .desktop-chat-empty-messages-sub { font-size:14px; }
        .desktop-chat-messages-list { padding:16px; display:flex; flex-direction:column; gap:8px; }
        .desktop-chat-date-divider { text-align:center; color:#64748b; font-size:12px; margin:8px 0; }
        .desktop-chat-message { max-width: 70%; padding:10px 12px; border-radius:12px; display:inline-flex; flex-direction:column; gap:4px; }
        .desktop-chat-message.own { align-self:flex-end; background:#3b82f6; color:#fff; }
        .desktop-chat-message.other { align-self:flex-start; background:#e2e8f0; color:#1e293b; }
        .desktop-chat-message-time { font-size:10px; opacity:0.8; align-self:flex-end; }
        .desktop-chat-typing { padding:8px; }
        .desktop-chat-typing-dots { display:inline-block; width:24px; text-align:center; }
        .desktop-chat-typing-dots span { display:inline-block; width:4px; height:4px; margin:0 1px; background:#64748b; border-radius:50%; animation: blink 1.4s infinite both; }
        .desktop-chat-typing-dots span:nth-child(2) { animation-delay: .2s; }
        .desktop-chat-typing-dots span:nth-child(3) { animation-delay: .4s; }
        @keyframes blink { 0%, 80%, 100% { opacity:0; } 40% { opacity:1; } }
        .desktop-chat-input { border-top:1px solid #e2e8f0; background:#fff; }
        .desktop-chat-input-wrapper { display:flex; gap:8px; padding:12px; }
        .desktop-chat-input-field { flex:1; border:1px solid #e2e8f0; border-radius:8px; padding:8px 10px; }
        .desktop-chat-send-btn { padding:8px 12px; background:#3b82f6; color:#fff; border:none; border-radius:8px; cursor:pointer; }
      ` }} />
    </div>
  );
}
