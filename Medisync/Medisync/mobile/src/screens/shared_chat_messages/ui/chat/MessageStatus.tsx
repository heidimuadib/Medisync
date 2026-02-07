import React from 'react';
import { Text, StyleSheet } from 'react-native';

interface Props {
  status: 'sending' | 'sent' | 'delivered' | 'read' | 'failed';
}

const statusMap: Record<string, string> = {
  sending: '⏳',
  sent: '✓',
  delivered: '✓✓',
  read: '✓✓',
  failed: '⚠️',
};

export default function MessageStatus({ status }: Props) {
  return <Text style={[styles.text, status === 'read' && styles.read]}>{statusMap[status] || ''}</Text>;
}

const styles = StyleSheet.create({
  text: {
    color: '#64748b',
    fontSize: 12,
    marginLeft: 4,
  },
  read: {
    color: '#3b82f6',
    fontWeight: '700',
  },
});
