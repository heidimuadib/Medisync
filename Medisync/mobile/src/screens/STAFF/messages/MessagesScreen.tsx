import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../../context/AuthContext';
import MobileDoctorMessagesLayout from '../../doctorscreen/sharedUI/messages/mobileUI/MobileDoctorMessagesLayout';
import { useStaffMessagesData } from './useStaffMessagesData';

export default function StaffMessagesScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const { loading, filteredContacts, searchQuery, setSearchQuery, getInitials, formatLastMessageTime } = useStaffMessagesData();

  const handleSelect = (contact: any) => {
    (navigation as any).navigate('StaffChat', {
      contact: {
        id: contact.id,
        name: `${contact.first_name} ${contact.last_name}`,
        email: contact.email,
        isOnline: contact.isOnline,
        lastSeen: contact.lastSeen,
        type: contact.type,
      },
    });
  };

  return (
    <View style={styles.container}>
      <MobileDoctorMessagesLayout
        loading={loading}
        userInitials={getInitials(user?.first_name || '', user?.last_name || '')}
        userProfilePictureUrl={user?.profile_picture_url}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        patients={filteredContacts}
        onSelectPatient={handleSelect}
        getInitials={getInitials}
        formatTime={formatLastMessageTime}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});
