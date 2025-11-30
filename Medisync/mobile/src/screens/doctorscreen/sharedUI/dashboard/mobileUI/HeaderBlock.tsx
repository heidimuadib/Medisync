import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bell } from 'lucide-react-native';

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
            <Bell size={20} {...({ color: '#64748b' } as any)} />
            {notificationsCount > 0 ? (
              <View style={styles.badge}><Text style={styles.badgeText}>{notificationsCount}</Text></View>
            ) : null}
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.avatar, Platform.OS === 'web' && { cursor: 'pointer' } as any]}
            onPress={onPressProfile}
            activeOpacity={0.8}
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
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff', 
    borderBottomWidth: 1, 
    borderBottomColor: '#f1f5f9',
  },
  logo: { 
    fontSize: 20, 
    fontWeight: '800', 
    color: '#0f172a',
    letterSpacing: -0.5
  },
  right: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBtn: { 
    position: 'relative',
    padding: 4,
  },
  badge: { 
    position: 'absolute', 
    top: 0, 
    right: 0, 
    backgroundColor: '#ef4444', 
    minWidth: 16, 
    height: 16, 
    borderRadius: 8, 
    alignItems: 'center', 
    justifyContent: 'center', 
    borderWidth: 1.5,
    borderColor: '#ffffff',
  },
  badgeText: { 
    color: '#ffffff', 
    fontSize: 9, 
    fontWeight: '700' 
  },
  avatar: { 
    width: 32, 
    height: 32, 
    borderRadius: 16, 
    backgroundColor: '#eff6ff', 
    alignItems: 'center', 
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#dbeafe',
  },
  avatarText: { 
    color: '#3b82f6', 
    fontWeight: '700', 
    fontSize: 12 
  },
});
