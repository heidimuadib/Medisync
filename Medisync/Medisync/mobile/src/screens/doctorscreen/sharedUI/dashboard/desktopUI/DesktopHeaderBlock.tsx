import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Bell, Sun, Moon, CloudSun } from 'lucide-react-native';

type Props = {
  onPressProfile: () => void;
  onPressNotifications?: () => void;
  notificationsCount?: number;
};

export default function DesktopHeaderBlock({ onPressProfile, onPressNotifications, notificationsCount = 0, userName }: Props & { userName?: string }) {
  const displayName = (userName && userName.trim().length > 0) ? userName : 'Doctor';
  const initial = displayName.charAt(0).toUpperCase();

  const hour = new Date().getHours();
  let part = 'Morning';
  let Icon = Sun;
  let color = '#f59e0b';

  if (hour >= 12 && hour < 17) {
    part = 'Afternoon';
    Icon = CloudSun;
    color = '#f97316';
  } else if (hour >= 17) {
    part = 'Evening';
    Icon = Moon;
    color = '#6366f1';
  }

  return (
    <View style={styles.header}>
      <TouchableOpacity
        style={[styles.profileContainer, Platform.OS === 'web' && { cursor: 'pointer' } as any]}
        onPress={onPressProfile}
        activeOpacity={0.9}
      >
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initial}</Text>
        </View>
        <View style={styles.nameContainer}>
          <View style={styles.titleRow}>
            <Text style={styles.greet}>{`Good ${part},`}</Text>
            <View style={styles.iconWrapper}>
              <Icon size={18} {...({ color: color } as any)} />
            </View>
          </View>
          <Text style={styles.userName}>{displayName}</Text>
        </View>
      </TouchableOpacity>
      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.iconBtn, Platform.OS === 'web' && { cursor: 'pointer' } as any]}
          onPress={onPressNotifications}
        >
          <Bell size={18} {...({ color: '#64748b' } as any)} />
          {notificationsCount > 0 ? (
            <View style={styles.badge}><Text style={styles.badgeText}>{notificationsCount}</Text></View>
          ) : null}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, backgroundColor: '#ffffff', borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  profileContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  nameContainer: {
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  iconWrapper: {
    marginLeft: 2,
  },
  greet: {
    fontSize: 14,
    color: '#64748b',
    fontWeight: '600',
  },
  userName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
  },
  actions: { flexDirection: 'row', alignItems: 'center' },
  iconBtn: { position: 'relative', marginLeft: 16 },
  badge: { position: 'absolute', top: -6, right: -6, backgroundColor: '#ef4444', minWidth: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  badgeText: { color: '#ffffff', fontSize: 10, fontWeight: '700' },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#3b82f6', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#ffffff', fontWeight: '700' },
});


