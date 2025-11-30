import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Sun, Moon, CloudSun } from 'lucide-react-native';

type Props = { name: string; specialty?: string };

export default function GreetingBlock({ name, specialty }: Props) {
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
              <Icon size={20} {...({ color: color } as any)} />
            </View>
          </View>
          <Text style={styles.name}>{name}</Text>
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
    padding: 16,
    paddingTop: 20,
    paddingBottom: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  iconWrapper: {
    marginBottom: 2,
  },
  greet: { 
    fontSize: 16, 
    color: '#64748b',
    fontWeight: '500',
  },
  name: { 
    fontSize: 24, 
    fontWeight: '700', 
    color: '#0f172a',
    letterSpacing: -0.5,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: '#eff6ff',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#dbeafe',
  },
  badgeText: {
    color: '#3b82f6',
    fontSize: 12,
    fontWeight: '600',
  },
});
