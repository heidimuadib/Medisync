import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Users, CalendarCheck, CheckCircle } from 'lucide-react-native';

type Props = {
  queueLength: number;
  arrivedCount: number;
};

export default function QuickStatsBlock({
  queueLength,
  arrivedCount,
}: Props) {
  const statItems = [
    {
      label: 'In Queue',
      value: queueLength,
      icon: Users,
      color: '#8b5cf6',
      bg: '#f5f3ff',
    },
    {
      label: 'Arrived-(related in queue)',
      value: arrivedCount,
      icon: CalendarCheck,
      color: '#10b981',
      bg: '#ecfdf5',
    },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.grid}>
        {statItems.map((item) => (
          <View key={item.label} style={styles.statCard}>
            <View style={[styles.iconWrap, { backgroundColor: item.bg }]}>  
              <item.icon size={18} {...({ color: item.color } as any)} />
            </View>
            <Text style={[styles.statValue, { color: item.color }]}>{item.value}</Text>
            <Text style={styles.statLabel}>{item.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 20,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 12,
  },
  grid: {
    flexDirection: 'row',
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 8,
    alignItems: 'center',
    shadowColor: '#64748b',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    textAlign: 'center',
  },
});
