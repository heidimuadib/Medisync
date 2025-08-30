import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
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
              {doctor.profile_picture_url ? (
                <Image source={{ uri: doctor.profile_picture_url }} style={styles.avatarImage} />
              ) : (
                <Text style={styles.avatarText}>
                  {doctor.first_name.charAt(0)}{doctor.last_name.charAt(0)}
                </Text>
              )}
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
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#e5e7eb', alignItems: 'center', justifyContent: 'center', marginRight: 12, position: 'relative', overflow: 'hidden' },
  avatarText: { fontSize: 16, fontWeight: '700', color: '#1f2937' },
  avatarImage: { width: 48, height: 48, borderRadius: 24 },
  details: { flex: 1 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontSize: 16, fontWeight: '600', color: '#111827' },
  time: { fontSize: 12, color: '#64748b' },
  lastMessage: { fontSize: 14, color: '#374151', marginTop: 4 },
  noMessage: { fontSize: 14, color: '#9ca3af', marginTop: 4 },
  empty: { paddingHorizontal: 20, paddingVertical: 24, alignItems: 'center' },
  emptyText: { fontSize: 16, fontWeight: '600', color: '#64748b', marginBottom: 4 },
  emptySub: { fontSize: 14, color: '#94a3b8' },
  unreadBadge: { position: 'absolute', top: -4, right: -4, backgroundColor: '#ef4444', borderRadius: 12, paddingHorizontal: 6, paddingVertical: 2 },
  unreadCount: { color: '#ffffff', fontSize: 12, fontWeight: '700' },
});
