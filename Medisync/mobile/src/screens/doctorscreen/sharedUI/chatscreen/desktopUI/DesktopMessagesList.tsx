import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';

type Message = { id: string; senderId: string; content: string; timestamp: string };

type Props = {
  messages: Message[];
  userId?: string;
  formatDate: (ts: string) => string;
  formatTime: (ts: string) => string;
  headerInitials: string;
};

export default function DesktopMessagesList({ messages, userId, formatDate, formatTime, headerInitials }: Props) {
  return (
    <ScrollView style={styles.wrap} contentContainerStyle={styles.content}>
      {messages.map((message, index) => {
        const isOwn = message.senderId === userId;
        const showDate = index === 0 || formatDate(message.timestamp) !== formatDate(messages[index - 1].timestamp);
        return (
          <View key={message.id}>
            {showDate && (
              <View style={styles.dateSeparator}><Text style={styles.dateText}>{formatDate(message.timestamp)}</Text></View>
            )}
            <View style={[styles.msgContainer, isOwn ? styles.own : styles.other]}>
              {!isOwn && (
                <View style={styles.otherAvatar}><Text style={styles.otherAvatarText}>{headerInitials}</Text></View>
              )}
              <View style={[styles.bubble, isOwn ? styles.ownBubble : styles.otherBubble]}>
                <Text style={styles.msgText}>{message.content}</Text>
                <View style={styles.footer}><Text style={[styles.time, isOwn ? styles.ownTime : styles.otherTime]}>{formatTime(message.timestamp)}</Text></View>
              </View>
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  content: { padding: 20, paddingBottom: 20 },
  dateSeparator: { alignItems: 'center', marginVertical: 16 },
  dateText: { fontSize: 12, color: '#64748b', backgroundColor: '#f1f5f9', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, fontWeight: '500' },
  msgContainer: { flexDirection: 'row', alignItems: 'flex-end' },
  own: { justifyContent: 'flex-end' },
  other: { justifyContent: 'flex-start' },
  otherAvatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#3b82f6', alignItems: 'center', justifyContent: 'center', marginRight: 8 },
  otherAvatarText: { color: '#ffffff', fontWeight: '600', fontSize: 12 },
  bubble: { maxWidth: '70%', paddingHorizontal: 16, paddingVertical: 12, borderRadius: 20 },
  ownBubble: { backgroundColor: '#3b82f6' },
  otherBubble: { backgroundColor: '#f1f5f9' },
  msgText: { fontSize: 16, lineHeight: 22, marginBottom: 6, color: '#1f2937' },
  footer: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  time: { fontSize: 11, fontWeight: '500' },
  ownTime: { color: '#dbeafe' },
  otherTime: { color: '#94a3b8' },
});


