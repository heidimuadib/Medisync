import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Users, User } from 'lucide-react-native';

type Props = { 
  arrivedCount: number;
  cancelledCount: number;
  finishedCount: number;
  nextPatientName?: string 
};

export default function QueueOverviewBlock({ arrivedCount, cancelledCount, finishedCount, nextPatientName }: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleWrap}>
          <Users size={16} {...({ color: '#8b5cf6' } as any)} />
          <Text style={styles.title}>QUEUE STATUS</Text>
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.statsGrid}>
          <View style={[styles.statItem, { backgroundColor: '#eff6ff' }]}>
            <Text style={[styles.statValue, { color: '#2563eb' }]}>{arrivedCount}</Text>
            <Text style={styles.statLabel}>Arrived</Text>
          </View>
          <View style={[styles.statItem, { backgroundColor: '#fef2f2' }]}>
            <Text style={[styles.statValue, { color: '#dc2626' }]}>{cancelledCount}</Text>
            <Text style={styles.statLabel}>Cancel</Text>
          </View>
          <View style={[styles.statItem, { backgroundColor: '#f0fdf4' }]}>
            <Text style={[styles.statValue, { color: '#16a34a' }]}>{finishedCount}</Text>
            <Text style={styles.statLabel}>Finish</Text>
          </View>
        </View>
        <Text style={styles.quote}></Text>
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
    color: '#0f172a',
    letterSpacing: 0.5,
  },
  content: {
    width: '100%',
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  statItem: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 4,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    fontSize: 20,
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
  quote: {
    fontSize: 10,
    fontStyle: 'italic',
    color: '#94a3b8',
    textAlign: 'center',
    marginTop: 4,
  },
});
