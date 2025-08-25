import React from 'react';
import { useChatLogic } from '../shared/useChatLogic';

interface Props {
  selectedPatient?: any;
  onBackToMessages?: () => void;
}

export default function ChatMobileUI({ selectedPatient: initialPatient, onBackToMessages }: Props) {
  const {
    user,
    selectedPatient,
    messages,
    newMessage,
    setNewMessage,
    loading,
    isTyping,
    messagesEndRef,
    handlePatientSelect,
    sendMessage,
    formatTime,
    formatDate,
    getInitials,
  } = useChatLogic();

  React.useEffect(() => {
    if (initialPatient && !selectedPatient) {
      handlePatientSelect(initialPatient);
    }
  }, [initialPatient, selectedPatient, handlePatientSelect]);

  if (!user || user.role !== 'DOCTOR') {
    return <div className="container"><div className="error-text">Access denied. Only doctors can view this screen.</div></div>;
  }

  if (!selectedPatient) {
    return (
      <div className="mobile-container">
        <div className="mobile-header">
          <h1 className="mobile-header-title">Select a patient to chat</h1>
        </div>
      </div>
    );
  }

  return (
    <div className="mobile-chat-container">
      <div className="mobile-chat-header">
        <button className="mobile-back-button" onClick={onBackToMessages}>← Back</button>
        <div className="mobile-chat-header-info">
          <div className="mobile-chat-avatar"><span className="mobile-chat-avatar-text">{getInitials(`${selectedPatient.first_name} ${selectedPatient.last_name}`)}</span></div>
          <div>
            <div className="mobile-chat-name">{selectedPatient.first_name} {selectedPatient.last_name}</div>
            <div className="mobile-chat-email">{selectedPatient.email}</div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="mobile-loading-container"><div className="mobile-loading-text">Loading messages...</div></div>
      ) : (
        <div className="mobile-messages-container">
          {messages.map((message, index) => {
            const isOwn = message.senderId === user?.id;
            const showDate = index === 0 || formatDate(message.timestamp) !== formatDate(messages[index - 1].timestamp);
            return (
              <div key={message.id}>
                {showDate && <div className="mobile-date-separator"><span className="mobile-date-separator-text">{formatDate(message.timestamp)}</span></div>}
                <div className={`mobile-message-container ${isOwn ? 'mobile-own-message' : 'mobile-other-message'}`}>
                  {!isOwn && <div className="mobile-other-avatar"><span className="mobile-other-avatar-text">{getInitials(`${selectedPatient.first_name} ${selectedPatient.last_name}`)}</span></div>}
                  <div className={`mobile-message-bubble ${isOwn ? 'mobile-own-bubble' : 'mobile-other-bubble'}`}>
                    <div className="mobile-message-text">{message.content}</div>
                    <div className="mobile-message-footer"><span className={`mobile-message-time ${isOwn ? 'mobile-own-time' : 'mobile-other-time'}`}>{formatTime(message.timestamp)}</span></div>
                  </div>
                </div>
              </div>
            );
          })}
          {isTyping && (
            <div className="mobile-chat-typing"><div className="mobile-chat-typing-dots"><span></span><span></span><span></span></div></div>
          )}
          <div ref={messagesEndRef} />
        </div>
      )}

      <div className="mobile-input-container">
        <div className="mobile-input-wrapper">
          <textarea className="mobile-message-input" placeholder="Type your message..." value={newMessage} onChange={(e) => setNewMessage((e.target as any).value)} rows={1} />
          <button className={`mobile-send-button ${newMessage.trim() ? 'mobile-active' : 'mobile-inactive'}`} onClick={sendMessage} disabled={!newMessage.trim()}>📤</button>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .mobile-chat-container { display: flex; flex-direction: column; height: 100vh; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
        .mobile-chat-header { background-color: #3b82f6; padding: 16px; display: flex; align-items: center; gap: 12px; color: white; position: sticky; top: 0; z-index: 10; }
        .mobile-back-button { background: none; border: none; font-size: 16px; color: white; cursor: pointer; padding: 8px; border-radius: 4px; transition: background-color 0.2s; }
        .mobile-back-button:hover { background-color: rgba(255, 255, 255, 0.1); }
        .mobile-chat-header-info { display: flex; align-items: center; gap: 12px; flex: 1; }
        .mobile-chat-avatar { width: 40px; height: 40px; border-radius: 20px; background-color: rgba(255, 255, 255, 0.2); display: flex; justify-content: center; align-items: center; }
        .mobile-chat-avatar-text { color: white; font-weight: 600; font-size: 14px; }
        .mobile-chat-name { font-size: 16px; font-weight: 600; color: white; }
        .mobile-chat-email { font-size: 12px; color: rgba(255, 255, 255, 0.8); }
        .mobile-messages-container { flex: 1; padding: 16px; padding-bottom: 80px; overflow-y: auto; display: flex; flex-direction: column; gap: 8px; }
        .mobile-date-separator { text-align: center; margin: 16px 0; }
        .mobile-date-separator-text { font-size: 12px; color: #64748b; background-color: #f1f5f9; padding: 6px 12px; border-radius: 12px; font-weight: 500; }
        .mobile-message-container { display: flex; align-items: flex-end; gap: 8px; }
        .mobile-message-container.mobile-own-message { justify-content: flex-end; }
        .mobile-message-container.mobile-other-message { justify-content: flex-start; }
        .mobile-other-avatar { width: 32px; height: 32px; border-radius: 16px; background-color: #3b82f6; display: flex; justify-content: center; align-items: center; margin-right: 8px; flex-shrink: 0; }
        .mobile-other-avatar-text { color: white; font-weight: 600; font-size: 12px; }
        .mobile-message-bubble { max-width: 80%; padding: 12px 16px; border-radius: 20px; position: relative; }
        .mobile-own-bubble { background-color: #3b82f6; color: white; border-bottom-right-radius: 6px; }
        .mobile-other-bubble { background-color: #f1f5f9; color: #1e293b; border-bottom-left-radius: 6px; }
        .mobile-message-text { font-size: 16px; line-height: 22px; margin-bottom: 6px; word-wrap: break-word; }
        .mobile-message-footer { display: flex; justify-content: space-between; align-items: center; margin-top: 4px; }
        .mobile-message-time { font-size: 11px; font-weight: 500; }
        .mobile-own-time { color: #dbeafe; text-align: right; }
        .mobile-other-time { color: #94a3b8; }
        .mobile-input-container { background-color: white; border-top: 1px solid #e2e8f0; padding: 16px; position: fixed; bottom: 0; left: 0; right: 0; z-index: 5; box-shadow: 0 -2px 10px rgba(0,0,0,0.1); }
        .mobile-input-wrapper { display: flex; align-items: flex-end; gap: 12px; }
        .mobile-message-input { flex: 1; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 24px; padding: 12px 20px; font-size: 16px; color: #1e293b; resize: none; font-family: inherit; outline: none; transition: border-color 0.2s; }
        .mobile-message-input:focus { border-color: #3b82f6; }
        .mobile-send-button { width: 44px; height: 44px; border-radius: 22px; border: none; display: flex; justify-content: center; align-items: center; cursor: pointer; font-size: 18px; transition: background-color 0.2s; }
        .mobile-send-button.mobile-active { background-color: #3b82f6; }
        .mobile-send-button.mobile-inactive { background-color: #e2e8f0; cursor: not-allowed; }
        .mobile-send-button.mobile-active:hover { background-color: #2563eb; }
        .mobile-loading-container { flex: 1; display: flex; justify-content: center; align-items: center; }
        .mobile-loading-text { font-size: 16px; color: #64748b; }
        .mobile-chat-typing { padding: 16px; display: flex; align-items: center; }
        .mobile-chat-typing-dots { display: flex; gap: 4px; }
        .mobile-chat-typing-dots span { width: 8px; height: 8px; border-radius: 50%; background-color: #94a3b8; animation: typing 1.4s infinite ease-in-out; }
        .mobile-chat-typing-dots span:nth-child(1) { animation-delay: -0.32s; }
        .mobile-chat-typing-dots span:nth-child(2) { animation-delay: -0.16s; }
        @keyframes typing { 0%, 80%, 100% { transform: scale(0); } 40% { transform: scale(1); } }
        .error-text { font-size: 16px; color: #ef4444; text-align: center; margin-top: 100px; }
      ` }} />
    </div>
  );
}


