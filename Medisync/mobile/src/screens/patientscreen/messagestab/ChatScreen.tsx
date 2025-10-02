import React from 'react';
import { View, Text, StyleSheet, useWindowDimensions } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useChat } from '../../shared_chat_messages/hooks/useChat';
import ChatLayout from '../../shared_chat_messages/ui/chat/ChatLayout';
import { useAuth } from '../../../context/AuthContext';

export default function ChatScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { height } = useWindowDimensions();
  const { user } = useAuth(); // Get current user (patient)
  
  // Get the selected doctor from route params
  const selectedDoctor = route.params?.doctor || null;

  const goBackToMessages = () => {
    navigation.goBack();
  };

  const {
    messages,
    newMessage,
    setNewMessage,
    loading,
    isTyping,
    messagesEndRef,
    sendMessage,
    handleTyping,
    formatTime,
    formatDate,
    getInitials,
  } = useChat(selectedDoctor);

  if (!selectedDoctor) {
    return (
      <View style={[styles.fullHeight, { height }] }>
        <View style={styles.centerWrap}>
          <Text style={styles.textOnly}>No doctor selected. Please go back and select a doctor to chat with.</Text>
        </View>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={[styles.fullHeight, { height }] }>
        <View style={styles.centerWrap}>
          <View style={styles.spinner} />
          <Text style={styles.loadingText}>Loading messages...</Text>
        </View>
      </View>
    );
  }

  const handleAttach = () => {
    // TODO: Implement attachment functionality
    console.log('Attachment pressed');
  };

  const handleEmoji = () => {
    // TODO: Implement emoji picker
    console.log('Emoji pressed');
  };

  const handleVoice = () => {
    // TODO: Implement voice recording
    console.log('Voice pressed');
  };

  const handleCamera = () => {
    // TODO: Implement camera functionality
    console.log('Camera pressed');
  };

  return (
    <View style={[styles.fullHeight, { height }] }>
      <ChatLayout
        contactName={`${selectedDoctor.first_name} ${selectedDoctor.last_name}`}
        contactEmail={selectedDoctor.email}
        initials={getInitials(selectedDoctor.first_name, selectedDoctor.last_name)}
        userId={user?.id}
        messages={messages}
        newMessage={newMessage}
        loading={loading}
        isTyping={isTyping}
        messagesEndRef={messagesEndRef}
        onBack={goBackToMessages}
        onChangeMessage={setNewMessage}
        onSend={sendMessage}
        onAttach={handleAttach}
        onEmoji={handleEmoji}
        onVoice={handleVoice}
        onCamera={handleCamera}
        formatTime={formatTime}
        formatDate={formatDate}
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