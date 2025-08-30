import React from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Image } from 'react-native';
import type { DoctorSummary } from './types.ts';

type Props = {
  doctors: DoctorSummary[];
  onSelect: (doctor: DoctorSummary) => void;
  onRetry?: () => void;
};

export default function DoctorCarousel({ doctors, onSelect, onRetry }: Props) {
  return (
    <View style={styles.section}>
      <Text style={styles.title}>Available Doctors</Text>
      {doctors.length > 0 ? (
        <FlatList
          data={doctors}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.carousel}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.card} onPress={() => onSelect(item)} activeOpacity={0.7}>
              <View style={styles.avatarWrap}>
                {item.profile_picture_url ? (
                  <Image source={{ uri: item.profile_picture_url }} style={styles.avatarImage} />
                ) : (
                  <Text style={styles.avatarText}>
                    {item.first_name.charAt(0)}{item.last_name.charAt(0)}
                  </Text>
                )}
                {item.unreadCount > 0 && (
                  <View style={styles.unreadBadge}><Text style={styles.unreadCount}>{item.unreadCount}</Text></View>
                )}
                {item.isOnline && <View style={styles.onlineIndicator} />}
              </View>
              <Text style={styles.name} numberOfLines={1}>Dr. {item.first_name} {item.last_name}</Text>
              <Text style={styles.spec} numberOfLines={1}>{item.specialization}</Text>
            </TouchableOpacity>
          )}
          keyExtractor={(item) => item.id}
        />
      ) : (
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyIcon}>👨‍⚕️</Text>
          <Text style={styles.emptyText}>No doctors available</Text>
          <Text style={styles.emptySub}>Check back later</Text>
          {onRetry ? (
            <TouchableOpacity style={styles.retryBtn} onPress={onRetry}>
              <Text style={styles.retryText}>Retry Connection</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { backgroundColor: '#ffffff', paddingTop: 16 },
  title: { fontSize: 18, fontWeight: '600', color: '#1e293b', marginBottom: 12, paddingHorizontal: 20 },
  carousel: { paddingHorizontal: 16, paddingBottom: 12 },
  card: { width: 120, alignItems: 'center', paddingVertical: 12, marginRight: 12, borderRadius: 12, backgroundColor: '#f8fafc' },
  avatarWrap: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#e5e7eb', alignItems: 'center', justifyContent: 'center', marginBottom: 8, position: 'relative', overflow: 'hidden' },
  avatarText: { fontSize: 20, fontWeight: '700', color: '#1f2937' },
  avatarImage: { width: 64, height: 64, borderRadius: 32 },
  unreadBadge: { position: 'absolute', top: -4, right: -4, backgroundColor: '#ef4444', borderRadius: 12, paddingHorizontal: 6, paddingVertical: 2 },
  unreadCount: { color: '#ffffff', fontSize: 12, fontWeight: '700' },
  onlineIndicator: { position: 'absolute', bottom: 2, right: 2, width: 10, height: 10, borderRadius: 5, backgroundColor: '#22c55e', borderWidth: 2, borderColor: '#fff' },
  name: { fontSize: 14, fontWeight: '600', color: '#111827' },
  spec: { fontSize: 10, color: '#64748b', textAlign: 'center' },
  emptyWrap: { paddingHorizontal: 20, alignItems: 'center', marginTop: 20, paddingBottom: 20 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyText: { fontSize: 16, fontWeight: '600', color: '#64748b', marginBottom: 4, textAlign: 'center' },
  emptySub: { fontSize: 14, color: '#94a3b8', textAlign: 'center', marginBottom: 16 },
  retryBtn: { backgroundColor: '#3b82f6', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20 },
  retryText: { color: '#ffffff', fontSize: 14, fontWeight: '600' },
});
