import React, { useEffect, useMemo } from 'react';
import { View, StyleSheet, Text } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useDoctorChatLogic, Patient as PatientType } from '../../doctorscreen/sharedLogic/chats/useDoctorChatLogic';
import MobileChatLayout from '../../doctorscreen/sharedUI/chatscreen/mobileUI/MobileChatLayout';
import MessageInput from '../../doctorscreen/sharedUI/chatscreen/mobileUI/MessageInput';

export default function StaffChatScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { patient } = (route.params as any) || {};

  const {
    user,
    selectedPatient,
    messages,
    newMessage,
    setNewMessage,
    loading,
    sendMessage,
    handlePatientSelect,
    handleTyping,
    formatTime,
    formatDate,
    getInitials,
  } = useDoctorChatLogic();

  useEffect(() => {
    if (patient) {
      const p: PatientType = {
        id: patient.id,
        first_name: patient.first_name || patient.name?.split(' ')?.[0] || '',
        last_name: patient.last_name || patient.name?.split(' ')?.slice(1).join(' ') || '',
        email: patient.email,
        unreadCount: 0,
      } as any;
      handlePatientSelect(p);
    }
  }, [patient, handlePatientSelect]);

  const patientName = useMemo(() => (
    selectedPatient ? `${selectedPatient.first_name} ${selectedPatient.last_name}`.trim() : ''
  ), [selectedPatient]);

  const initials = useMemo(() => (
    selectedPatient ? getInitials(`${selectedPatient.first_name} ${selectedPatient.last_name}`) : ''
  ), [selectedPatient, getInitials]);

  const onBack = () => { navigation.goBack(); };

  const getStatusIcon = (status?: string) => {
    switch (status) {
      case 'sending':
        return <Text style={{ color: '#94a3b8' }}>⏳</Text>;
      case 'sent':
        return <Text>✓</Text>;
      case 'delivered':
        return <Text>✓✓</Text>;
      case 'read':
        return <Text style={{ color: '#10b981' }}>✓✓</Text>;
      case 'failed':
        return <Text style={{ color: '#ef4444' }}>✗</Text>;
      default:
        return null;
    }
  };

  return (
    <View style={styles.container}>
      <MobileChatLayout
        patientName={patientName}
        patientEmail={selectedPatient?.email || ''}
        patientInitials={initials}
        userId={user?.id}
        messages={messages}
        newMessage={newMessage}
        loading={loading}
        onBack={onBack}
        onChangeMessage={setNewMessage}
        onSend={sendMessage}
        formatTime={(ts) => formatTime(typeof ts === 'string' ? ts : ts.toISOString())}
        formatDate={(ts) => formatDate(typeof ts === 'string' ? ts : ts.toISOString())}
        getStatusIcon={getStatusIcon}
      />
      <MessageInput value={newMessage} onChange={setNewMessage} onSend={sendMessage} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});
