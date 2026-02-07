import React, { useState, useEffect } from 'react';
import { View, StyleSheet, useWindowDimensions, Text } from 'react-native';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import { useAuth } from '../../../context/AuthContext';
import { useContacts } from '../../shared_chat_messages/hooks/useContacts';
import { useChat } from '../../shared_chat_messages/hooks/useChat';
import { invalidateContactsCache } from '../../shared_chat_messages/services/contacts.service';
import MessagesLayout from '../../shared_chat_messages/ui/chat/MessagesLayout';
import ChatLayout from '../../shared_chat_messages/ui/chat/ChatLayout';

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
  const [selectedContact, setSelectedContact] = useState<any | null>(null);
  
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
    includeDoctors: false // Explicitly exclude doctors from staff view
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

  // Hide tab bar when chat is active on mobile - only when navigation is available
  useEffect(() => {
    if (!navigation || !isFocused) return; // Don't execute when not focused or no navigation
    
    if (isMobile && selectedContact) {
      try {
        navigation.getParent()?.setOptions({
          tabBarStyle: { display: 'none' }
        });
      } catch (error) {
        console.warn('Tab bar hide error:', error);
      }
    } else {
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
        console.warn('Tab bar show error:', error);
      }
    }
  }, [selectedContact, isMobile, navigation, isFocused]);

  // Invalidate contacts cache on mount to ensure fresh data
  useEffect(() => {
    invalidateContactsCache();
  }, []);

  const handleSelect = (contact: any) => {
    if (!isFocused) return; // Don't navigate when not focused
    
    if (isMobile && navigation) {
      // Navigate to StaffChatScreen for mobile - with safety check
      try {
        navigation.navigate('StaffChat' as never, { contact } as never);
      } catch (error) {
        console.warn('Navigation error:', error);
      }
    } else {
      // Desktop: set contact for inline chat, or web: just set contact
      setSelectedContact(contact);
    }
  };
  
  const handleBack = () => {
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

  const handleCall = () => {
    if (fixedContact?.id) {
      console.log('[StaffMessagesScreen] Call button clicked for:', fixedContact.id);
      const targetName = `${fixedContact.first_name} ${fixedContact.last_name}`;
      
      // Use web navigator callback if available
      if (onNavigateToCall) {
        onNavigateToCall(fixedContact.id, targetName);
        return;
      }
      
      // Fallback to React Navigation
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

  // Mobile: always show messages list (navigation handles chat)
  if (isMobile) {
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
            onCall={handleCall}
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
  container: { flex: 1 },
  desktopWrap: { flex: 1, flexDirection: 'row' },
  leftPanel: { width: 360, maxWidth: 400, flex: 1 },
  rightPanel: { flex: 2, borderLeftWidth: 1, borderLeftColor: '#e0e7ef' },
  emptyChat: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { color: '#64748b', fontSize: 18 },
});