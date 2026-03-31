import React, { useState, useEffect } from 'react';
import { View, StyleSheet, useWindowDimensions, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import { useAuth } from '../../../context/AuthContext';
import { useContacts } from '../../shared_chat_messages/hooks/useContacts';
import { useChat } from '../../shared_chat_messages/hooks/useChat';
import { invalidateContactsCache } from '../../shared_chat_messages/services/contacts.service';
import MessagesLayout from '../../shared_chat_messages/ui/chat/MessagesLayout';
import ChatLayout from '../../shared_chat_messages/ui/chat/ChatLayout';
import { useWebNav } from '../../../navigation/web/WebNavContext';

interface StaffMessagesScreenProps {
  onNavigateToCall?: (contactId: string, contactName: string) => void;
}

export default function StaffMessagesScreen({ onNavigateToCall }: StaffMessagesScreenProps = {}) {
  const { user } = useAuth();
  // Try to use navigation, but handle case where it might not be available (web navigator)
  let navigation;
  let isFocused = true;
  try {
    navigation = useNavigation();
    isFocused = useIsFocused();
  } catch (error) {
    // Navigation not available (e.g., web navigator), use fallback
    navigation = null;
  }
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const { selectedContact, setSelectedContact } = useWebNav();

  // PATCH: ensure contact has valid id
  const fixedContact = selectedContact
    ? {
      ...selectedContact,
      id: selectedContact.id || selectedContact.userId || selectedContact._id || selectedContact.uuid || null,
    }
    : null;

  const {
    loading,
    searchQuery,
    setSearchQuery,
    filteredContacts,
    filteredConversations,
    getInitials,
    formatLastMessageTime,
  } = useContacts({
    includePatients: true,
    includeStaff: false,
    includeDoctors: false, // Explicitly exclude doctors from staff view
    activeChatId: fixedContact?.id ? String(fixedContact.id) : undefined,
    conversationsOnly: false, // Show all registered patients, not just those with conversations
  });
  // UI guard: ensure staff only see patients in both contacts and conversations
  const patientsOnlyContacts = React.useMemo(() => (
    (filteredContacts || []).filter((c: any) => String(c?.role || '').toUpperCase() === 'PATIENT')
  ), [filteredContacts]);
  const patientsOnlyConversations = React.useMemo(() => (
    (filteredConversations || []).filter((c: any) => String(c?.role || '').toUpperCase() === 'PATIENT')
  ), [filteredConversations]);

  const {
    messages,
    newMessage,
    setNewMessage,
    loading: chatLoading,
    isTyping,
    messagesEndRef,
    sendMessage,
    sendImage,
    sendFile,
    handleTyping,
    formatTime,
    formatDate,
  } = useChat(fixedContact);


  // Removed: invalidateContactsCache() on mount was causing full network refetch every time
  // Cache is maintained by useContacts hook and socket updates instead


  const handleSelect = (contact: any) => {
    if (!isFocused) return;
    const contactId = contact?.id || contact?.userId;

    if (isMobile && navigation) {
      try {
        navigation.navigate('StaffChat' as never, { contact } as never);
      } catch (error) {
        console.warn('Navigation error:', error);
      }
    } else {
      setSelectedContact(contact);
    }

    // Dispatch chat:opened so useContacts clears unread count immediately
    if (contactId) {
      try {
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('chat:opened', { detail: { contactId } }));
        }
        // @ts-ignore
        require('react-native').DeviceEventEmitter?.emit?.('chat:opened', { contactId });
      } catch {}
    }
  };

  const handleBack = () => {
    const contactId = selectedContact?.id;
    if (contactId) {
      try {
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('chat:closed', { detail: { contactId } }));
        }
        // @ts-ignore
        require('react-native').DeviceEventEmitter?.emit?.('chat:closed', { contactId });
      } catch {}
    }
    
    // De-select contact so mobile returns to list view
    setSelectedContact(null);
  };

  const handleCamera = () => {
    // For web, use camera capture (not file picker)
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.capture = 'environment'; // This triggers camera on mobile web
    input.onchange = async (e: any) => {
      const file = e.target?.files?.[0];
      if (file) {
        // TODO: Upload to server and get URL
        console.log('[StaffMessagesScreen] Camera photo captured:', file.name);
        alert('Camera photo captured: ' + file.name + '. Upload functionality needs backend endpoint.');
        // When backend is ready: const url = await uploadImage(file); sendImage(url);
      }
    };
    input.click();
  };

  const handleAttach = () => {
    // For web, use file input to select any file
    const input = document.createElement('input');
    input.type = 'file';
    input.onchange = async (e: any) => {
      const file = e.target?.files?.[0];
      if (file) {
        // TODO: Upload to server and get URL
        console.log('[StaffMessagesScreen] File selected:', file.name);
        alert('File upload functionality needs backend endpoint. File selected: ' + file.name);
        // When backend is ready: const url = await uploadFile(file); sendFile(url, file.name);
      }
    };
    input.click();
  };

  const handleVideoCall = () => {
    if (fixedContact?.id) {
      const targetName = `${fixedContact.first_name} ${fixedContact.last_name}`;
      if (onNavigateToCall) {
        onNavigateToCall(fixedContact.id, targetName);
        return;
      }
      try {
        if (navigation) {
          navigation.navigate('StaffCall' as never, {
            targetId: fixedContact.id,
            targetName,
            type: 'video'
          } as never);
        } else {
          alert('Call feature requires navigation. Please use the mobile app.');
        }
      } catch (error) {
        console.error('[StaffMessagesScreen] Navigation error:', error);
        alert('Call feature is not available on web yet. Please use the mobile app.');
      }
    }
  };

  const handleAudioCall = () => {
    if (fixedContact?.id) {
      const targetName = `${fixedContact.first_name} ${fixedContact.last_name}`;
      if (onNavigateToCall) {
        onNavigateToCall(fixedContact.id, targetName);
        return;
      }
      try {
        if (navigation) {
          navigation.navigate('StaffCall' as never, {
            targetId: fixedContact.id,
            targetName,
            type: 'audio'
          } as never);
        } else {
          alert('Call feature requires navigation. Please use the mobile app.');
        }
      } catch (error) {
        console.error('[StaffMessagesScreen] Navigation error:', error);
        alert('Call feature is not available on web yet. Please use the mobile app.');
      }
    }
  };

  // Mobile: always show messages list (unless web mobile and a chat is selected)
  if (isMobile) {
    if (!navigation && selectedContact) {
      return (
        <View style={{ flex: 1, height: '100%', backgroundColor: '#fff' }}>
          <View style={styles.chatHeader}>
            <TouchableOpacity style={styles.backButton} onPress={handleBack}>
              <Ionicons name="arrow-back" size={24} color="#374151" />
            </TouchableOpacity>
            <Text style={styles.chatTitle}>{fixedContact?.first_name} {fixedContact?.last_name}</Text>
          </View>
          <ChatLayout
            contactName={`${fixedContact?.first_name} ${fixedContact?.last_name}`}
            contactEmail={fixedContact?.email || ''}
            initials={getInitials(fixedContact?.first_name || '', fixedContact?.last_name || '')}
            userId={user?.id}
            messages={messages}
            newMessage={newMessage}
            loading={chatLoading}
            isTyping={isTyping}
            messagesEndRef={messagesEndRef}
            onBack={handleBack}
            onVideoCall={handleVideoCall}
            onAudioCall={handleAudioCall}
            onChangeMessage={setNewMessage}
            onSend={sendMessage}
            formatTime={formatTime}
            formatDate={formatDate}
            onAttach={handleAttach}
            onCamera={handleCamera}
          />
        </View>
      );
    }

    return (
      <View style={styles.container}>
        <MessagesLayout
          userName={user ? `${user.first_name} ${user.last_name}` : ''}
          initials={getInitials(user?.first_name || '', user?.last_name || '')}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          contacts={patientsOnlyContacts}
          conversations={patientsOnlyConversations}
          onSelect={handleSelect}
          formatTimeAgo={formatLastMessageTime}
          loading={loading}
          currentUserId={user?.id}
          currentUserRole={user?.role}
        />
      </View>
    );
  }

  // Desktop: show both panels side by side (like doctor/patient layout)
  return (
    <View style={styles.desktopWrap}>
      <View style={styles.leftPanel}>
        <MessagesLayout
          userName={user ? `${user.first_name} ${user.last_name}` : ''}
          initials={getInitials(user?.first_name || '', user?.last_name || '')}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          contacts={patientsOnlyContacts}
          conversations={patientsOnlyConversations}
          onSelect={handleSelect}
          formatTimeAgo={formatLastMessageTime}
          loading={loading}
          currentUserId={user?.id}
          currentUserRole={user?.role}
        />
      </View>
      <View style={styles.rightPanel}>
        {selectedContact ? (
          <ChatLayout
            contactName={`${selectedContact.first_name} ${selectedContact.last_name}`}
            contactEmail={selectedContact.email}
            initials={getInitials(selectedContact.first_name, selectedContact.last_name)}
            userId={user?.id}
            messages={messages}
            newMessage={newMessage}
            loading={chatLoading}
            isTyping={isTyping}
            messagesEndRef={messagesEndRef}
            onBack={handleBack}
            onVideoCall={handleVideoCall}
            onAudioCall={handleAudioCall}
            onCamera={handleCamera}
            onAttach={handleAttach}
            onChangeMessage={setNewMessage}
            onSend={sendMessage}
            formatTime={formatTime}
            formatDate={formatDate}
          />
        ) : (
          <View style={styles.emptyChat}>
            <Text style={styles.emptyText}>Select a contact to start chatting.</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, height: '100%' },
  desktopWrap: {
    flex: 1,
    flexDirection: 'row',
    height: '100%',
    width: '100%',
    backgroundColor: '#fff',
    overflow: 'hidden'
  },
  leftPanel: {
    width: 360,
    height: '100%',
    borderRightWidth: 1,
    borderRightColor: '#e2e8f0',
    backgroundColor: '#fff',
  },
  rightPanel: {
    flex: 1,
    height: '100%',
    backgroundColor: '#fff',
  },
  emptyChat: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { color: '#64748b', fontSize: 18 },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  backButton: {
    padding: 8,
    marginRight: 12,
  },
  chatTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
});