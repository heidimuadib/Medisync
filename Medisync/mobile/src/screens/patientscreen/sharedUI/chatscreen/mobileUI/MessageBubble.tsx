import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import type { ChatMessage, FormatTimestamp } from './types';

type Props = {
  message: ChatMessage;
  isOwnMessage: boolean;
  formatTimestamp: FormatTimestamp;
};

export default function MessageBubble({ message, isOwnMessage, formatTimestamp }: Props) {
  return (
    <View style={[styles.container, isOwnMessage ? styles.ownMessage : styles.otherMessage]}>
      <View style={[styles.bubble, isOwnMessage ? styles.ownBubble : styles.otherBubble]}>
        <Text style={[styles.text, isOwnMessage ? styles.ownText : styles.otherText]}>{message.text}</Text>
        <Text style={[styles.time, isOwnMessage ? styles.ownTime : styles.otherTime]}>
          {formatTimestamp(message.timestamp)}
        </Text>
      </View>
      {isOwnMessage && (
        <Text style={styles.readStatus}>{message.isRead ? '✓✓' : '✓'}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  ownMessage: {
    justifyContent: 'flex-end',
  },
  otherMessage: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '80%',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
  },
  ownBubble: {
    backgroundColor: '#3498db',
    borderBottomRightRadius: 4,
  },
  otherBubble: {
    backgroundColor: '#ffffff',
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: '#e1e8ed',
  },
  text: {
    fontSize: 16,
    lineHeight: 20,
    marginBottom: 4,
  },
  ownText: {
    color: '#ffffff',
  },
  otherText: {
    color: '#2c3e50',
  },
  time: {
    fontSize: 11,
    alignSelf: 'flex-end',
  },
  ownTime: {
    color: 'rgba(255, 255, 255, 0.7)',
  },
  otherTime: {
    color: '#7f8c8d',
  },
  readStatus: {
    fontSize: 12,
    color: '#7f8c8d',
    marginLeft: 8,
    alignSelf: 'flex-end',
  },
});
