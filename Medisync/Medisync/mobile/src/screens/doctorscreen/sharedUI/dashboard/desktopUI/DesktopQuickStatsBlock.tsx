import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Calendar, CheckCircle, Clock } from 'lucide-react-native';

interface DesktopQuickStatsBlockProps {
  total: number;
  filled: number;
  available: number;
}

const DesktopQuickStatsBlock: React.FC<DesktopQuickStatsBlockProps> = ({
  total,
  filled,
  available,
}) => {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleWrap}>
          <Calendar size={18} {...({ color: '#6366f1' } as any)} />
          <Text style={styles.title}>TODAY'S SCHEDULE</Text>
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statItem, { backgroundColor: '#f5f3ff' }]}>
          <Calendar size={20} {...({ color: '#8b5cf6' } as any)} />
          <View style={styles.statInfo}>
             <Text style={[styles.statValue, { color: '#6d28d9' }]}>{total}</Text>
             <Text style={styles.statLabel}>Scheduled</Text>
          </View>
        </View>

        <View style={[styles.statItem, { backgroundColor: '#f0fdf4' }]}>
          <CheckCircle size={20} {...({ color: '#16a34a' } as any)} />
          <View style={styles.statInfo}>
             <Text style={[styles.statValue, { color: '#15803d' }]}>{filled}</Text>
             <Text style={styles.statLabel}>Completed</Text>
          </View>
        </View>

        <View style={[styles.statItem, { backgroundColor: '#fff7ed' }]}>
          <Clock size={20} {...({ color: '#d97706' } as any)} />
          <View style={styles.statInfo}>
             <Text style={[styles.statValue, { color: '#b45309' }]}>{available}</Text>
             <Text style={styles.statLabel}>Remaining</Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 24,
    marginBottom: 20,
    shadowColor: '#64748b',
    shadowOpacity: 0.05,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
    color: '#1e293b',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 16,
  },
  statItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderRadius: 20,
    gap: 16,
  },
  statInfo: {
    flex: 1,
  },
  statValue: {
    fontSize: 26,
    fontWeight: '800',
    lineHeight: 30,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
    marginTop: 2,
    letterSpacing: 0.3,
  },
});

export default DesktopQuickStatsBlock;
