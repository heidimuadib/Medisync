import React from 'react';
import { View, StyleSheet } from 'react-native';
import ChatHeader from './ChatHeader';
import MessageList from './MessageList';
import MessageInput from './MessageInput';
import type { ChatMessage, FormatTimestamp } from './types';
import type { DoctorSummary } from '../../messages/mobileUI/types';

type Props = {
  userId?: string;
  doctor: DoctorSummary | null;
  messages: ChatMessage[];
  newMessage: string;
  isTyping?: boolean;
  onBack: () => void;
  onChangeMessage: (text: string) => void;
  onSend: () => void;
  onTyping?: () => void;
  formatTimestamp: FormatTimestamp;
};

export default function MobileChatLayout({ userId, doctor, messages, newMessage, isTyping, onBack, onChangeMessage, onSend, onTyping, formatTimestamp }: Props) {
  return (
    <View style={styles.container}>
      <ChatHeader
        title={doctor ? `Dr. ${doctor.first_name} ${doctor.last_name}` : 'Chat'}
        statusText={doctor?.isOnline ? 'Online' : 'Offline'}
        isOnline={!!doctor?.isOnline}
        messagesCount={messages.length}
        onBack={onBack}
        doctor={doctor}
      />
      <MessageList messages={messages} currentUserId={userId} formatTimestamp={formatTimestamp} />
      <MessageInput value={newMessage} onChange={onChangeMessage} onSend={onSend} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },
});
