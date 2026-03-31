import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { useChat } from '../../shared_chat_messages/hooks/useChat';
import ChatLayout from '../../shared_chat_messages/ui/chat/ChatLayout';
import { useAuth } from '../../../context/AuthContext';


function ChatWindow({ 
  fixedContact, 
  user, 
  onBack, 
  navigation 
}: { 
  fixedContact: any, 
  user: any, 
  onBack: () => void, 
  navigation: any 
}) {
  const {
    messages,
    newMessage,
    setNewMessage,
    loading,
    isTyping,
    sendMessage,
    formatTime,
    getInitials,
  } = useChat(fixedContact);

  const handleVideoCall = () => {
    if (fixedContact?.id) {
      try {
        navigation.navigate('Call' as never, {
          targetId: fixedContact.id,
          targetName: `${fixedContact.first_name} ${fixedContact.last_name}`,
          type: 'video'
        } as never);
      } catch (error) {
        alert('Call feature is not available on web yet. Please use the mobile app.');
      }
    }
  };

  const handleAudioCall = () => {
    if (fixedContact?.id) {
      try {
        navigation.navigate('Call' as never, {
          targetId: fixedContact.id,
          targetName: `${fixedContact.first_name} ${fixedContact.last_name}`,
          type: 'audio'
        } as never);
      } catch (error) {
        alert('Call feature is not available on web yet. Please use the mobile app.');
      }
    }
  };

  return (
    <ChatLayout
      contactName={fixedContact.name || `${fixedContact.first_name || ''} ${fixedContact.last_name || ''}`.trim() || 'Unknown'}
      contactAvatar={fixedContact.avatar}
      initials={getInitials(`${fixedContact.first_name} ${fixedContact.last_name}`)}
      userId={user?.id}
      messages={messages}
      newMessage={newMessage}
      loading={loading}
      isTyping={isTyping}
      onBack={onBack}
      onVideoCall={handleVideoCall}
      onAudioCall={handleAudioCall}
      onChangeMessage={setNewMessage}
      onSend={sendMessage}
      formatTime={formatTime}
    />
  );
}

export default function ChatScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const { user } = useAuth();
  const selectedContact = route.params?.doctor || route.params?.contact || null;

  const fixedContact = useMemo(() => {
    const sc: any = selectedContact || null;
    if (!sc) return null;
    const idCandidate = sc.id || sc.userId || sc.user?.id || sc.doctor_id || sc._id || sc.uuid || null;
    return { ...sc, id: idCandidate ? String(idCandidate) : null };
  }, [selectedContact]);

  const goBack = () => navigation.goBack();

  if (!fixedContact) {
    return <View style={styles.container} />;
  }

  return (
    <View style={styles.container}>
      <ChatWindow
        key={fixedContact.id}
        fixedContact={fixedContact}
        user={user}
        onBack={goBack}
        navigation={navigation}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});