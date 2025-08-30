import React, { useState, useEffect } from 'react';
import DesktopChatLayout from '../sharedUI/chatscreen/desktopUI/DesktopChatLayout';
import MobileChatLayout from '../sharedUI/chatscreen/mobileUI/MobileChatLayout';
import { useChatLogic } from '../sharedlogic/chats/useChatLogic';
import { usePatientWebNav } from '../../../navigation/PatientWebNavContext';

export default function ChatScreen() {
  const [isMobile, setIsMobile] = useState(false);
  const { selectedDoctor } = usePatientWebNav();
  
  // Detect screen size for responsive behavior
  useEffect(() => {
    const checkScreenSize = () => {
      setIsMobile(window.innerWidth < 768); // Mobile breakpoint at 768px
    };
    
    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);
    
    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);

  const {
    user,
    messages,
    newMessage,
    loading,
    isTyping,
    setNewMessage,
    sendMessage,
    handleTyping,
    goBack,
    formatTime,
    formatDate,
    getInitials,
  } = useChatLogic(selectedDoctor);

  // If no doctor is selected, show a message
  if (!selectedDoctor) {
    return (
      <div className="desktop-chat-container">
        <div className="desktop-chat-loading">
          <div className="desktop-chat-loading-text">
            No doctor selected. Please go back and select a doctor to chat with.
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="desktop-chat-container">
        <div className="desktop-chat-loading">
          <div className="desktop-chat-loading-spinner"></div>
          <div className="desktop-chat-loading-text">
            Loading messages...
          </div>
        </div>
      </div>
    );
  }

  if (isMobile) {
    return (
      <MobileChatLayout
        userId={user?.id}
        doctor={selectedDoctor as any}
        messages={messages.map(m => ({ 
          id: m.id, 
          text: m.content, 
          senderId: m.sender_id, 
          senderName: '', 
          timestamp: new Date(m.timestamp), 
          isRead: m.is_read 
        })) as any}
        newMessage={newMessage}
        isTyping={isTyping}
        onBack={goBack}
        onChangeMessage={setNewMessage}
        onSend={sendMessage}
        onTyping={handleTyping}
        formatTimestamp={(d: Date) => d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
      />
    );
  }

  // Render desktop UI for all screen sizes until mobile is ready
  return (
    <DesktopChatLayout
      userId={user?.id}
      doctor={selectedDoctor}
      messages={messages}
      newMessage={newMessage}
      isTyping={isTyping}
      onBack={goBack}
      onChangeMessage={setNewMessage}
      onSend={sendMessage}
      onTyping={handleTyping}
      formatTime={formatTime}
      formatDate={formatDate}
      getInitials={getInitials}
    />
  );
}
