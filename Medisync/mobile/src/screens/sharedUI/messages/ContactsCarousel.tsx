import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList } from 'react-native';

export type Contact = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  unreadCount?: number;
  type?: 'PATIENT' | 'DOCTOR' | 'STAFF';
};

type Props = {
  contacts: Contact[];
  onSelect: (c: Contact) => void;
  getInitials: (firstName: string, lastName: string) => string;
  title?: string;
};

export default function ContactsCarousel({ contacts, onSelect, getInitials, title = 'Contacts' }: Props) {
  return (
    <View style={styles.section}>
      <Text style={styles.title}>{title}</Text>
      <FlatList
        data={contacts}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.carousel}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.card} onPress={() => onSelect(item)} activeOpacity={0.7}>
            <View style={styles.avatarContainer}>
              <Text style={styles.avatarText}>{getInitials(item.first_name, item.last_name)}</Text>
              {!!item.unreadCount && item.unreadCount > 0 && (
                <View style={styles.unreadBadge}><Text style={styles.unreadCount}>{item.unreadCount}</Text></View>
              )}
            </View>
            <Text style={styles.name} numberOfLines={1}>{item.first_name} {item.last_name}</Text>
            <Text style={styles.email} numberOfLines={1}>{item.email}</Text>
            {item.type && (
              <Text style={styles.typeBadge} numberOfLines={1}>{item.type === 'DOCTOR' ? 'Doctor' : 'Patient'}</Text>
            )}
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { backgroundColor: '#ffffff', paddingVertical: 16 },
  title: { fontSize: 18, fontWeight: '600', color: '#1e293b', marginBottom: 16, paddingHorizontal: 20 },
  carousel: { paddingHorizontal: 20 },
  card: { alignItems: 'center', marginRight: 16, padding: 16, backgroundColor: '#f8fafc', borderRadius: 16, borderWidth: 1, borderColor: '#e2e8f0', minWidth: 120, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 },
  avatarContainer: { position: 'relative', marginBottom: 8, width: 56, height: 56, borderRadius: 28, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: '#3b82f6' },
  avatarText: { color: '#ffffff', fontSize: 18, fontWeight: '600', textAlign: 'center', lineHeight: 56 },
  unreadBadge: { position: 'absolute', top: -4, right: -4, backgroundColor: '#ef4444', borderRadius: 10, minWidth: 20, height: 20, justifyContent: 'center', alignItems: 'center' },
  unreadCount: { color: '#ffffff', fontSize: 10, fontWeight: '600' },
  name: { fontSize: 14, fontWeight: '600', color: '#1e293b', textAlign: 'center', marginBottom: 2 },
  email: { fontSize: 12, color: '#64748b', textAlign: 'center', marginBottom: 4 },
  typeBadge: { fontSize: 11, color: '#0f172a', backgroundColor: '#e2e8f0', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
});


