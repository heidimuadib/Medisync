import React, { useState, useEffect } from 'react';
import { View, StyleSheet, useWindowDimensions, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../../context/AuthContext';
import { useContacts } from '../../shared_chat_messages/hooks/useContacts';
import { useChat } from '../../shared_chat_messages/hooks/useChat';
import MessagesLayout from '../../shared_chat_messages/ui/chat/MessagesLayout';
import ChatLayout from '../../shared_chat_messages/ui/chat/ChatLayout';
import StaffSelector from './StaffSelector';

interface Staff {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  specialization?: string;
}

type Props = { onChatModeChange?: (active: boolean) => void };

export default function ChatScreen({ onChatModeChange }: Props) {
  const navigation = useNavigation();
  const { user } = useAuth();
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const [selectedContact, setSelectedContact] = useState<any | null>(null);
  const [selectedStaff, setSelectedStaff] = useState<Staff | null>(null);
  useEffect(() => {
    (async () => {
      try {
        if (typeof window !== 'undefined' && (window as any).localStorage) {
          const raw = localStorage.getItem('doctor_selected_staff');
          if (raw) setSelectedStaff(JSON.parse(raw));
        } else {
          const SecureStore: any = await import('expo-secure-store');
          const getItemAsync = SecureStore?.getItemAsync || SecureStore?.default?.getItemAsync;
          if (typeof getItemAsync === 'function') {
            const raw = await getItemAsync('doctor_selected_staff');
            if (raw) setSelectedStaff(JSON.parse(raw));
          }
        }
      } catch { }
    })();
  }, []);
  useEffect(() => {
    (async () => {
      try {
        const val = selectedStaff ? JSON.stringify(selectedStaff) : null;
        if (typeof window !== 'undefined' && (window as any).localStorage) {
          if (val) localStorage.setItem('doctor_selected_staff', val);
          else localStorage.removeItem('doctor_selected_staff');
        } else {
          const SecureStore: any = await import('expo-secure-store');
          const setItemAsync = SecureStore?.setItemAsync || SecureStore?.default?.setItemAsync;
          const deleteItemAsync = SecureStore?.deleteItemAsync || SecureStore?.default?.deleteItemAsync;
          if (val && typeof setItemAsync === 'function') await setItemAsync('doctor_selected_staff', val);
          else if (!val && typeof deleteItemAsync === 'function') await deleteItemAsync('doctor_selected_staff');
        }
      } catch { }
    })();
  }, [selectedStaff]);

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
    includePatients: selectedStaff ? true : false,
    includeDoctors: false,
    includeStaff: true,
    activeChatId: fixedContact?.id
  });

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
    handleTyping,
    sendMessage,
    formatTime,
    formatDate,
  } = useChat(fixedContact, selectedStaff);

  const handleSelect = (contact: any) => {
    setSelectedContact(contact);
    if (isMobile) onChatModeChange?.(true);
    // Dispatch chat:opened so useContacts clears unread count immediately
    const contactId = contact?.id || contact?.userId;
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

  const handleStaffSelect = (staff: Staff | null) => {
    setSelectedStaff(staff);
    setSelectedContact(null);
    if (isMobile) onChatModeChange?.(false);
  };

  const handleBack = () => {
    const contactId = selectedContact?.id;
    setSelectedContact(null);
    if (isMobile) onChatModeChange?.(false);
    if (contactId) {
      try {
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('chat:closed', { detail: { contactId } }));
        }
        // @ts-ignore
        require('react-native').DeviceEventEmitter?.emit?.('chat:closed', { contactId });
      } catch {}
    }
  };

  const handleVideoCall = () => {
    if (fixedContact?.id) {
      try {
        // @ts-ignore
        navigation.navigate('DoctorCall', {
          targetId: fixedContact.id,
          targetName: `${fixedContact.first_name} ${fixedContact.last_name}`,
          type: 'video'
        });
      } catch (error) {
        alert('Call feature is not available on web yet. Please use the mobile app.');
      }
    }
  };

  const handleAudioCall = () => {
    if (fixedContact?.id) {
      try {
        // @ts-ignore
        navigation.navigate('DoctorCall', {
          targetId: fixedContact.id,
          targetName: `${fixedContact.first_name} ${fixedContact.last_name}`,
          type: 'audio'
        });
      } catch (error) {
        console.error('[ChatScreen.web] Navigation error:', error);
        alert('Call feature is not available on web yet. Please use the mobile app.');
      }
    }
  };

  // Web layout - can show side-by-side for desktop
  if (isMobile) {
    if (!selectedContact) {
      return (
        <View style={styles.container}>
          <StaffSelector
            selectedStaff={selectedStaff}
            onStaffSelect={handleStaffSelect}
          />
          {selectedStaff ? (
            <MessagesLayout
              userName={user ? `${user.first_name} ${user.last_name}` : ''}
              initials={getInitials(user?.first_name || '', user?.last_name || '')}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              contacts={filteredContacts}
              conversations={filteredConversations}
              onSelect={handleSelect}
              formatTimeAgo={formatLastMessageTime}
              loading={loading}
              currentUserId={user?.id}
              currentUserRole={user?.role}
            />
          ) : (
            <View style={styles.noStaffSelected}>
              <Text style={styles.noStaffText}>Select a staff member to view patient conversations</Text>
            </View>
          )}
        </View>
      );
    }

    return (
      <View style={{ flex: 1 }}>
        <StaffSelector
          selectedStaff={selectedStaff}
          onStaffSelect={handleStaffSelect}
          disabled={!!selectedContact}
        />
        <ChatLayout
          contactName={`${fixedContact.first_name} ${fixedContact.last_name}`}
          contactEmail={fixedContact.email}
          initials={getInitials(fixedContact.first_name, fixedContact.last_name)}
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
          formatTime={formatTime}
          formatDate={formatDate}
        />
      </View>
    );
  }

  // Desktop web: show both panels side by side
  return (
    <View style={styles.desktopWrap}>
      <View style={styles.leftPanel}>
        <StaffSelector
          selectedStaff={selectedStaff}
          onStaffSelect={handleStaffSelect}
        />
        {selectedStaff ? (
          <MessagesLayout
            userName={user ? `${user.first_name} ${user.last_name}` : ''}
            initials={getInitials(user?.first_name || '', user?.last_name || '')}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            contacts={filteredContacts}
            conversations={filteredConversations}
            onSelect={handleSelect}
            formatTimeAgo={formatLastMessageTime}
            loading={loading}
            currentUserId={user?.id}
            currentUserRole={user?.role}
          />
        ) : (
          <View style={styles.noStaffSelected}>
            <Text style={styles.noStaffText}>Select a staff member to view patient conversations</Text>
          </View>
        )}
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
            loadingMore={loadingMore}
            hasMoreMessages={hasMoreMessages}
            onLoadMore={loadMoreMessages}
            isTyping={isTyping}
            messagesEndRef={messagesEndRef}
            onVideoCall={handleVideoCall}
            onAudioCall={handleAudioCall}
            onChangeMessage={setNewMessage}
            onSend={sendMessage}
            formatTime={formatTime}
            formatDate={formatDate}
          />
        ) : (
          <View style={styles.emptyChat}>
            <Text style={styles.emptyText}>Select a conversation to start messaging</Text>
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
  noStaffSelected: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  noStaffText: { color: '#64748b', fontSize: 16, textAlign: 'center', lineHeight: 24 },
});


