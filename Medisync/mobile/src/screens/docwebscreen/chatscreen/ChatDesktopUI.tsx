import React from 'react';
import { useChatLogic } from '../shared/useChatLogic';

interface Props {
  selectedPatient?: any;
  onBackToMessages?: () => void;
}

export default function ChatDesktopUI({ selectedPatient: initialPatient, onBackToMessages }: Props) {
  const {
    user,
    patients,
    selectedPatient,
    messages,
    newMessage,
    setNewMessage,
    loading,
    patientsLoading,
    messagesEndRef,
    fetchPatients,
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

  return (
    <div className="chat-container">
      <div className="chat-header">
        <div className="header-left">
          {onBackToMessages && (
            <button className="back-button" onClick={onBackToMessages}>← Back</button>
          )}
          <h1 className="header-title">Patient Chat</h1>
        </div>
        <button className="refresh-button" onClick={fetchPatients}>🔄</button>
      </div>

      <div className="chat-content">
        <div className="patients-section">
          <h2 className="section-title">Patients</h2>
          {patientsLoading ? (
            <div className="loading-container"><div className="loading-text">Loading patients...</div></div>
          ) : (
            <div className="patients-list">
              {patients.map((patient) => (
                <div key={patient.id} className={`patient-card ${selectedPatient?.id === patient.id ? 'selected' : ''}`} onClick={() => handlePatientSelect(patient)}>
                  <div className="patient-avatar"><span className="avatar-text">{getInitials(`${patient.first_name} ${patient.last_name}`)}</span></div>
                  <div className="patient-info">
                    <div className="patient-name">{patient.first_name} {patient.last_name}</div>
                    <div className="patient-email">{patient.email}</div>
                    {patient.lastMessage && <div className="last-message">{patient.lastMessage}</div>}
                  </div>
                  {patient.unreadCount > 0 && <div className="unread-badge"><span className="unread-count">{patient.unreadCount}</span></div>}
                </div>
              ))}
            </div>
          )}
        </div>

        {selectedPatient ? (
          <div className="chat-section">
            <div className="chat-header-info">
              <div className="chat-header-avatar"><span className="chat-avatar-text">{getInitials(`${selectedPatient.first_name} ${selectedPatient.last_name}`)}</span></div>
              <div>
                <div className="chat-header-name">{selectedPatient.first_name} {selectedPatient.last_name}</div>
                <div className="chat-header-email">{selectedPatient.email}</div>
              </div>
            </div>
            {loading ? (
              <div className="loading-container"><div className="loading-text">Loading messages...</div></div>
            ) : (
              <div className="messages-container">
                {messages.map((message, index) => {
                  const isOwn = message.senderId === user?.id;
                  const showDate = index === 0 || formatDate(message.timestamp) !== formatDate(messages[index - 1].timestamp);
                  return (
                    <div key={message.id}>
                      {showDate && (<div className="date-separator"><span className="date-separator-text">{formatDate(message.timestamp)}</span></div>)}
                      <div className={`message-container ${isOwn ? 'own-message' : 'other-message'}`}>
                        {!isOwn && (<div className="other-message-avatar"><span className="other-avatar-text">{getInitials(`${selectedPatient.first_name} ${selectedPatient.last_name}`)}</span></div>)}
                        <div className={`message-bubble ${isOwn ? 'own-bubble' : 'other-bubble'}`}>
                          <div className="message-text">{message.content}</div>
                          <div className="message-footer">
                            <span className={`message-time ${isOwn ? 'own-time' : 'other-time'}`}>{formatTime(message.timestamp)}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>
            )}
            <div className="input-container">
              <div className="input-wrapper">
                <textarea className="message-input" placeholder="Type your message..." value={newMessage} onChange={(e) => setNewMessage((e.target as any).value)} maxLength={500} rows={1} />
                <button className={`send-button ${newMessage.trim() ? 'active' : 'inactive'}`} onClick={sendMessage} disabled={!newMessage.trim()}>📤</button>
              </div>
            </div>
          </div>
        ) : (
          <div className="no-patient-container">
            <div className="no-patient-icon">💬</div>
            <div className="no-patient-title">Select a Patient</div>
            <div className="no-patient-subtitle">Choose a patient from the list to start chatting</div>
          </div>
        )}
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .chat-container { display: flex; flex-direction: column; height: 100vh; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
        .chat-header { background-color: #3b82f6; padding: 20px; display: flex; align-items: center; justify-content: space-between; color: white; }
        .header-left { display: flex; align-items: center; }
        .header-title { margin: 0; font-size: 24px; font-weight: 600; }
        .refresh-button { background: none; border: none; font-size: 20px; color: white; cursor: pointer; padding: 8px; border-radius: 4px; transition: background-color 0.2s; }
        .refresh-button:hover { background-color: rgba(255, 255, 255, 0.1); }
        .back-button { background: none; border: none; font-size: 16px; color: white; cursor: pointer; padding: 8px; border-radius: 4px; transition: background-color 0.2s; margin-right: 10px; }
        .back-button:hover { background-color: rgba(255, 255, 255, 0.1); }
        .chat-content { display: flex; flex: 1; overflow: hidden; }
        .patients-section { width: 300px; border-right: 1px solid #e2e8f0; background-color: white; padding: 20px; overflow-y: auto; }
        .section-title { font-size: 18px; font-weight: 600; color: #1e293b; margin-bottom: 16px; margin-top: 0; }
        .patients-list { display: flex; flex-direction: column; gap: 8px; }
        .patient-card { display: flex; align-items: center; padding: 12px; background-color: white; border-radius: 8px; border: 1px solid #e2e8f0; cursor: pointer; transition: all 0.2s ease; }
        .patient-card:hover { border-color: #3b82f6; background-color: #f8fafc; }
        .patient-card.selected { border-color: #3b82f6; background-color: #eff6ff; }
        .patient-avatar { width: 40px; height: 40px; border-radius: 20px; background-color: #3b82f6; display: flex; justify-content: center; align-items: center; margin-right: 12px; flex-shrink: 0; }
        .avatar-text { color: white; font-weight: 600; font-size: 14px; }
        .patient-info { flex: 1; min-width: 0; }
        .patient-name { font-size: 14px; font-weight: 600; color: #1e293b; margin-bottom: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .patient-email { font-size: 12px; color: #64748b; margin-bottom: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .last-message { font-size: 12px; color: #94a3b8; font-style: italic; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .unread-badge { background-color: #ef4444; border-radius: 10px; min-width: 20px; height: 20px; display: flex; justify-content: center; align-items: center; flex-shrink: 0; }
        .unread-count { color: white; font-size: 10px; font-weight: 600; }
        .chat-section { flex: 1; display: flex; flex-direction: column; background-color: white; min-height: 0; }
        .chat-header-info { background-color: white; padding: 16px; border-bottom: 1px solid #e2e8f0; display: flex; align-items: center; gap: 12px; position: sticky; top: 0; z-index: 10; }
        .chat-header-avatar { width: 40px; height: 40px; border-radius: 20px; background-color: #3b82f6; display: flex; justify-content: center; align-items: center; }
        .chat-avatar-text { color: white; font-weight: 600; font-size: 14px; }
        .chat-header-name { font-size: 16px; font-weight: 600; color: #1e293b; }
        .chat-header-email { font-size: 12px; color: #64748b; }
        .messages-container { flex: 1; padding: 20px; padding-bottom: 6rem; overflow-y: auto; display: flex; flex-direction: column; gap: 8px; }
        .date-separator { text-align: center; margin: 16px 0; }
        .date-separator-text { font-size: 12px; color: #64748b; background-color: #f1f5f9; padding: 6px 12px; border-radius: 12px; font-weight: 500; }
        .message-container { display: flex; align-items: flex-end; gap: 8px; }
        .message-container.own-message { justify-content: flex-end; }
        .message-container.other-message { justify-content: flex-start; }
        .other-message-avatar { width: 32px; height: 32px; border-radius: 16px; background-color: #3b82f6; display: flex; justify-content: center; align-items: center; margin-right: 8px; flex-shrink: 0; }
        .other-avatar-text { color: white; font-weight: 600; font-size: 12px; }
        .message-bubble { max-width: 70%; padding: 12px 16px; border-radius: 20px; position: relative; }
        .own-bubble { background-color: #3b82f6; color: white; border-bottom-right-radius: 6px; }
        .other-bubble { background-color: #f1f5f9; color: #1e293b; border-bottom-left-radius: 6px; }
        .message-text { font-size: 16px; line-height: 22px; margin-bottom: 6px; word-wrap: break-word; }
        .message-footer { display: flex; justify-content: space-between; align-items: center; margin-top: 4px; }
        .message-time { font-size: 11px; font-weight: 500; }
        .own-time { color: #dbeafe; text-align: right; }
        .other-time { color: #94a3b8; }
        .input-container { background-color: white; border-top: 1px solid #e2e8f0; padding: 20px; position: fixed; bottom: 0; left: 350px; right: 0; z-index: 5; box-shadow: 0 -2px 10px rgba(0,0,0,0.1); }
        .input-wrapper { display: flex; align-items: flex-end; gap: 12px; }
        .message-input { flex: 1; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 24px; padding: 12px 20px; font-size: 16px; color: #1e293b; resize: none; font-family: inherit; outline: none; transition: border-color 0.2s; }
        .message-input:focus { border-color: #3b82f6; }
        .send-button { width: 44px; height: 44px; border-radius: 22px; border: none; display: flex; justify-content: center; align-items: center; cursor: pointer; font-size: 18px; transition: background-color 0.2s; }
        .send-button.active { background-color: #3b82f6; }
        .send-button.inactive { background-color: #e2e8f0; cursor: not-allowed; }
        .send-button.active:hover { background-color: #2563eb; }
        .no-patient-container { flex: 1; display: flex; flex-direction: column; justify-content: center; align-items: center; padding: 40px; text-align: center; }
        .no-patient-icon { font-size: 64px; margin-bottom: 16px; opacity: 0.5; }
        .no-patient-title { font-size: 20px; font-weight: 600; color: #64748b; margin-bottom: 8px; }
        .no-patient-subtitle { font-size: 16px; color: #94a3b8; line-height: 24px; }
        .loading-container { flex: 1; display: flex; justify-content: center; align-items: center; }
        .loading-text { font-size: 16px; color: #64748b; }
        .error-text { font-size: 16px; color: #ef4444; text-align: center; margin-top: 100px; }
      ` }} />
    </div>
  );
}


