import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Text, ActivityIndicator } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { secureStorage } from '../../../utils/secureStorage';
import { useAuth } from '../../../context/AuthContext';
import { useChat } from '../../shared_chat_messages/hooks/useChat';
import { useImagePicker } from '../../shared_chat_messages/hooks/useImagePicker';
import { useFilePicker } from '../../shared_chat_messages/hooks/useFilePicker';
import ChatLayout from '../../shared_chat_messages/ui/chat/ChatLayout';

export default function StaffChatScreen() {
  const { user } = useAuth();
  const [token, setToken] = useState<string | undefined>();

  useEffect(() => {
    secureStorage.getItem('access_token').then(t => setToken(t || undefined));
  }, []);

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
            borderTopColor: '#e5e7eb',
            paddingTop: 8,
            paddingBottom: 8,
            height: 70,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: -2 },
            shadowOpacity: 0.1,
            shadowRadius: 3,
            elevation: 8,
          }
        });
      } catch (error) {
        console.warn('Tab bar restore error:', error);
      }
    };
  }, [navigation]);

  // Get contact from navigation params
  const selectedContact = route.params?.contact || null;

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
    sendImage,
    sendVideo,
    sendFile,
    sendAudio,
    formatTime,
    formatDate,
    hasLoadedOnce,
    // Edit/Delete
    isEditing,
    startEdit,
    cancelEdit,
    saveEdit,
    deleteMe,
    deleteEveryone,
  } = useChat(fixedContact);

  const { uploading, showImageOptions } = useImagePicker(
    token,
    (imageUrl) => {
      sendImage(imageUrl);
    },
    (fileUrl, fileName) => {
      sendFile(fileUrl, fileName);
    },
    (videoUrl) => {
      sendVideo(videoUrl);
    }
  );

  const { pickDocument, uploadingFile } = useFilePicker(
    token,
    (fileUrl, fileName) => {
      sendFile(fileUrl, fileName);
    }
  );

  const handleBack = () => {
    if (navigation) {
      navigation.goBack();
    } else {
      // Fallback for web navigator - could implement custom back behavior

    }
  };

  const handleAttach = () => {
    pickDocument();
  };

  const handleCamera = () => {
    showImageOptions();
  };

  const handleVideoCall = () => {
    console.log('[StaffChatScreen] Video call button pressed. FixedContact:', fixedContact);
    if (fixedContact?.id && navigation) {
      console.log('[StaffChatScreen] Navigating to StaffCall with targetId:', fixedContact.id);
      navigation.navigate('StaffCall' as never, {
        targetId: fixedContact.id,
        targetName: `${fixedContact.first_name || ''} ${fixedContact.last_name || ''}`,
        type: 'video',
        sentViaStaffId: user?.id
      } as never);
    } else {
      console.error('[StaffChatScreen] Cannot start call: fixedContact.id or navigation missing', { id: fixedContact?.id, nav: !!navigation });
    }
  };

  const handleAudioCall = () => {
    console.log('[StaffChatScreen] Audio call button pressed. FixedContact:', fixedContact);
    if (fixedContact?.id && navigation) {
      console.log('[StaffChatScreen] Navigating to StaffCall with targetId:', fixedContact.id);
      navigation.navigate('StaffCall' as never, {
        targetId: fixedContact.id,
        targetName: `${fixedContact.first_name || ''} ${fixedContact.last_name || ''}`,
        type: 'audio',
        sentViaStaffId: user?.id
      } as never);
    } else {
      console.error('[StaffChatScreen] Cannot start call: fixedContact.id or navigation missing', { id: fixedContact?.id, nav: !!navigation });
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
    <View style={styles.container} key={fixedContact?.id}>
      {(uploading || uploadingFile) && (
        <View style={styles.uploadingOverlay}>
          <ActivityIndicator size="large" color="#0084ff" />
          <Text style={styles.uploadingText}>
            {uploadingFile ? 'Uploading document...' : 'Uploading...'}
          </Text>
        </View>
      )}
      <ChatLayout
        contactName={fixedContact.name || `${fixedContact.first_name || ''} ${fixedContact.last_name || ''}`.trim() || 'Unknown'}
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
        onVideoCall={handleVideoCall}
        onAudioCall={handleAudioCall}
        onChangeMessage={setNewMessage}
        onSend={sendMessage}
        onAttach={handleAttach}
        onCamera={handleCamera}
        onSendAudio={sendAudio}
        formatTime={formatTime}
        formatDate={formatDate}
        hasLoadedOnce={hasLoadedOnce}
        // Edit/Delete props
        onEdit={startEdit}
        onDeleteForMe={deleteMe}
        onDeleteForEveryone={deleteEveryone}
        isEditing={isEditing}
        onCancelEdit={cancelEdit}
        onSaveEdit={saveEdit}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  text: { color: '#64748b', fontSize: 16 },
  uploadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  uploadingText: {
    marginTop: 12,
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});
