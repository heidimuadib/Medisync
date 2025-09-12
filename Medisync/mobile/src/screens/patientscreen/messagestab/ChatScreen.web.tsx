import React, { useState, useEffect } from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import DesktopChatLayout from '../sharedUI/chatscreen/desktopUI/DesktopChatLayout';
import MobileChatLayout from '../sharedUI/chatscreen/mobileUI/MobileChatLayout';
import { useChatLogic } from '../sharedlogic/chats/useChatLogic';
import { usePatientWebNav } from '../../../navigation/web/PatientWebNavContext';

export default function ChatScreen() {
  const [isMobile, setIsMobile] = useState(false);
  const { selectedDoctor, setActiveScreen } = usePatientWebNav();
  const { height } = useWindowDimensions();
  
  // Detect screen size for responsive behavior
  useEffect(() => {
    const checkScreenSize = () => {
      setIsMobile(window.innerWidth < 768); // Mobile breakpoint at 768px
    };
    
    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);
    
    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);

  const goBackToMessages = () => {
    setActiveScreen('messages');
  };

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
  } = useChatLogic(selectedDoctor, goBackToMessages);

  // If no doctor is selected, show a message
  if (!selectedDoctor) {
    return (
      <View style={[styles.fullHeight, { height }]}>
        <View style={styles.centerWrap}>
          <View style={styles.textOnly}>No doctor selected. Please go back and select a doctor to chat with.</View>
        </View>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={[styles.fullHeight, { height }] }>
        <View style={styles.centerWrap}>
          <View style={styles.spinner} />
          <View style={styles.loadingText}>Loading messages...</View>
        </View>
      </View>
    );
  }

  if (isMobile) {
    return (
      <View style={[styles.fullHeight, { height }]}>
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
      </View>
    );
  }

  // Render desktop UI
  return (
    <View style={[styles.fullHeight, { height }]}>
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
    </View>
  );
}

const styles = StyleSheet.create({
  fullHeight: {
    width: '100%',
    maxHeight: '100%',
  },
  centerWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
  },
  spinner: {
    width: 40,
    height: 40,
    borderWidth: 4,
    borderColor: '#e2e8f0',
    borderTopColor: '#3b82f6',
    borderRadius: 20,
  },
  loadingText: {
    marginTop: 12,
    color: '#64748b',
  },
  textOnly: {
    paddingHorizontal: 16,
    color: '#111827',
    textAlign: 'center',
  },
});
