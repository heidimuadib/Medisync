import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Sun, Moon, CloudSun } from 'lucide-react-native';

type Props = { name: string; specialty?: string };

export default function DesktopGreetingBlock({ name, specialty }: Props) {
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
    <View style={styles.wrap}>
      <View style={styles.header}>
        <View>
          <View style={styles.titleRow}>
            <Text style={styles.greet}>{`Good ${part},`}</Text>
            <View style={styles.iconWrapper}>
              <Icon size={24} {...({ color: color } as any)} />
            </View>
          </View>
          <Text style={styles.name}>{name}</Text>
        </View>
        <View style={styles.dateBlock}>
          <Text style={styles.date}>
            {new Date().toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long' })}
          </Text>
        </View>
      </View>
      {specialty ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{specialty}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    padding: 24,
    paddingBottom: 16,
    backgroundColor: '#ffffff',
    marginHorizontal: 24,
    marginTop: 24,
    marginBottom: 8,
    borderRadius: 20,
    shadowColor: '#64748b',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  iconWrapper: {
    marginBottom: 4,
  },
  greet: {
    fontSize: 18,
    color: '#64748b',
    fontWeight: '500',
  },
  name: {
    fontSize: 32,
    fontWeight: '700',
    color: '#0f172a',
    letterSpacing: -0.5,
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
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: '#eff6ff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#dbeafe',
  },
  badgeText: {
    color: '#3b82f6',
    fontSize: 13,
    fontWeight: '600',
  },
});


