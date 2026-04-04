import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Sun, Moon, CloudSun } from 'lucide-react-native';

type Props = {
  onPressProfile: () => void;
  userName?: string;
};

export default function DesktopHeaderBlock({ onPressProfile, userName }: Props) {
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

  const dateStr = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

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

      <View style={styles.dateBlock}>
        <Text style={styles.date}>{dateStr}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    padding: 20, 
    backgroundColor: '#ffffff', 
    borderBottomWidth: 1, 
    borderBottomColor: '#e2e8f0' 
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
  dateBlock: {
    backgroundColor: '#f8fafc',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 100,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  date: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
  avatar: { 
    width: 40, 
    height: 40, 
    borderRadius: 20, 
    backgroundColor: '#3b82f6', 
    alignItems: 'center', 
    justifyContent: 'center' 
  },
  avatarText: { 
    color: '#ffffff', 
    fontWeight: '700' 
  },
});
