import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Users, CalendarCheck, CheckCircle } from 'lucide-react-native';

type Props = {
  queueLength: number;
  approvedAppointments: number;
  completedAppointments: number;
};

export default function DesktopQuickStatsBlock({
  queueLength,
  approvedAppointments,
  completedAppointments,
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
      label: 'Approved',
      value: approvedAppointments,
      icon: CalendarCheck,
      color: '#10b981',
      bg: '#ecfdf5',
    },
    {
      label: 'Completed',
      value: completedAppointments,
      icon: CheckCircle,
      color: '#3b82f6',
      bg: '#eff6ff',
    },
  ];

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>Quick Stats</Text>
      <View style={styles.grid}>
        {statItems.map((item) => (
          <View key={item.label} style={styles.statCard}>
            <View style={[styles.iconWrap, { backgroundColor: item.bg }]}>
              <item.icon size={20} {...({ color: item.color } as any)} />
            </View>
            <View style={styles.textGroup}>
              <Text style={[styles.statValue, { color: item.color }]}>{item.value}</Text>
              <Text style={styles.statLabel}>{item.label}</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0f172a',
    marginBottom: 12,
  },
  grid: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 16,
    gap: 14,
    shadowColor: '#64748b',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textGroup: {
    flex: 1,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    lineHeight: 28,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748b',
  },
});
