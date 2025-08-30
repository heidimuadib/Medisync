import React, { useEffect, useState } from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import { useAuth } from '../../../context/AuthContext';
import MobileDoctorMessagesLayout from '../sharedUI/messages/mobileUI/MobileDoctorMessagesLayout';
import DesktopChatLayout from '../sharedUI/messages/desktopUI/DesktopChatLayout';
import { useDoctorMessagesData } from '../sharedLogic/messages/useDoctorMessagesData';
import { useDoctorChatLogic } from '../sharedLogic/chats/useDoctorChatLogic';

type Props = { onChatModeChange?: (active: boolean) => void };

export default function MessagesScreen({ onChatModeChange }: Props) {
  const { user } = useAuth();
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const { loading, filteredPatients, searchQuery, setSearchQuery, getInitials, formatLastMessageTime } = useDoctorMessagesData();
  const {
    messages,
    newMessage,
    setNewMessage,
    sendMessage,
    selectedPatient,
    handlePatientSelect,
    formatTime,
    formatDate,
  } = useDoctorChatLogic();

  useEffect(() => {
    onChatModeChange?.(false);
  }, [onChatModeChange]);

  const handleSelect = (patient: any) => {
    handlePatientSelect(patient);
    if (isMobile) {
      onChatModeChange?.(true);
    }
  };

  if (isMobile) {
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

  return (
    <View style={styles.container}>
      <DesktopChatLayout
        loading={loading}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        patients={filteredPatients}
        selectedPatient={selectedPatient}
        messages={messages}
        newMessage={newMessage}
        onSelectPatient={handleSelect}
        onSendMessage={sendMessage}
        onNewMessageChange={setNewMessage}
        getInitials={getInitials}
        formatTime={formatTime}
        formatDate={formatDate}
        currentUserId={user?.id}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});


