import React, { useEffect } from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import { useAuth } from '../../../context/AuthContext';
import MobileDoctorMessagesLayout from '../sharedUI/messages/mobileUI/MobileDoctorMessagesLayout';
import { useDoctorMessagesData } from '../sharedLogic/messages/useDoctorMessagesData';

type Props = { onChatModeChange?: (active: boolean) => void };

export default function MessagesScreen({ onChatModeChange }: Props) {
  const { user } = useAuth();
  const { width } = useWindowDimensions();
  const isMobile = width < 768;

  const { loading, filteredPatients, searchQuery, setSearchQuery, getInitials, formatLastMessageTime } = useDoctorMessagesData();

  useEffect(() => {
    onChatModeChange?.(false);
  }, [onChatModeChange]);

  const handleSelect = (patient: any) => {
    onChatModeChange?.(true);
    // For web, downstream navigator should switch to chat view
    // This component only signals the mode change
  };

  return (
    <View style={styles.container}>
      <MobileDoctorMessagesLayout
        loading={loading}
        userInitials={getInitials(user?.first_name || '', user?.last_name || '')}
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


