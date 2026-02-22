import React, { useState } from 'react';
import { View, StyleSheet, useWindowDimensions, Text } from 'react-native';
import { useAuth } from '../../../context/AuthContext';
import { useContacts } from '../../shared_chat_messages/hooks/useContacts';
import { useChat } from '../../shared_chat_messages/hooks/useChat';
import MessagesLayout from '../../shared_chat_messages/ui/chat/MessagesLayout';
import ChatLayout from '../../shared_chat_messages/ui/chat/ChatLayout';
import { useWebNav } from '../../../navigation/web/WebNavContext';

export default function MessagesScreen() {
  const { user } = useAuth();
  const { width } = useWindowDimensions();
  const { setActiveScreen, setCallParams } = useWebNav();
  const isMobile = width < 768;
  const [selectedContact, setSelectedContact] = useState<any | null>(null);

  console.log('[MessagesScreen.web] RENDER - Width:', width, 'isMobile:', isMobile, 'selectedContact:', !!selectedContact);

  // PATCH: ensure contact has valid id
  const fixedContact = selectedContact
    ? {
      ...selectedContact,
      id: selectedContact.id || selectedContact.userId || selectedContact._id || selectedContact.uuid || null,
    }
    : null;



  const {
    loading,
    searchQuery,
    setSearchQuery,
    filteredContacts,
    filteredConversations,
    getInitials,
    formatLastMessageTime,
  } = useContacts({ includeDoctors: true, includeStaff: true });

  const {
    messages,
    newMessage,
    setNewMessage,
    loading: chatLoading,
    isTyping,
    messagesEndRef,
    sendMessage,
    handleTyping,
    formatTime,
    formatDate,
  } = useChat(fixedContact);

  const handleSelect = (contact: any) => {
    setSelectedContact(contact);
    // Don't change screen - stay in messages screen
  };

  const handleBack = () => {
    setSelectedContact(null);
  };

  const handleVideoCall = () => {
    if (fixedContact?.id) {
      setCallParams({
        targetId: fixedContact.id,
        targetName: `${fixedContact.first_name} ${fixedContact.last_name}`,
        type: 'video'
      });
      setActiveScreen('call');
    }
  };

  const handleAudioCall = () => {
    if (fixedContact?.id) {
      setCallParams({
        targetId: fixedContact.id,
        targetName: `${fixedContact.first_name} ${fixedContact.last_name}`,
        type: 'audio'
      });
      setActiveScreen('call');
    }
  };

  console.log('[MessagesScreen.web] Rendering. SelectedContact:', !!selectedContact);

  // Mobile: show either messages list OR chat (like before)
  if (isMobile) {
    if (!selectedContact) {
      return (
        <View style={styles.container}>
          <MessagesLayout
            userName={user ? `${user.first_name} ${user.last_name}` : ''}
            initials={getInitials(user?.first_name || '', user?.last_name || '')}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            contacts={filteredContacts}
            conversations={filteredConversations}
            onSelect={handleSelect}
            formatTimeAgo={formatLastMessageTime}
            loading={loading}
            currentUserId={user?.id}
          />
        </View>
      );
    }
    return (
      <View style={styles.container}>
        <ChatLayout
          contactName={`${fixedContact.first_name} ${fixedContact.last_name}`}
          contactEmail={fixedContact.email}
          initials={getInitials(fixedContact.first_name, fixedContact.last_name)}
          userId={user?.id}
          messages={messages}
          newMessage={newMessage}
          loading={chatLoading}
          isTyping={isTyping}
          messagesEndRef={messagesEndRef}
          onBack={handleBack}
          onVideoCall={handleVideoCall}
          onAudioCall={handleAudioCall}
          onChangeMessage={setNewMessage}
          onSend={sendMessage}
          formatTime={formatTime}
          formatDate={formatDate}
        />
      </View>
    );
  }

  // Desktop: show both panels side by side (like doctor's layout)
  return (
    <View style={styles.desktopWrap}>
      <View style={styles.leftPanel}>
        <MessagesLayout
          userName={user ? `${user.first_name} ${user.last_name}` : ''}
          initials={getInitials(user?.first_name || '', user?.last_name || '')}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          contacts={filteredContacts}
          conversations={filteredConversations}
          onSelect={handleSelect}
          formatTimeAgo={formatLastMessageTime}
          loading={loading}
          currentUserId={user?.id}
        />
      </View>
      <View style={styles.rightPanel}>
        {selectedContact ? (
          <View style={{ flex: 1, height: '100%' }}>
            <ChatLayout
              contactName={`${fixedContact.first_name} ${fixedContact.last_name}`}
              contactEmail={fixedContact.email}
              initials={getInitials(fixedContact.first_name, fixedContact.last_name)}
              userId={user?.id}
              messages={messages}
              newMessage={newMessage}
              loading={chatLoading}
              isTyping={isTyping}
              messagesEndRef={messagesEndRef}
              onBack={handleBack}
              onVideoCall={handleVideoCall}
              onAudioCall={handleAudioCall}
              onChangeMessage={setNewMessage}
              onSend={sendMessage}
              formatTime={formatTime}
              formatDate={formatDate}
            />
          </View>
        ) : (
          <View style={styles.emptyChat}>
            <Text style={styles.emptyText}>Select a doctor or staff member to start chatting.</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, height: '100%' },
  desktopWrap: {
    flex: 1,
    flexDirection: 'row',
    height: '100%',
    width: '100%',
    backgroundColor: '#fff',
    overflow: 'hidden'
  },
  leftPanel: {
    width: 360,
    height: '100%',
    borderRightWidth: 1,
    borderRightColor: '#e2e8f0',
    backgroundColor: '#fff',
  },
  rightPanel: {
    flex: 1,
    height: '100%',
    backgroundColor: '#fff',
  },
  emptyChat: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { color: '#64748b', fontSize: 18 },
});