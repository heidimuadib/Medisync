import React, { useState } from 'react';
import { View, StyleSheet, useWindowDimensions, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../../context/AuthContext';
import { useContacts } from '../../shared_chat_messages/hooks/useContacts';
import { useChat } from '../../shared_chat_messages/hooks/useChat';
import MessagesLayout from '../../shared_chat_messages/ui/chat/MessagesLayout';
import ChatLayout from '../../shared_chat_messages/ui/chat/ChatLayout';

export default function MessagesScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const { width } = useWindowDimensions();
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

  const handleCall = () => {
    console.log('[MessagesScreen.web] Call button clicked. FixedContact:', fixedContact);
    console.log('[MessagesScreen.web] onCall prop exists:', !!handleCall);
    if (fixedContact?.id) {
      console.log('[MessagesScreen.web] Attempting to navigate to Call with targetId:', fixedContact.id);
      try {
        // @ts-ignore
        navigation.navigate('Call', {
          targetId: fixedContact.id,
          targetName: `${fixedContact.first_name} ${fixedContact.last_name}`,
          type: 'video'
        });
      } catch (error) {
        console.error('[MessagesScreen.web] Navigation error:', error);
        alert('Call feature is not available on web yet. Please use the mobile app.');
      }
    } else {
      console.error('[MessagesScreen.web] Cannot start call: fixedContact.id is missing', fixedContact);
    }
  };

  console.log('[MessagesScreen.web] Rendering. SelectedContact:', !!selectedContact, 'HandleCall defined:', !!handleCall);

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
        <View style={{backgroundColor: 'yellow', padding: 4}}>
          <Text style={{fontSize: 10}}>DEBUG: MessagesScreen.web | handleCall: YES</Text>
        </View>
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
          onCall={handleCall}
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
          <View style={{flex: 1}}>
            <View style={{backgroundColor: 'yellow', padding: 4}}>
              <Text style={{fontSize: 10}}>DEBUG: Desktop Layout | handleCall: YES | fixedContact: {fixedContact?.id || 'NO'}</Text>
            </View>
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
              onCall={handleCall}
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
  container: { flex: 1 },
  desktopWrap: { flex: 1, flexDirection: 'row' },
  leftPanel: { width: 360, maxWidth: 400, flex: 1 },
  rightPanel: { flex: 2, borderLeftWidth: 1, borderLeftColor: '#e0e7ef' },
  emptyChat: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { color: '#64748b', fontSize: 18 },
});