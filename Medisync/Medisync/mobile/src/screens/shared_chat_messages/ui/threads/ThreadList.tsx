import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, FlatList } from 'react-native';
import type { Thread } from '../../types/thread.types';

interface Props {
  threads: Thread[];
  selectedThread?: Thread | null;
  onSelect: (thread: Thread) => void;
  formatTimeAgo: (iso?: string) => string;
}

export default function ThreadList({ threads, selectedThread, onSelect, formatTimeAgo }: Props) {
  return (
    <View style={styles.container}>
      <FlatList
        data={threads}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity
            onPress={() => onSelect(item)}
            style={[styles.threadRow, selectedThread?.id === item.id && styles.selectedRow]}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.threadTitle}>{item.participants.join(', ')}</Text>
              <Text style={styles.threadLastMsg}>{item.lastMessage || 'No messages yet'}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.timeAgo}>{formatTimeAgo(item.lastMessageTime)}</Text>
              {item.unreadCount && item.unreadCount > 0 ? (
                <View style={styles.unreadBadge}><Text style={styles.unreadBadgeText}>{item.unreadCount}</Text></View>
              ) : null}
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    margin: 8,
    padding: 8,
  },
  threadRow: {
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
  threadTitle: {
    color: '#0f172a',
    fontWeight: '700',
    fontSize: 16,
  },
  threadLastMsg: {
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
