import React, { useEffect } from 'react';
import { View, StyleSheet, Text } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useAuth } from '../../../context/AuthContext';
import { useChat } from '../../shared_chat_messages/hooks/useChat';
import ChatLayout from '../../shared_chat_messages/ui/chat/ChatLayout';

export default function ChatScreen() {
  const { user } = useAuth();
  // Try to use navigation, but handle case where it might not be available
  let navigation;
  try {
    navigation = useNavigation();
  } catch (error) {
    // Navigation not available, use fallback
    navigation = null;
  }
  const route = useRoute();

  // Hide tab bar when chat screen is mounted
  useEffect(() => {
    if (!navigation) return;
    
    try {
      navigation.getParent()?.setOptions({
        tabBarStyle: { display: 'none' }
      });
    } catch (error) {
      console.warn('Tab bar hide error:', error);
    }

    // Restore tab bar when unmounting
    return () => {
      try {
        navigation.getParent()?.setOptions({
          tabBarStyle: {
            backgroundColor: '#ffffff',
            borderTopWidth: 1,
            borderTopColor: '#e0e7ef',
            paddingBottom: 16,
            paddingTop: 12,
            height: 85,
          }
        });
      } catch (error) {
        console.warn('Tab bar restore error:', error);
      }
    };
  }, [navigation]);

  // Get contact and staff from navigation params
  const selectedContact = route.params?.contact || null;
  const selectedStaff = route.params?.selectedStaff || null;

  // PATCH: ensure contact has valid id
  const fixedContact = selectedContact
    ? {
        ...selectedContact,
        id: selectedContact.id || selectedContact.userId || selectedContact._id || selectedContact.uuid || null,
      }
    : null;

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
    formatTime,
    formatDate,
  } = useChat(fixedContact, selectedStaff);

  const handleBack = () => {
    if (navigation) {
      navigation.goBack();
    } else {
      // Fallback for web navigator - could implement custom back behavior
      
    }
  };

  if (!fixedContact) {
    return (
      <View style={styles.container}>
        <View style={styles.center}>
          <Text style={styles.text}>No contact selected</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ChatLayout
        contactName={`${fixedContact.first_name} ${fixedContact.last_name}`}
        contactEmail={fixedContact.email}
        initials={`${fixedContact.first_name?.[0] || ''}${fixedContact.last_name?.[0] || ''}`.toUpperCase()}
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
        selectedStaffId={selectedStaff?.id}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  text: { color: '#64748b', fontSize: 16 },
});
