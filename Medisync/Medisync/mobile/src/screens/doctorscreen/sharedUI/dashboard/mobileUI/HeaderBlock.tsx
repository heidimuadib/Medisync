import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bell, Sun, Moon, CloudSun } from 'lucide-react-native';

type Props = {
  onPressProfile: () => void;
  onPressNotifications?: () => void;
  notificationsCount?: number;
  userName?: string;
};

export default function HeaderBlock({ onPressProfile, onPressNotifications, notificationsCount = 0, userName }: Props) {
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
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity
          style={[styles.profileContainer, Platform.OS === 'web' && { cursor: 'pointer' } as any]}
          onPress={onPressProfile}
          activeOpacity={0.8}
        >
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
          <View style={styles.nameContainer}>
            <View style={styles.titleRow}>
              <Text style={styles.greet}>{`Good ${part},`}</Text>
              <View style={styles.iconWrapper}>
                <Icon size={18} {...({ color } as any)} />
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
            <Bell size={20} {...({ color: '#64748b' } as any)} />
            {notificationsCount > 0 ? (
              <View style={styles.badge}><Text style={styles.badgeText}>{notificationsCount}</Text></View>
            ) : null}
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: '#F0F4F8',
  },
  header: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: '#F0F4F8', 
  },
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
    backgroundColor: '#fff7ed',
    padding: 4,
    borderRadius: 10,
  },
  greet: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '600',
  },
  userName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.5,
  },
  actions: { flexDirection: 'row', alignItems: 'center' },
  iconBtn: { 
    position: 'relative',
    padding: 8,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    shadowColor: '#64748b',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  badge: { 
    position: 'absolute', 
    top: -2, 
    right: -2, 
    backgroundColor: '#ef4444', 
    minWidth: 18, 
    height: 18, 
    borderRadius: 9, 
    alignItems: 'center', 
    justifyContent: 'center', 
    borderWidth: 2,
    borderColor: '#F0F4F8',
  },
  badgeText: { 
    color: '#ffffff', 
    fontSize: 10, 
    fontWeight: '700' 
  },
  avatar: { 
    width: 40, 
    height: 40, 
    borderRadius: 14, 
    backgroundColor: '#3b82f6', 
    alignItems: 'center', 
    justifyContent: 'center',
    shadowColor: '#3b82f6',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  avatarText: { 
    color: '#ffffff', 
    fontWeight: '700', 
    fontSize: 13 
  },
});
