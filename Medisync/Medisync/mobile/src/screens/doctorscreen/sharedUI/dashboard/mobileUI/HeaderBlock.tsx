import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Sun, Moon, CloudSun } from 'lucide-react-native';

type Props = {
  onPressProfile: () => void;
  userName?: string;
};

export default function HeaderBlock({ onPressProfile, userName }: Props) {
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
                <Icon size={18} {...({ color: color } as any)} />
              </View>
            </View>
            <Text style={styles.userName}>{displayName}</Text>
          </View>
        </TouchableOpacity>

        <View style={styles.dateBlock}>
          <Text style={styles.dateText}>{dateStr}</Text>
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
    color: '#1e293b',
    letterSpacing: -0.5,
  },
  dateBlock: {
     backgroundColor: '#ffffff',
     paddingHorizontal: 12,
     paddingVertical: 6,
     borderRadius: 100,
     borderWidth: 1,
     borderColor: '#e2e8f0',
     shadowColor: '#000',
     shadowOpacity: 0.05,
     shadowRadius: 4,
     shadowOffset: { width: 0, height: 2 },
     elevation: 2,
  },
  dateText: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '700',
    letterSpacing: 0.3,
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
