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
    const sc: any = selectedContact || null;
    if (!sc) return null;
    const idCandidate = sc.id || sc.userId || sc.user?.id || sc.doctor_id || sc._id || sc.uuid || null;
    const result = { ...sc, id: idCandidate ? String(idCandidate) : null };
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
    loadingMore,
    hasMoreMessages,
    isTyping,
    messagesEndRef,
    sendMessage,
    loadMoreMessages,
    handleTyping,
    formatTime,
    formatDate,
    getInitials,
    hasLoadedOnce,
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

  // Do not block UI on loading; ChatLayout will show initial loader only if needed

  const handleAttach = () => {};

  const handleEmoji = () => {};

  const handleVoice = () => {};

  const handleCamera = () => {};

  return (
    <View style={{ flex: 1 }}>
      <ChatLayout
        contactName={`${fixedContact.first_name} ${fixedContact.last_name}`}
        contactAvatar={fixedContact.avatar}
        initials={getInitials(`${fixedContact.first_name} ${fixedContact.last_name}`)}
        userId={user?.id}
        messages={messages}
        newMessage={newMessage}
        loading={loading}
        loadingMore={loadingMore}
        hasMoreMessages={hasMoreMessages}
        onLoadMore={loadMoreMessages}
        isTyping={isTyping}
        onBack={goBackToMessages}
        onChangeMessage={setNewMessage}
        onSend={sendMessage}
        onAttach={handleAttach}
        onEmoji={handleEmoji}
        onVoice={handleVoice}
        onCamera={handleCamera}
        formatTime={formatTime}
        hasLoadedOnce={hasLoadedOnce}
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