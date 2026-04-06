import React, { useEffect, useState, useMemo } from 'react';
import { View, StyleSheet, Text, ActivityIndicator } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { secureStorage } from '../../../utils/secureStorage';
import { useAuth } from '../../../context/AuthContext';
import { useChat } from '../../shared_chat_messages/hooks/useChat';
import { useImagePicker } from '../../shared_chat_messages/hooks/useImagePicker';
import { useFilePicker } from '../../shared_chat_messages/hooks/useFilePicker';
import ChatLayout from '../../shared_chat_messages/ui/chat/ChatLayout';

function ChatWindow({ 
  fixedContact, 
  selectedStaff,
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
  } = useChat(fixedContact, selectedStaff);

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
    if (fixedContact?.id && navigation) {
      navigation.navigate('DoctorCall' as never, {
        targetId: fixedContact.id,
        targetName: `${fixedContact.first_name || ''} ${fixedContact.last_name || ''}`.trim(),
        type: 'video',
        sentViaStaffId: layoutProps.sentViaStaffId || selectedStaff?.id
      } as never);
    }
  };

  const handleAudioCall = () => {
    if (fixedContact?.id && navigation) {
      navigation.navigate('DoctorCall' as never, {
        targetId: fixedContact.id,
        targetName: `${fixedContact.first_name || ''} ${fixedContact.last_name || ''}`.trim(),
        type: 'audio',
        sentViaStaffId: layoutProps.sentViaStaffId || selectedStaff?.id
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
    <View style={layoutProps.containerStyle}>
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
        contactEmail={fixedContact.email}
        contactId={fixedContact.id}
        contactRole={fixedContact.role}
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
        onBack={onBack}
        onVideoCall={handleVideoCall}
        onAudioCall={handleAudioCall}
        onChangeMessage={setNewMessage}
        onSend={sendMessage}
        onAttach={handleAttach}
        onCamera={handleCamera}
        onSendAudio={sendAudio}
        formatTime={formatTime}
        formatDate={formatDate}
        selectedStaffId={selectedStaff?.id}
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
  const { user } = useAuth();
  const [token, setToken] = useState<string | undefined>();
  const navigation = useNavigation();
  const route = useRoute();

  useEffect(() => {
    secureStorage.getItem('access_token').then(t => setToken(t || undefined));
  }, []);

  // Hide tab bar when chat screen is mounted
  useEffect(() => {
    if (!navigation) return;
    try {
      navigation.getParent()?.setOptions({ tabBarStyle: { display: 'none' } });
    } catch {}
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
      } catch {}
    };
  }, [navigation]);

  const selectedContact = route.params?.contact || null;
  const selectedStaff = route.params?.selectedStaff || null;

  const fixedContact = useMemo(() => {
    if (!selectedContact) return null;
    return {
      ...selectedContact,
      id: selectedContact.id || selectedContact.userId || selectedContact._id || selectedContact.uuid || null,
    };
  }, [selectedContact]);

  const handleBack = () => {
    if (navigation) navigation.goBack();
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
    <ChatWindow
      key={fixedContact.id}
      fixedContact={fixedContact}
      selectedStaff={selectedStaff}
      user={user}
      onBack={handleBack}
      navigation={navigation}
      token={token}
      sentViaStaffId={route.params?.sentViaStaffId}
      containerStyle={styles.container}
      uploadingOverlayStyle={styles.uploadingOverlay}
      uploadingTextStyle={styles.uploadingText}
    />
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
