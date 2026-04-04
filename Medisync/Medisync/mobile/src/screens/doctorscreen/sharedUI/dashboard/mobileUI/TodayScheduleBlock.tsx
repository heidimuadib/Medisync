import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Calendar, CheckCircle, Clock } from 'lucide-react-native';

type Props = { total: number; filled: number; available: number };

export default function TodayScheduleBlock({ total, filled, available }: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleWrap}>
          <Calendar size={16} {...({ color: '#6366f1' } as any)} />
          <Text style={styles.title}>TODAY'S SCHEDULE</Text>
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.statsGrid}>
          <View style={[styles.statItem, { backgroundColor: '#f5f3ff' }]}>
            <Text style={[styles.statValue, { color: '#6d28d9' }]}>{total}</Text>
            <Text style={styles.statLabel}>Sched</Text>
          </View>
          <View style={[styles.statItem, { backgroundColor: '#f0fdf4' }]}>
            <Text style={[styles.statValue, { color: '#15803d' }]}>{filled}</Text>
            <Text style={styles.statLabel}>Done</Text>
          </View>
          <View style={[styles.statItem, { backgroundColor: '#fff7ed' }]}>
            <Text style={[styles.statValue, { color: '#b45309' }]}>{available}</Text>
            <Text style={styles.statLabel}>Rem</Text>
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
    borderRadius: 24, 
    marginHorizontal: 20, 
    marginBottom: 16,
    shadowColor: '#64748b',
    shadowOpacity: 0.1,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  titleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1e293b',
    letterSpacing: 0.5,
  },
  content: {
    width: '100%',
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  statItem: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 4,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 2,
  },
});
