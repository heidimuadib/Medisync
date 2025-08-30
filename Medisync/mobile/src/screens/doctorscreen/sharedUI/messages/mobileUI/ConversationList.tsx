import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, Image } from 'react-native';
import type { Patient } from '../../../sharedLogic/messages/useDoctorMessagesData';

type Props = {
  patients: Patient[];
  onSelect: (p: Patient) => void;
  getInitials: (firstName: string, lastName: string) => string;
  formatTime: (ts?: string) => string;
};

export default function ConversationList({ patients, onSelect, getInitials, formatTime }: Props) {
  if (!patients || patients.length === 0) {
    return (
      <View style={styles.empty}> 
        <Text style={styles.emptyTitle}>No conversations yet</Text>
        <Text style={styles.emptySub}>Start a conversation with your patients</Text>
      </View>
    );
  }

  return (
    <View style={styles.section}>
      <Text style={styles.title}>Recent Conversations</Text>
      <FlatList
        data={patients}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.item} onPress={() => onSelect(item)} activeOpacity={0.7}>
            <View style={styles.avatar}>
              {item.profile_picture_url ? (
                <Image source={{ uri: item.profile_picture_url }} style={styles.avatarImage} />
              ) : (
                <Text style={styles.avatarText}>{getInitials(item.first_name, item.last_name)}</Text>
              )}
            </View>
            <View style={styles.details}>
              <View style={styles.row}>
                <Text style={styles.name}>{item.first_name} {item.last_name}</Text>
                <Text style={styles.time}>{formatTime(item.lastMessageTime)}</Text>
              </View>
              <Text style={styles.lastMessage} numberOfLines={1}>{item.lastMessage}</Text>
            </View>
            {item.unreadCount > 0 && (
              <View style={styles.unreadBadge}><Text style={styles.unreadCount}>{item.unreadCount}</Text></View>
            )}
          </TouchableOpacity>
        )}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { flex: 1, backgroundColor: '#ffffff', paddingTop: 16 },
  title: { fontSize: 18, fontWeight: '600', color: '#1e293b', marginBottom: 16, paddingHorizontal: 20 },
  item: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#3b82f6', justifyContent: 'center', alignItems: 'center', marginRight: 16, overflow: 'hidden' },
  avatarText: { color: '#ffffff', fontSize: 18, fontWeight: '600' },
  avatarImage: { width: 48, height: 48, borderRadius: 24 },
  details: { flex: 1 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontSize: 16, fontWeight: '600', color: '#111827' },
  time: { fontSize: 12, color: '#64748b' },
  lastMessage: { fontSize: 14, color: '#64748b', lineHeight: 20 },
  unreadBadge: { backgroundColor: '#ef4444', borderRadius: 10, minWidth: 20, height: 20, justifyContent: 'center', alignItems: 'center', marginLeft: 12 },
  unreadCount: { color: '#ffffff', fontSize: 10, fontWeight: '600' },
  empty: { paddingHorizontal: 20, paddingVertical: 24, alignItems: 'center' },
  emptyTitle: { fontSize: 16, fontWeight: '600', color: '#64748b', marginBottom: 4 },
  emptySub: { fontSize: 14, color: '#94a3b8' },
});


