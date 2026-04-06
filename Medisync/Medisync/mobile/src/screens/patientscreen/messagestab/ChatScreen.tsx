import React, { useMemo, useState, useEffect } from 'react';
import { View, Text, StyleSheet, useWindowDimensions, ActivityIndicator } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { secureStorage } from '../../../utils/secureStorage';
import { useChat } from '../../shared_chat_messages/hooks/useChat';
import ChatLayout from '../../shared_chat_messages/ui/chat/ChatLayout';
import { useAuth } from '../../../context/AuthContext';
import { useImagePicker } from '../../shared_chat_messages/hooks/useImagePicker';
import { useFilePicker } from '../../shared_chat_messages/hooks/useFilePicker';

function ChatWindow({ 
  fixedContact, 
  user,
  onBack,
  navigation,
  token,
  ...layoutProps 
}: any) {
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

  const handleVideoCall = () => {
    if (fixedContact?.id) {
      navigation.navigate('Call' as never, {
        targetId: fixedContact.id,
        targetName: `${fixedContact.first_name} ${fixedContact.last_name}`,
        type: 'video',
        sentViaStaffId: fixedContact.role === 'STAFF' ? fixedContact.id : undefined
      } as never);
    }
  };

  const handleAudioCall = () => {
    if (fixedContact?.id) {
      navigation.navigate('Call' as never, {
        targetId: fixedContact.id,
        targetName: `${fixedContact.first_name} ${fixedContact.last_name}`,
        type: 'audio',
        sentViaStaffId: fixedContact.role === 'STAFF' ? fixedContact.id : undefined
      } as never);
    }
  };

  const handleAttach = () => pickDocument();
  const handleCamera = () => showImageOptions();

  React.useLayoutEffect(() => {
    if (navigation) {
      navigation.setOptions({
        headerShown: false,
      });
    }
  }, [navigation]);

  return (
    <View style={{ flex: 1 }}>
      {(uploading || uploadingFile) && (
        <View style={layoutProps.uploadingOverlayStyle}>
          <ActivityIndicator size="large" color="#0084ff" />
          <Text style={layoutProps.uploadingTextStyle}>
            {uploadingFile ? 'Uploading document...' : 'Uploading...'}
          </Text>
        </View>
      )}
      <ChatLayout
        contactName={fixedContact.name || `${fixedContact.first_name || ''} ${fixedContact.last_name || ''}`.trim() || 'Unknown'}
        contactAvatar={fixedContact.avatar}
        contactId={fixedContact.id}
        contactRole={fixedContact.role}
        initials={getInitials(`${fixedContact.first_name} ${fixedContact.last_name}`)}
        userId={user?.id}
        messages={messages}
        newMessage={newMessage}
        loading={loading}
        loadingMore={loadingMore}
        hasMoreMessages={hasMoreMessages}
        onLoadMore={loadMoreMessages}
        isTyping={isTyping}
        onBack={onBack}
        onVideoCall={handleVideoCall}
        onAudioCall={handleAudioCall}
        onChangeMessage={setNewMessage}
        onSend={sendMessage}
        onAttach={handleAttach}
        onCamera={handleCamera}
        onSendAudio={sendAudio}
        formatTime={formatTime}
        hasLoadedOnce={hasLoadedOnce}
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

export default function ChatScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { user } = useAuth();
  const [token, setToken] = useState<string | undefined>();

  useEffect(() => {
    secureStorage.getItem('access_token').then(t => setToken(t || undefined));
  }, []);

  const selectedContact = route.params?.doctor || route.params?.contact || null;

  const fixedContact = useMemo(() => {
    const sc: any = selectedContact || null;
    if (!sc) return null;
    const idCandidate = sc.id || sc.userId || sc.user?.id || sc.doctor_id || sc._id || sc.uuid || null;
    return { ...sc, id: idCandidate ? String(idCandidate) : null };
  }, [selectedContact]);

  const goBackToMessages = () => {
    navigation.goBack();
  };

  if (!fixedContact) {
    return (
      <View style={styles.fullScreen}>
        <View style={styles.centerWrap}>
          <Text style={styles.textOnly}>No contact selected. Please go back and select a doctor or staff member to chat with.</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <ChatWindow
        key={fixedContact.id}
        fixedContact={fixedContact}
        user={user}
        onBack={goBackToMessages}
        navigation={navigation}
        token={token}
        uploadingOverlayStyle={styles.uploadingOverlay}
        uploadingTextStyle={styles.uploadingText}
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