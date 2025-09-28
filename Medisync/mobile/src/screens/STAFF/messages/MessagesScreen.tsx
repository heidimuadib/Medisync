import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../../context/AuthContext';
import MobileDoctorMessagesLayout from '../../doctorscreen/sharedUI/messages/mobileUI/MobileDoctorMessagesLayout';
import { useDoctorMessagesData } from '../../doctorscreen/sharedLogic/messages/useDoctorMessagesData';

export default function StaffMessagesScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const { loading, filteredPatients, searchQuery, setSearchQuery, getInitials, formatLastMessageTime } = useDoctorMessagesData();

  const handleSelect = (patient: any) => {
    (navigation as any).navigate('StaffChat', {
      patient: {
        id: patient.id,
        name: `${patient.first_name} ${patient.last_name}`,
        email: patient.email,
        isOnline: patient.isOnline,
        lastSeen: patient.lastSeen,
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
        patients={filteredPatients}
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
