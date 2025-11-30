import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Activity, Users, CircleDot } from 'lucide-react-native';

type Props = { activePatients: number; recentActivity: string[] };

export default function DesktopPatientStatsBlock({ activePatients, recentActivity }: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Activity size={20} {...({ color: '#10b981' } as any)} />
        <Text style={styles.title}>Patient Stats</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.mainStat}>
          <View style={styles.statRow}>
            <Text style={styles.statValue}>{activePatients}</Text>
            <View style={styles.badge}>
              <Users size={12} {...({ color: '#16a34a' } as any)} />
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
                <CircleDot size={10} {...({ color: '#94a3b8' } as any)} />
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
  content: {
    flex: 1,
  },
  mainStat: {
    marginBottom: 16,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 32,
    fontWeight: '700',
    color: '#0f172a',
  },
  statLabel: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#f0fdf4',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#dcfce7',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#16a34a',
  },
  divider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginBottom: 16,
  },
  activityList: {
    flex: 1,
  },
  activityTitle: {
    fontSize: 11,
    textTransform: 'uppercase',
    color: '#94a3b8',
    letterSpacing: 0.5,
    marginBottom: 8,
    fontWeight: '600',
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  activityText: {
    fontSize: 13,
    color: '#334155',
    flex: 1,
  },
  emptyState: {
    paddingVertical: 8,
  },
  emptyText: {
    color: '#94a3b8',
    fontSize: 13,
    fontStyle: 'italic',
  },
});


