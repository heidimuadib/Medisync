import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, Image } from 'react-native';
import type { Patient } from '../../../sharedLogic/messages/useDoctorMessagesData';

type Props = {
  patients: Patient[];
  onSelect: (p: Patient) => void;
  getInitials: (firstName: string, lastName: string) => string;
};

export default function PatientsCarousel({ patients, onSelect, getInitials }: Props) {
  return (
    <View style={styles.section}>
      <Text style={styles.title}>All Patients</Text>
      <FlatList
        data={patients}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.carousel}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.card} onPress={() => onSelect(item)} activeOpacity={0.7}>
            <View style={styles.avatarContainer}>
              {item.profile_picture_url ? (
                <Image source={{ uri: item.profile_picture_url }} style={styles.avatarImage} />
              ) : (
                <Text style={styles.avatarText}>{getInitials(item.first_name, item.last_name)}</Text>
              )}
              {item.unreadCount > 0 && (
                <View style={styles.unreadBadge}><Text style={styles.unreadCount}>{item.unreadCount}</Text></View>
              )}
            </View>
            <Text style={styles.name} numberOfLines={1}>{item.first_name} {item.last_name}</Text>
            <Text style={styles.email} numberOfLines={1}>{item.email}</Text>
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
  card: { alignItems: 'center', marginRight: 16, padding: 16, backgroundColor: '#f8fafc', borderRadius: 16, borderWidth: 1, borderColor: '#e2e8f0', minWidth: 100, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 },
  avatarContainer: { position: 'relative', marginBottom: 8, width: 48, height: 48, borderRadius: 24, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: '#3b82f6' },
  avatarText: { color: '#ffffff', fontSize: 18, fontWeight: '600', textAlign: 'center', lineHeight: 48 },
  avatarImage: { width: 48, height: 48, borderRadius: 24 },
  unreadBadge: { position: 'absolute', top: -4, right: -4, backgroundColor: '#ef4444', borderRadius: 10, minWidth: 20, height: 20, justifyContent: 'center', alignItems: 'center' },
  unreadCount: { color: '#ffffff', fontSize: 10, fontWeight: '600' },
  name: { fontSize: 14, fontWeight: '600', color: '#1e293b', textAlign: 'center', marginBottom: 4 },
  email: { fontSize: 12, color: '#64748b', textAlign: 'center' },
});


