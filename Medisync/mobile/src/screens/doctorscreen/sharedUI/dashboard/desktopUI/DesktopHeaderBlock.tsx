import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';

type Props = {
  onPressProfile: () => void;
  onPressNotifications?: () => void;
  notificationsCount?: number;
};

export default function DesktopHeaderBlock({ onPressProfile, onPressNotifications, notificationsCount = 0 }: Props) {
  return (
    <View style={styles.header}>
      <Text style={styles.logo}>MediSync</Text>
      <View style={styles.right}>
        <TouchableOpacity
          style={[styles.iconBtn, Platform.OS === 'web' && { cursor: 'pointer' } as any]}
          onPress={onPressNotifications}
        >
          <Text style={styles.icon}>🔔</Text>
          {notificationsCount > 0 ? (
            <View style={styles.badge}><Text style={styles.badgeText}>{notificationsCount}</Text></View>
          ) : null}
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.avatar, Platform.OS === 'web' && { cursor: 'pointer' } as any]}
          onPress={onPressProfile}
          activeOpacity={1.0}
        >
          <Text style={styles.avatarText}>DR</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, backgroundColor: '#ffffff', borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  logo: { fontSize: 22, fontWeight: '800', color: '#0f172a' },
  right: { flexDirection: 'row', alignItems: 'center' },
  iconBtn: { position: 'relative', marginRight: 16 },
  icon: { fontSize: 18 },
  badge: { position: 'absolute', top: -6, right: -6, backgroundColor: '#ef4444', minWidth: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  badgeText: { color: '#ffffff', fontSize: 10, fontWeight: '700' },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#3b82f6', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#ffffff', fontWeight: '700' },
});


