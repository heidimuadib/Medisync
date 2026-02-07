import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Calendar, CheckCircle, Clock } from 'lucide-react-native';

type Props = { total: number; filled: number; available: number };

export default function DesktopTodayScheduleBlock({ total, filled, available }: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Calendar size={20} {...({ color: '#2563eb' } as any)} />
        <Text style={styles.title}>Today's Schedule</Text>
      </View>
      
      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Scheduled</Text>
          <Text style={styles.statValue}>{total}</Text>
          <View style={[styles.indicator, { backgroundColor: '#eff6ff' }]}>
            <Calendar size={14} {...({ color: '#3b82f6' } as any)} />
          </View>
        </View>

        <View style={styles.statDivider} />

        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Completed</Text>
          <Text style={[styles.statValue, { color: '#16a34a' }]}>{filled}</Text>
          <View style={[styles.indicator, { backgroundColor: '#f0fdf4' }]}>
            <CheckCircle size={14} {...({ color: '#22c55e' } as any)} />
          </View>
        </View>

        <View style={styles.statDivider} />

        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Remaining</Text>
          <Text style={[styles.statValue, { color: '#ea580c' }]}>{available}</Text>
          <View style={[styles.indicator, { backgroundColor: '#fff7ed' }]}>
            <Clock size={14} {...({ color: '#f97316' } as any)} />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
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
    alignItems: 'center',
    marginBottom: 20,
    gap: 10,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0f172a',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  statLabel: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '500',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0f172a',
  },
  indicator: {
    padding: 6,
    borderRadius: 12,
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: '#e2e8f0',
  },
});


