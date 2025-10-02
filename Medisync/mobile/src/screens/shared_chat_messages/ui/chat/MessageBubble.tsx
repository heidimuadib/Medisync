import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface Props {
  content: string;
  mine?: boolean;
  timestamp?: string;
}

export default function MessageBubble({ content, mine, timestamp }: Props) {
  return (
    <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleOther]}>
      <Text style={styles.text}>{content}</Text>
      {timestamp && <Text style={styles.time}>{timestamp}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e0e7ef',
    marginHorizontal: 4,
    marginBottom: 2,
    shadowColor: '#3b82f6',
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  bubbleMine: {
    backgroundColor: '#3b82f6',
    borderTopRightRadius: 4,
    alignSelf: 'flex-end',
  },
  bubbleOther: {
    backgroundColor: 'rgba(255,255,255,0.7)',
    borderTopLeftRadius: 4,
    alignSelf: 'flex-start',
  },
  text: {
    color: '#0f172a',
    fontSize: 15,
    fontWeight: '500',
  },
  time: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 4,
    textAlign: 'right',
  },
});
