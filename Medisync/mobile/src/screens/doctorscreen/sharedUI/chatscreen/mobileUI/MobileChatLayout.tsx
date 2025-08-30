import React from 'react';
import { View, StyleSheet, FlatList } from 'react-native';
import MobileChatHeader from './MobileChatHeader';
import MobileMessageBubble from './MobileMessageBubble';
import type { ChatMessage, FormatTime, FormatDate } from './types';

type Props = {
  patientName: string;
  patientEmail: string;
  patientInitials: string;
  userId?: string;
  messages: ChatMessage[];
  newMessage: string;
  loading: boolean;
  onBack: () => void;
  onChangeMessage: (text: string) => void;
  onSend: () => void;
  formatTime: FormatTime;
  formatDate: FormatDate;
  getStatusIcon?: (status?: string) => React.ReactNode;
};

export default function MobileChatLayout({ patientName, patientEmail, patientInitials, userId, messages, newMessage, loading, onBack, onChangeMessage, onSend, formatTime, formatDate, getStatusIcon }: Props) {
  return (
    <View style={styles.container}>
      <MobileChatHeader patientName={patientName} patientEmail={patientEmail} initials={patientInitials} onBack={onBack} />
      <FlatList
        data={messages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.messagesList}
        renderItem={({ item, index }) => (
          <View>
            {(index === 0 || formatDate(item.timestamp) !== formatDate(messages[index - 1].timestamp)) && (
              <View style={styles.dateSeparator}><View style={styles.datePill}><View /></View></View>
            )}
            <MobileMessageBubble
              message={item}
              isOwn={item.senderId === userId}
              formatTime={(ts) => formatTime(typeof ts === 'string' ? ts : (ts as Date).toISOString())}
              statusIcon={getStatusIcon?.(item.status)}
              otherInitials={patientInitials}
            />
          </View>
        )}
        showsVerticalScrollIndicator={false}
      />
      {/* Composer is handled at screen level to reuse existing input */}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  messagesList: { paddingHorizontal: 20, paddingVertical: 16 },
  dateSeparator: { alignItems: 'center', marginVertical: 8 },
  datePill: { height: 0 },
});


