import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Activity, Users, CircleDot } from 'lucide-react-native';

type Props = { activePatients: number; recentActivity: string[] };

export default function PatientStatsBlock({ activePatients, recentActivity }: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Activity size={18} {...({ color: '#10b981' } as any)} />
        <Text style={styles.title}>Patient Stats</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.mainStat}>
          <View style={styles.statRow}>
            <Text style={styles.statValue}>{activePatients}</Text>
            <View style={styles.badge}>
              <Users size={10} {...({ color: '#16a34a' } as any)} />
              <Text style={styles.badgeText}>Active</Text>
            </View>
          </View>
          <Text style={styles.statLabel}>Total Patients</Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.activityList}>
          <Text style={styles.activityTitle}>Recent Activity</Text>
          {recentActivity.length > 0 ? (
            recentActivity.map((a, i) => (
              <View key={i} style={styles.activityItem}>
                <CircleDot size={8} {...({ color: '#94a3b8' } as any)} />
                <Text style={styles.activityText} numberOfLines={1}>{a}</Text>
              </View>
            ))
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>No recent activity</Text>
            </View>
          )}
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
  content: {
    flex: 1,
  },
  mainStat: {
    marginBottom: 12,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0f172a',
  },
  statLabel: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '500',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#f0fdf4',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#dcfce7',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#16a34a',
  },
  divider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginBottom: 12,
  },
  activityList: {
    flex: 1,
  },
  activityTitle: {
    fontSize: 10,
    textTransform: 'uppercase',
    color: '#94a3b8',
    letterSpacing: 0.5,
    marginBottom: 6,
    fontWeight: '600',
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  activityText: {
    fontSize: 12,
    color: '#334155',
    flex: 1,
  },
  emptyState: {
    paddingVertical: 6,
  },
  emptyText: {
    color: '#94a3b8',
    fontSize: 12,
    fontStyle: 'italic',
  },
});
