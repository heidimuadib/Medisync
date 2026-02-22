import React, { useState, useEffect } from 'react';
import { View, StyleSheet, useWindowDimensions, Text, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../../context/AuthContext';
import { useContacts } from '../../shared_chat_messages/hooks/useContacts';
import { invalidateContactsCache } from '../../shared_chat_messages/services/contacts.service';
import { useChat } from '../../shared_chat_messages/hooks/useChat';
import MessagesLayout from '../../shared_chat_messages/ui/chat/MessagesLayout';
import ChatLayout from '../../shared_chat_messages/ui/chat/ChatLayout';
import StaffSelector from './StaffSelector';
import { useWebNav } from '../../../navigation/web/WebNavContext';

interface Staff {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  specialization?: string;
}

type Props = { onChatModeChange?: (active: boolean) => void };

export default function MessagesScreen({ onChatModeChange }: Props) {
  const { setActiveScreen, setCallParams } = useWebNav();
  const { user } = useAuth();
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const [selectedContact, setSelectedContact] = useState<any | null>(null);
  const [selectedStaff, setSelectedStaff] = useState<Staff | null>(null);
  const [staffLoaded, setStaffLoaded] = useState(false);
  const [conversationsCache, setConversationsCache] = useState<Map<string, any[]>>(new Map());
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
      finally { setStaffLoaded(true); }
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
    filteredContacts: allContacts,
    filteredConversations: allConversations,
    getInitials,
    formatLastMessageTime,
    refresh,
  } = useContacts({
    includePatients: user?.role === 'STAFF' || selectedStaff ? true : false,
    includeDoctors: user?.role === 'PATIENT' ? true : false,
    includeStaff: user?.role === 'PATIENT' || user?.role === 'DOCTOR' ? true : false,
    selectedStaffId: (user?.role === 'DOCTOR' && selectedStaff) ? selectedStaff.id : undefined // Only filter for doctors with selected staff
  });

  React.useEffect(() => {
    if (user?.role === 'DOCTOR' && selectedStaff && allConversations.length > 0) {
      const staffId = selectedStaff.id;


      const filtered = allConversations.filter((conv: any) => {
        const isPatientConv = String(conv.role || '').toUpperCase() === 'PATIENT';
        if (!isPatientConv) return false;
        const sentViaMatch = conv.sentViaStaffId === staffId;
        return sentViaMatch && conv.lastMessage;
      });

      setConversationsCache(prev => {
        const updated = new Map(prev);
        updated.set(staffId, filtered);
        return updated;
      });
    }
  }, [user?.role, allConversations, selectedStaff]);

  const filteredConversations = React.useMemo(() => {
    if (user?.role !== 'DOCTOR' || !selectedStaff) return [];
    const cached = conversationsCache.get(selectedStaff.id) || [];
    return cached;
  }, [user?.role, selectedStaff, conversationsCache]);

  // Always show all patients when staff is selected so doctor can start new conversations
  const contactsForList = React.useMemo(() => {
    if (!selectedStaff || user?.role !== 'DOCTOR') return [] as any[];
    // Always show patients when staff is selected to allow starting new conversations
    const patientContactsAll = allContacts.filter((c: any) => String(c.role || '').toUpperCase() === 'PATIENT');
    return patientContactsAll.map((c: any) => ({
      ...c,
      lastMessage: undefined,
      lastMessageTime: undefined,
      lastMessageSenderId: undefined,
      unreadCount: 0,
      sentViaStaffId: undefined,
    }));
  }, [selectedStaff, allContacts, user?.role]);

  // For doctors, filter by selected staff. For direct staff/patient logins, show all conversations
  const conversationsToShow = React.useMemo(() => {
    if (user?.role === 'DOCTOR') {
      // Doctor - only show conversations when staff is selected
      return selectedStaff ? filteredConversations : [];
    } else {
      // Direct staff/patient login - show all conversations
      return allConversations;
    }
  }, [user?.role, selectedStaff, filteredConversations, allConversations]);

  // For doctors, show all patients when staff is selected. For direct logins, show relevant contacts
  const contactsToShow = React.useMemo(() => {
    if (user?.role === 'DOCTOR') {
      // Doctor - show patients when staff is selected
      return selectedStaff ? contactsForList : [];
    } else {
      // Direct staff/patient login - show all relevant contacts
      return allContacts.filter((c: any) => {
        if (user?.role === 'STAFF') {
          // Staff can see doctors and patients
          return c.role === 'DOCTOR' || c.role === 'PATIENT';
        } else if (user?.role === 'PATIENT') {
          // Patients can see doctors and staff
          return c.role === 'DOCTOR' || c.role === 'STAFF';
        }
        return false;
      }).map((c: any) => ({
        ...c,
        lastMessage: undefined,
        lastMessageTime: undefined,
        lastMessageSenderId: undefined,
        unreadCount: 0,
      }));
    }
  }, [user?.role, selectedStaff, contactsForList, allContacts]);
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
    handleTyping,
    formatTime,
    formatDate,
  } = useChat(fixedContact, selectedStaff);

  const handleSelect = (contact: any) => {
    setSelectedContact(contact);
    if (isMobile) onChatModeChange?.(true);
  };

  const handleStaffSelect = (staff: Staff | null) => {
    setSelectedStaff(staff);
    setSelectedContact(null); // Clear selected contact when staff changes
    if (isMobile) onChatModeChange?.(false);
  };
  const handleBack = () => {
    setSelectedContact(null);
    if (isMobile) onChatModeChange?.(false);
    try {
      invalidateContactsCache();
      // Force non-silent refresh to set loading=true and avoid placeholder flash
      refresh();
      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
        window.dispatchEvent(new Event('contacts:refresh'));
      }
      // Native
      // @ts-ignore
      const RN = require('react-native');
      if (RN?.DeviceEventEmitter?.emit) {
        RN.DeviceEventEmitter.emit('contacts:refresh');
      }
    } catch { }
  };

  const handleVideoCall = () => {
    if (fixedContact?.id) {
      console.log('[DoctorMessagesScreen.web] Initiating video call via Doctor Web Nav to targetId:', fixedContact.id);
      setCallParams({
        targetId: fixedContact.id,
        targetName: `${fixedContact.first_name} ${fixedContact.last_name}`,
        type: 'video'
      });
      setActiveScreen('call');
    }
  };

  const handleAudioCall = () => {
    if (fixedContact?.id) {
      console.log('[DoctorMessagesScreen.web] Initiating audio call via Doctor Web Nav to targetId:', fixedContact.id);
      setCallParams({
        targetId: fixedContact.id,
        targetName: `${fixedContact.first_name} ${fixedContact.last_name}`,
        type: 'audio'
      });
      setActiveScreen('call');
    }
  };

  if (isMobile) {
    if (!selectedContact) {
      return (
        <View style={styles.container}>
          <MessagesLayout
            userName={user ? `${user.first_name} ${user.last_name}` : ''}
            initials={getInitials(user?.first_name || '', user?.last_name || '')}
            searchQuery={user?.role === 'DOCTOR' ? (selectedStaff ? searchQuery : '') : searchQuery}
            onSearchChange={user?.role === 'DOCTOR' ? (selectedStaff ? setSearchQuery : () => { }) : setSearchQuery}
            contacts={contactsToShow}
            conversations={conversationsToShow}
            onSelect={handleSelect}
            formatTimeAgo={formatLastMessageTime}
            loading={user?.role === 'DOCTOR' ? (selectedStaff ? loading : false) : loading}
            currentUserId={user?.id}
            staffSelector={user?.role === 'DOCTOR' ? (
              <StaffSelector
                selectedStaff={selectedStaff}
                onStaffSelect={handleStaffSelect}
                compact={true}
              />
            ) : undefined}
          />
        </View>
      );
    }

    return (
      <View style={{ flex: 1 }}>
        <View style={styles.chatHeader}>
          <TouchableOpacity style={styles.backButton} onPress={handleBack}>
            <Ionicons name="arrow-back" size={24} color="#374151" />
          </TouchableOpacity>
          <Text style={styles.chatTitle}>{fixedContact?.first_name} {fixedContact?.last_name}</Text>
        </View>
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
          selectedStaffId={selectedStaff?.id}
        />
      </View>
    );
  }

  // Desktop: show both panels side by side
  return (
    <View style={styles.desktopWrap}>
      <View style={styles.leftPanel}>
        <MessagesLayout
          userName={user ? `${user.first_name} ${user.last_name}` : ''}
          initials={getInitials(user?.first_name || '', user?.last_name || '')}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          contacts={contactsToShow}
          conversations={conversationsToShow}
          onSelect={handleSelect}
          formatTimeAgo={formatLastMessageTime}
          loading={loading}
          currentUserId={user?.id}
          selectedStaffId={selectedStaff?.id}
          staffSelector={
            <StaffSelector
              selectedStaff={selectedStaff}
              onStaffSelect={handleStaffSelect}
            />
          }
        />
      </View>
      <View style={styles.rightPanel}>
        {selectedContact ? (
          <View style={{ flex: 1, height: '100%' }}>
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
              onBack={handleBack}
              onVideoCall={handleVideoCall}
              onAudioCall={handleAudioCall}
              onChangeMessage={setNewMessage}
              onSend={sendMessage}
              formatTime={formatTime}
              formatDate={formatDate}
              selectedStaffId={selectedStaff?.id}
            />
          </View>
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  burgerButton: {
    padding: 8,
    marginRight: 12,
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  staffSelectorContainer: {
    minWidth: 140,
    maxWidth: 180,
  },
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
