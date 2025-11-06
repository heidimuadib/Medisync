import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { useContacts } from '../../shared_chat_messages/hooks/useContacts';
import MessagesLayout from '../../shared_chat_messages/ui/chat/MessagesLayout';
import { useAuth } from '../../../context/AuthContext';

export default function MessagesScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  
  const {
    loading,
    searchQuery,
    setSearchQuery,
    filteredContacts,
    filteredConversations,
    getInitials,
    formatLastMessageTime,
  } = useContacts({ includeDoctors: true, includeStaff: true });

  const userName = user ? `${user.first_name || ''} ${user.last_name || ''}`.trim() : 'User';
  const initials = user ? getInitials(user.first_name || '', user.last_name || '') : 'U';

  const handleSelectContact = (contact: any) => {
    // Navigate to chat screen with contact as parameter
    navigation.navigate('Chat' as never, { doctor: contact } as never);
  };

  return (
    <MessagesLayout
      userName={userName}
      initials={initials}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      contacts={filteredContacts}
      conversations={filteredConversations}
      onSelect={handleSelectContact}
      formatTimeAgo={formatLastMessageTime}
      loading={loading}
      currentUserId={user?.id}
    />
  );
}