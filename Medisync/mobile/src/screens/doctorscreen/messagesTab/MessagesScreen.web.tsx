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
  const [selectedPatient, setSelectedPatient] = useState<any | null>(null);
  const {
    loading,
    searchQuery,
    setSearchQuery,
    filteredContacts,
    filteredConversations,
    getInitials,
    formatLastMessageTime,
  } = useContacts({ includePatients: true });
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
  } = useChat(selectedPatient);

  const handleSelect = (patient: any) => {
    setSelectedPatient(patient);
    if (isMobile) onChatModeChange?.(true);
  };
  const handleBack = () => {
    setSelectedPatient(null);
    if (isMobile) onChatModeChange?.(false);
  };

  if (isMobile) {
    if (!selectedPatient) {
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
          />
        </View>
      );
    }
    return (
      <View style={styles.container}>
        <ChatLayout
          contactName={`${selectedPatient.first_name} ${selectedPatient.last_name}`}
          contactEmail={selectedPatient.email}
          initials={getInitials(selectedPatient.first_name, selectedPatient.last_name)}
          userId={user?.id}
          messages={messages}
          newMessage={newMessage}
          loading={chatLoading}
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
        />
      </View>
      <View style={styles.rightPanel}>
        {selectedPatient ? (
          <ChatLayout
            contactName={`${selectedPatient.first_name} ${selectedPatient.last_name}`}
            contactEmail={selectedPatient.email}
            initials={getInitials(selectedPatient.first_name, selectedPatient.last_name)}
            userId={user?.id}
            messages={messages}
            newMessage={newMessage}
            loading={chatLoading}
            isTyping={isTyping}
            messagesEndRef={messagesEndRef}
            onBack={handleBack}
            onChangeMessage={setNewMessage}
            onSend={sendMessage}
            formatTime={formatTime}
            formatDate={formatDate}
          />
        ) : (
          <View style={styles.emptyChat}><Text style={styles.emptyText}>Select a patient to start chatting.</Text></View>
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


