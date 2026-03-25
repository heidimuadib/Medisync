import React, { useState, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, Text } from 'react-native';
import { useWindowDimensions } from 'react-native';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../../context/AuthContext';
import { useContacts } from '../../shared_chat_messages/hooks/useContacts';
import { invalidateContactsCache } from '../../shared_chat_messages/services/contacts.service';
import MessagesLayout from '../../shared_chat_messages/ui/chat/MessagesLayout';
import StaffSelector from './StaffSelector';

interface Staff {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  specialization?: string;
}

type Props = { onChatModeChange?: (active: boolean) => void };

export default function MessagesScreen({ onChatModeChange }: Props) {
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
      } catch {}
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
      } catch {}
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
    selectedStaffId: (user?.role === 'DOCTOR' && selectedStaff) ? selectedStaff.id : undefined, // Only filter for doctors with selected staff
    activeChatId: fixedContact?.id ? String(fixedContact.id) : undefined
  });

  const filteredConversations = React.useMemo(() => {
    if (user?.role !== 'DOCTOR' || !selectedStaff) return [];
    const staffId = selectedStaff.id;
    return allConversations.filter((conv: any) => {
      const isPatientConv = String(conv.role || '').toUpperCase() === 'PATIENT';
      if (!isPatientConv) return false;
      // Use both backend filtering (sentViaStaffId) and local verification
      return (String(conv.sentViaStaffId) === String(staffId)) && conv.lastMessage;
    });
  }, [user?.role, allConversations, selectedStaff]);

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

  const staffUnreadCounts = React.useMemo(() => {
    const counts: Record<string, number> = {};
    if (user?.role === 'DOCTOR') {
      allConversations.forEach((conv: any) => {
        const staffId = conv.sentViaStaffId;
        if (staffId && conv.unreadCount > 0) {
          counts[staffId] = (counts[staffId] || 0) + Number(conv.unreadCount);
        }
      });
    }
    return counts;
  }, [allConversations, user?.role]);

  const handleSelect = (contact: any) => {
    // Navigate to DoctorChatScreen with contact and staff data
    if (!isFocused) return; // Don't navigate when not focused
    
    if (navigation) {
      try {
        navigation.navigate('DoctorChat' as never, { 
          contact: contact,
          selectedStaff: selectedStaff 
        } as never);
      } catch (error) {
        console.warn('Navigation error:', error);
      }
    } else {
      // Web navigator: just set contact
      setSelectedContact(contact);
    }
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
    } catch {}
  };

  // Native mobile layout - always show messages list
  // Navigation to chat is handled by handleSelect
  return (
    <View style={styles.container}>
      <MessagesLayout
        userName={user ? `${user.first_name} ${user.last_name}` : ''}
        initials={getInitials(user?.first_name || '', user?.last_name || '')}
        searchQuery={user?.role === 'DOCTOR' ? (selectedStaff ? searchQuery : '') : searchQuery}
        onSearchChange={user?.role === 'DOCTOR' ? (selectedStaff ? setSearchQuery : () => {}) : setSearchQuery}
        contacts={contactsToShow}
        conversations={conversationsToShow}
        onSelect={handleSelect}
        formatTimeAgo={formatLastMessageTime}
        loading={user?.role === 'DOCTOR' ? (selectedStaff ? loading : false) : loading}
        currentUserId={user?.id}
        currentUserRole={user?.role}
        selectedStaffId={selectedStaff?.id}
        staffSelector={user?.role === 'DOCTOR' ? (
          <StaffSelector 
            selectedStaff={selectedStaff}
            onStaffSelect={handleStaffSelect}
            compact={true}
            unreadCounts={staffUnreadCounts}
          />
        ) : undefined}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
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
  staffSelectorContainer: {
    minWidth: 140,
    maxWidth: 180,
  },
});


