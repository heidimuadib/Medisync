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
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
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
    backgroundColor: '#fff7ed',
    padding: 6,
    borderRadius: 10,
  },
  greet: { 
    fontSize: 15, 
    color: '#64748b',
    fontWeight: '600',
  },
  name: { 
    fontSize: 28, 
    fontWeight: '800', 
    color: '#0f172a',
    letterSpacing: -0.5,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: '#eff6ff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    marginTop: 10,
  },
  badgeText: {
    color: '#3b82f6',
    fontSize: 13,
    fontWeight: '700',
  },
});
