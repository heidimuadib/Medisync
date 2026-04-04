import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Users, User } from 'lucide-react-native';

type Props = { 
  arrivedCount: number;
  cancelledCount: number;
  finishedCount: number;
  nextPatientName?: string 
};

export default function DesktopQueueOverviewBlock({ arrivedCount, cancelledCount, finishedCount, nextPatientName }: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleWrap}>
          <Users size={18} {...({ color: '#8b5cf6' } as any)} />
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
            <Text style={styles.statLabel}>Cancelled</Text>
          </View>
          <View style={[styles.statItem, { backgroundColor: '#f0fdf4' }]}>
            <Text style={[styles.statValue, { color: '#16a34a' }]}>{finishedCount}</Text>
            <Text style={styles.statLabel}>Finished</Text>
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
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  titleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
    letterSpacing: 0.5,
  },
  quote: {
    fontSize: 11,
    fontStyle: 'italic',
    color: '#64748b',
    flex: 1,
    textAlign: 'right',
    marginLeft: 20,
  },
  content: {
    width: '100%',
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  statItem: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '800',
    lineHeight: 28,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginTop: 4,
  },
});
