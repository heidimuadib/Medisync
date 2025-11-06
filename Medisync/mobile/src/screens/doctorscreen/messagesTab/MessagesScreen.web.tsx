import React, { useState } from 'react';
import { View, StyleSheet, useWindowDimensions, Text } from 'react-native';
import { useAuth } from '../../../context/AuthContext';
import { useContacts } from '../../shared_chat_messages/hooks/useContacts';
import { useChat } from '../../shared_chat_messages/hooks/useChat';
import MessagesLayout from '../../shared_chat_messages/ui/chat/MessagesLayout';
import ChatLayout from '../../shared_chat_messages/ui/chat/ChatLayout';

type Props = { onChatModeChange?: (active: boolean) => void };

export default function MessagesScreen({ onChatModeChange }: Props) {
  const { user } = useAuth();
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const [selectedContact, setSelectedContact] = useState<any | null>(null);
  
  // PATCH: ensure contact has valid id
  const fixedContact = selectedContact
    ? {
        ...selectedContact,
        id: selectedContact.id || selectedContact.userId || selectedContact._id || selectedContact.uuid || null,
      }
    : null;

  if (fixedContact) console.log('👤 Doctor Web - fixedContact:', fixedContact);

  const {
    loading,
    searchQuery,
    setSearchQuery,
    filteredContacts,
    filteredConversations,
    getInitials,
    formatLastMessageTime,
  } = useContacts({ includePatients: true, includeDoctors: true, includeStaff: true });
  const {
    messages,
    newMessage,
    setNewMessage,
    loading: chatLoading,
    loadingMore,
    hasMoreMessages,
    loadMoreMessages,
    isTyping,
    messagesEndRef,
    sendMessage,
    handleTyping,
    formatTime,
    formatDate,
  } = useChat(fixedContact);

  const handleSelect = (contact: any) => {
    setSelectedContact(contact);
    if (isMobile) onChatModeChange?.(true);
  };
  const handleBack = () => {
    setSelectedContact(null);
    if (isMobile) onChatModeChange?.(false);
  };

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
      <View style={{ flex: 1 }}>
        <ChatLayout
          contactName={`${fixedContact.first_name} ${fixedContact.last_name}`}
          contactEmail={fixedContact.email}
          initials={getInitials(fixedContact.first_name, fixedContact.last_name)}
          userId={user?.id}
          messages={messages}
          newMessage={newMessage}
          loading={chatLoading}
          loadingMore={loadingMore}
          hasMoreMessages={hasMoreMessages}
          onLoadMore={loadMoreMessages}
          isTyping={isTyping}
          messagesEndRef={messagesEndRef}
          onBack={handleBack}
          onChangeMessage={setNewMessage}
          onSend={sendMessage}
          formatTime={formatTime}
          formatDate={formatDate}
        />
      </View>
    );
  }

  // Desktop: show both panels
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
          <ChatLayout
            contactName={`${selectedContact.first_name} ${selectedContact.last_name}`}
            contactEmail={selectedContact.email}
            initials={getInitials(selectedContact.first_name, selectedContact.last_name)}
            userId={user?.id}
            messages={messages}
            newMessage={newMessage}
            loading={chatLoading}
            loadingMore={loadingMore}
            hasMoreMessages={hasMoreMessages}
            onLoadMore={loadMoreMessages}
            isTyping={isTyping}
            messagesEndRef={messagesEndRef}
            onBack={handleBack}
            onChangeMessage={setNewMessage}
            onSend={sendMessage}
            formatTime={formatTime}
            formatDate={formatDate}
          />
        ) : (
          <View style={styles.emptyChat}><Text style={styles.emptyText}>Select a contact to start chatting.</Text></View>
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


