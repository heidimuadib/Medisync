import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type Props = {
  onPressProfile: () => void;
  onPressNotifications?: () => void;
  notificationsCount?: number;
};

export default function HeaderBlock({ onPressProfile, onPressNotifications, notificationsCount = 0 }: Props) {
  return (
    <SafeAreaView style={styles.safeArea}>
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: '#ffffff',
  },
  header: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    padding: 12, 
    backgroundColor: '#ffffff', 
    borderBottomWidth: 1, 
    borderBottomColor: '#e2e8f0',
    marginTop: 4, // Further reduced top margin for optimal positioning
  },
  logo: { fontSize: 18, fontWeight: '800', color: '#0f172a' },
  right: { flexDirection: 'row', alignItems: 'center' },
  iconBtn: { position: 'relative', marginRight: 8 },
  icon: { fontSize: 16 },
  badge: { position: 'absolute', top: -6, right: -6, backgroundColor: '#ef4444', minWidth: 14, height: 14, borderRadius: 7, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  badgeText: { color: '#ffffff', fontSize: 9, fontWeight: '700' },
  avatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#3b82f6', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#ffffff', fontWeight: '700', fontSize: 12 },
});
