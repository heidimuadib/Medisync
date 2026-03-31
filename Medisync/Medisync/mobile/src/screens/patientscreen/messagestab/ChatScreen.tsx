import React, { useMemo, useState, useEffect } from 'react';
import { View, Text, StyleSheet, useWindowDimensions, ActivityIndicator } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { secureStorage } from '../../../utils/secureStorage';
import { useChat } from '../../shared_chat_messages/hooks/useChat';
import ChatLayout from '../../shared_chat_messages/ui/chat/ChatLayout';
import { useAuth } from '../../../context/AuthContext';
import { useImagePicker } from '../../shared_chat_messages/hooks/useImagePicker';
import { useFilePicker } from '../../shared_chat_messages/hooks/useFilePicker';

export default function ChatScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { height } = useWindowDimensions();
  const { user } = useAuth(); // Get current user (patient)
  const [token, setToken] = useState<string | undefined>();

  useEffect(() => {
    secureStorage.getItem('access_token').then(t => setToken(t || undefined));
  }, []);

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
    sendImage,
    sendFile,
    sendAudio,
    loadMoreMessages,
    handleTyping,
    formatTime,
    formatDate,
    getInitials,
    hasLoadedOnce,
    // Edit/Delete
    isEditing,
    startEdit,
    cancelEdit,
    saveEdit,
    deleteMe,
    deleteEveryone,
    sendVideo,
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

  const handleAttach = () => {
    pickDocument();
  };

  const handleEmoji = () => { };

  const handleVoice = () => { };

  const handleCamera = () => {
    showImageOptions();
  };

  const handleVideoCall = () => {
    console.log('[ChatScreen] Video call button pressed. FixedContact:', fixedContact);
    if (fixedContact?.id) {
      console.log('[ChatScreen] Navigating to Call with targetId:', fixedContact.id);
      navigation.navigate('Call' as never, {
        targetId: fixedContact.id,
        targetName: `${fixedContact.first_name} ${fixedContact.last_name}`,
        type: 'video',
        sentViaStaffId: fixedContact.role === 'STAFF' ? fixedContact.id : undefined
      } as never);
    } else {
      console.error('[ChatScreen] Cannot start call: fixedContact.id is missing', fixedContact);
    }
  };

  const handleAudioCall = () => {
    console.log('[ChatScreen] Audio call button pressed. FixedContact:', fixedContact);
    if (fixedContact?.id) {
      console.log('[ChatScreen] Navigating to Call with targetId:', fixedContact.id);
      navigation.navigate('Call' as never, {
        targetId: fixedContact.id,
        targetName: `${fixedContact.first_name} ${fixedContact.last_name}`,
        type: 'audio',
        sentViaStaffId: fixedContact.role === 'STAFF' ? fixedContact.id : undefined
      } as never);
    } else {
      console.error('[ChatScreen] Cannot start call: fixedContact.id is missing', fixedContact);
    }
  };

  return (
    <View style={{ flex: 1 }} key={fixedContact?.id}>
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
        onVideoCall={handleVideoCall}
        onAudioCall={handleAudioCall}
        onChangeMessage={setNewMessage}
        onSend={sendMessage}
        onAttach={handleAttach}
        onEmoji={handleEmoji}
        onVoice={handleVoice}
        onCamera={handleCamera}
        onSendAudio={sendAudio}
        formatTime={formatTime}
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