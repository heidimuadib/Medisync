import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import type { DoctorSummary, FormatTimeAgo } from './types';

type Props = {
  conversations: DoctorSummary[];
  onSelect: (doctor: DoctorSummary) => void;
  formatTimeAgo: FormatTimeAgo;
};

export default function ConversationList({ conversations, onSelect, formatTimeAgo }: Props) {
  return (
    <View style={styles.section}>
      <Text style={styles.title}>Recent Conversations</Text>
      {conversations.length > 0 ? (
        conversations.map((doctor) => (
          <TouchableOpacity key={doctor.id} style={styles.item} onPress={() => onSelect(doctor)} activeOpacity={0.7}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {doctor.first_name.charAt(0)}{doctor.last_name.charAt(0)}
              </Text>
              {doctor.unreadCount > 0 && (
                <View style={styles.unreadBadge}><Text style={styles.unreadCount}>{doctor.unreadCount}</Text></View>
              )}
            </View>
            <View style={styles.details}>
              <View style={styles.headerRow}>
                <Text style={styles.name}>Dr. {doctor.first_name} {doctor.last_name}</Text>
                {doctor.lastMessageTime ? (
                  <Text style={styles.time}>{formatTimeAgo(doctor.lastMessageTime)}</Text>
                ) : null}
              </View>
              {doctor.lastMessage && doctor.lastMessage !== 'No messages yet' ? (
                <Text style={styles.lastMessage} numberOfLines={1}>{doctor.lastMessage}</Text>
              ) : (
                <Text style={styles.noMessage} numberOfLines={1}>Start a conversation</Text>
              )}
            </View>
          </TouchableOpacity>
        ))
      ) : (
        <View style={styles.empty}> 
          <Text style={styles.emptyText}>No conversations yet</Text>
          <Text style={styles.emptySub}>Start a conversation with your doctor</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { backgroundColor: '#ffffff', paddingTop: 16, flex: 0, marginTop: 8 },
  title: { fontSize: 18, fontWeight: '600', color: '#1e293b', marginBottom: 16, paddingHorizontal: 20 },
  item: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#3b82f6', justifyContent: 'center', alignItems: 'center', marginRight: 16, position: 'relative' },
  avatarText: { color: '#ffffff', fontSize: 16, fontWeight: '700' },
  unreadBadge: { position: 'absolute', top: -2, right: -2, backgroundColor: '#ef4444', borderRadius: 10, minWidth: 20, height: 20, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#ffffff' },
  unreadCount: { color: '#ffffff', fontSize: 10, fontWeight: '700' },
  details: { flex: 1 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  name: { fontSize: 16, fontWeight: '600', color: '#1e293b' },
  time: { fontSize: 12, color: '#64748b' },
  lastMessage: { fontSize: 14, color: '#64748b', lineHeight: 20 },
  noMessage: { fontSize: 14, color: '#94a3b8', fontStyle: 'italic', lineHeight: 20 },
  empty: { paddingHorizontal: 20, paddingVertical: 40, alignItems: 'center' },
  emptyText: { fontSize: 16, fontWeight: '600', color: '#64748b', marginBottom: 4, textAlign: 'center' },
  emptySub: { fontSize: 14, color: '#94a3b8', textAlign: 'center' },
});
