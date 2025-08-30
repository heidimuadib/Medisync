import React from 'react';
import { View, StyleSheet, Text } from 'react-native';
import DesktopMessagesLayout from './DesktopMessagesLayout';
import DesktopChatHeader from '../../chatscreen/desktopUI/DesktopChatHeader';
import DesktopChatHeaderInfo from '../../chatscreen/desktopUI/DesktopChatHeaderInfo';
import DesktopMessagesList from '../../chatscreen/desktopUI/DesktopMessagesList';
import DesktopComposer from '../../chatscreen/desktopUI/DesktopComposer';
import type { Patient, Message } from '../../sharedLogic/chats/useDoctorChatLogic';

type Props = {
  loading: boolean;
  searchQuery: string;
  onSearchChange: (text: string) => void;
  patients: Patient[];
  selectedPatient: Patient | null;
  messages: Message[];
  newMessage: string;
  onSelectPatient: (patient: Patient) => void;
  onSendMessage: () => void;
  onNewMessageChange: (text: string) => void;
  getInitials: (firstName: string, lastName: string) => string;
  formatTime: (timestamp: string) => string;
  formatDate: (timestamp: string) => string;
  currentUserId?: string;
};

export default function DesktopChatLayout({
  loading,
  searchQuery,
  onSearchChange,
  patients,
  selectedPatient,
  messages,
  newMessage,
  onSelectPatient,
  onSendMessage,
  onNewMessageChange,
  getInitials,
  formatTime,
  formatDate,
  currentUserId,
}: Props) {
  const patientName = selectedPatient ? `${selectedPatient.first_name} ${selectedPatient.last_name}`.trim() : '';
  const headerInitials = selectedPatient ? getInitials(selectedPatient.first_name || '', selectedPatient.last_name || '') : '';
  return (
    <View style={styles.container}>
      {/* Left Panel - Patients List */}
      <View style={styles.leftPanel}>
        <DesktopMessagesLayout
          searchQuery={searchQuery}
          onSearchChange={onSearchChange}
          patients={patients}
          selectedId={selectedPatient?.id}
          onSelectPatient={onSelectPatient}
        />
      </View>

      {/* Right Panel - Chat */}
      <View style={styles.rightPanel}>
        {selectedPatient ? (
          <>
            <DesktopChatHeader onBack={() => {}} onRefresh={() => {}} />
            <DesktopChatHeaderInfo name={patientName} email={selectedPatient?.email || ''} initials={headerInitials} />
            <DesktopMessagesList
              messages={messages}
              userId={currentUserId}
              formatTime={formatTime}
              formatDate={formatDate}
              headerInitials={headerInitials}
            />
            <DesktopComposer
              newMessage={newMessage}
              setNewMessage={onNewMessageChange}
              sendMessage={onSendMessage}
            />
          </>
        ) : (
          <View style={styles.noSelection}>
            <Text style={styles.noSelectionText}>Select a patient to start chatting</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#f8fafc',
  },
  leftPanel: {
    width: 350,
    borderRightWidth: 1,
    borderRightColor: '#e2e8f0',
    backgroundColor: '#ffffff',
  },
  rightPanel: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
  },
  noSelection: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  noSelectionText: {
    fontSize: 16,
    color: '#64748b',
  },
});
