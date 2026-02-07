import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Calendar, CheckCircle, Clock } from 'lucide-react-native';

type Props = { total: number; filled: number; available: number };

export default function TodayScheduleBlock({ total, filled, available }: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Calendar size={18} {...({ color: '#2563eb' } as any)} />
        <Text style={styles.title}>Today's Schedule</Text>
      </View>
      
      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{total}</Text>
          <Text style={styles.statLabel}>Scheduled</Text>
          <View style={[styles.indicator, { backgroundColor: '#eff6ff' }]}>
            <Calendar size={12} {...({ color: '#3b82f6' } as any)} />
          </View>
        </View>

        <View style={styles.statDivider} />

        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: '#16a34a' }]}>{filled}</Text>
          <Text style={styles.statLabel}>Completed</Text>
          <View style={[styles.indicator, { backgroundColor: '#f0fdf4' }]}>
            <CheckCircle size={12} {...({ color: '#22c55e' } as any)} />
          </View>
        </View>

        <View style={styles.statDivider} />

        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: '#ea580c' }]}>{available}</Text>
          <Text style={styles.statLabel}>Remaining</Text>
          <View style={[styles.indicator, { backgroundColor: '#fff7ed' }]}>
            <Clock size={12} {...({ color: '#f97316' } as any)} />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { 
    backgroundColor: '#ffffff', 
    padding: 20, 
    borderRadius: 20, 
    marginHorizontal: 20, 
    marginBottom: 16,
    shadowColor: '#64748b',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 10,
  },
  title: { 
    fontWeight: '700', 
    fontSize: 16,
    color: '#0f172a' 
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    padding: 16,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  statLabel: { 
    fontSize: 11, 
    color: '#64748b',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statValue: { 
    fontSize: 24, 
    fontWeight: '800', 
    color: '#0f172a',
  },
  indicator: {
    padding: 6,
    borderRadius: 10,
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: '#e2e8f0',
  },
});
