import React, { useMemo } from 'react';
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
  
  // Get the selected contact (doctor or staff) from route params
  const selectedContact = route.params?.doctor || route.params?.contact || null;

  // PATCH: ensure id is not undefined, try common fallbacks
  // Use useMemo to prevent re-creating this object on every render
  const fixedContact = useMemo(() => {
    const result = selectedContact
      ? {
          ...selectedContact,
          id:
            selectedContact.id ||
            selectedContact.userId ||
            selectedContact._id ||
            selectedContact.uuid ||
            null,
        }
      : null;
    console.log('👤 ChatScreen - fixedContact:', result);
    return result;
  }, [selectedContact]);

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
  } = useChat(fixedContact);

  if (!fixedContact) {
    return (
      <View style={styles.fullScreen}>
        <View style={styles.centerWrap}>
          <Text style={styles.textOnly}>No contact selected. Please go back and select a doctor or staff member to chat with.</Text>
        </View>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.fullScreen}>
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
    <View style={styles.fullScreen}>
      <ChatLayout
        contactName={`${fixedContact.first_name} ${fixedContact.last_name}`}
        contactEmail={fixedContact.email}
        initials={getInitials(`${fixedContact.first_name} ${fixedContact.last_name}`)}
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
  fullScreen: {
    width: '100%',
    height: '100%',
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