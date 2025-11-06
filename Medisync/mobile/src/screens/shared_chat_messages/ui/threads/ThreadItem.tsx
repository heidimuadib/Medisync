import React from 'react';
import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import type { Thread } from '../../types/thread.types';

interface Props {
  thread: Thread;
  selected?: boolean;
  onSelect: (thread: Thread) => void;
  formatTimeAgo: (iso?: string) => string;
}

export default function ThreadItem({ thread, selected, onSelect, formatTimeAgo }: Props) {
  return (
    <TouchableOpacity onPress={() => onSelect(thread)} style={[styles.row, selected && styles.selectedRow]}>
      <View style={{ flex: 1 }}>
        <Text style={styles.title}>{thread.participants.join(', ')}</Text>
        <Text style={styles.lastMsg}>{thread.lastMessage || 'No messages yet'}</Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={styles.timeAgo}>{formatTimeAgo(thread.lastMessageTime)}</Text>
        {thread.unreadCount && thread.unreadCount > 0 ? (
          <View style={styles.unreadBadge}><Text style={styles.unreadBadgeText}>{thread.unreadCount}</Text></View>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(59,130,246,0.08)',
    gap: 12,
  },
  selectedRow: {
    backgroundColor: 'rgba(59,130,246,0.08)',
  },
  title: {
    color: '#0f172a',
    fontWeight: '700',
    fontSize: 16,
  },
  lastMsg: {
    color: '#64748b',
    fontSize: 13,
    marginTop: 2,
  },
  timeAgo: {
    color: '#64748b',
    fontSize: 12,
    marginBottom: 2,
  },
  unreadBadge: {
    backgroundColor: '#3b82f6',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  unreadBadgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '700',
  },
});
