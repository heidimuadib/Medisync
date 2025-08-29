import React from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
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
                <Text style={styles.avatarText}>
                  {item.first_name.charAt(0)}{item.last_name.charAt(0)}
                </Text>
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
  section: { backgroundColor: '#ffffff', paddingVertical: 16, marginBottom: 8 },
  title: { fontSize: 18, fontWeight: '600', color: '#1e293b', marginBottom: 16, paddingHorizontal: 20 },
  carousel: { paddingHorizontal: 20 },
  card: { alignItems: 'center', marginRight: 16, width: 80 },
  avatarWrap: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#3b82f6', justifyContent: 'center', alignItems: 'center', marginBottom: 8, position: 'relative' },
  avatarText: { color: '#ffffff', fontSize: 18, fontWeight: '700' },
  unreadBadge: { position: 'absolute', top: -2, right: -2, backgroundColor: '#ef4444', borderRadius: 10, minWidth: 20, height: 20, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#ffffff' },
  unreadCount: { color: '#ffffff', fontSize: 10, fontWeight: '700' },
  onlineIndicator: { position: 'absolute', bottom: 2, right: 2, width: 12, height: 12, borderRadius: 6, backgroundColor: '#10b981', borderWidth: 2, borderColor: '#ffffff' },
  name: { fontSize: 12, fontWeight: '600', color: '#1e293b', textAlign: 'center', marginBottom: 2 },
  spec: { fontSize: 10, color: '#64748b', textAlign: 'center' },
  emptyWrap: { paddingHorizontal: 20, alignItems: 'center', marginTop: 20, paddingBottom: 20 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyText: { fontSize: 16, fontWeight: '600', color: '#64748b', marginBottom: 4, textAlign: 'center' },
  emptySub: { fontSize: 14, color: '#94a3b8', textAlign: 'center', marginBottom: 16 },
  retryBtn: { backgroundColor: '#3b82f6', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20 },
  retryText: { color: '#ffffff', fontSize: 14, fontWeight: '600' },
});
