import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import type { ChatMessage } from './types';

type Props = {
  message: ChatMessage;
  isOwn: boolean;
  formatTime: (ts: string | Date) => string;
  statusIcon?: React.ReactNode;
  otherInitials?: string;
};

export default function MobileMessageBubble({ message, isOwn, formatTime, statusIcon, otherInitials }: Props) {
  return (
    <View style={[styles.container, isOwn ? styles.own : styles.other]}>
      {!isOwn && (
        <View style={styles.otherAvatar}><Text style={styles.otherAvatarText}>{otherInitials}</Text></View>
      )}
      <View style={[styles.bubble, isOwn ? styles.ownBubble : styles.otherBubble]}>
        <Text style={[styles.text, isOwn ? styles.ownText : styles.otherText]}>{message.content}</Text>
        <View style={styles.footer}>
          <Text style={[styles.time, isOwn ? styles.ownTime : styles.otherTime]}>{formatTime(message.timestamp)}</Text>
          {isOwn ? <View style={styles.status}>{statusIcon}</View> : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginVertical: 8, flexDirection: 'row', alignItems: 'flex-end' },
  own: { justifyContent: 'flex-end' },
  other: { justifyContent: 'flex-start' },
  otherAvatar: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#3b82f6', alignItems: 'center', justifyContent: 'center', marginRight: 8 },
  otherAvatarText: { color: '#ffffff', fontWeight: '600', fontSize: 12 },
  bubble: { maxWidth: '78%', paddingHorizontal: 16, paddingVertical: 12, borderRadius: 20 },
  ownBubble: { backgroundColor: '#3b82f6' },
  otherBubble: { backgroundColor: '#f1f5f9' },
  text: { fontSize: 16, lineHeight: 22, marginBottom: 6 },
  ownText: { color: '#ffffff' },
  otherText: { color: '#1e293b' },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  time: { fontSize: 11, fontWeight: '500' },
  ownTime: { color: '#dbeafe' },
  otherTime: { color: '#94a3b8' },
  status: { marginLeft: 8 },
});


