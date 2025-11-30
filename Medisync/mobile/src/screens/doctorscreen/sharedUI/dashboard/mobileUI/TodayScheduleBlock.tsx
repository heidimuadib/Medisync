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
          <Text style={styles.statLabel}>Total</Text>
          <View style={[styles.indicator, { backgroundColor: '#eff6ff' }]}>
            <Calendar size={12} {...({ color: '#3b82f6' } as any)} />
          </View>
        </View>

        <View style={styles.statDivider} />

        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: '#16a34a' }]}>{filled}</Text>
          <Text style={styles.statLabel}>Filled</Text>
          <View style={[styles.indicator, { backgroundColor: '#f0fdf4' }]}>
            <CheckCircle size={12} {...({ color: '#22c55e' } as any)} />
          </View>
        </View>

        <View style={styles.statDivider} />

        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: '#ea580c' }]}>{available}</Text>
          <Text style={styles.statLabel}>Free</Text>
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
    padding: 16, 
    borderRadius: 16, 
    // Flat white aesthetic
    marginHorizontal: 16, 
    marginBottom: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  title: { 
    fontWeight: '700', 
    fontSize: 15,
    color: '#0f172a' 
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  statLabel: { 
    fontSize: 11, 
    color: '#64748b',
    fontWeight: '500',
  },
  statValue: { 
    fontSize: 20, 
    fontWeight: '700', 
    color: '#0f172a',
    marginBottom: 2,
  },
  indicator: {
    padding: 5,
    borderRadius: 10,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: '#e2e8f0',
  },
});
