import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Users, User, ChevronRight } from 'lucide-react-native';

type Props = { length: number; nextPatientName?: string };

export default function DesktopQueueOverviewBlock({ length, nextPatientName }: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Users size={20} {...({ color: '#8b5cf6' } as any)} />
        <Text style={styles.title}>Queue Overview</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.mainStat}>
          <Text style={styles.queueValue}>{length}</Text>
          <Text style={styles.queueLabel}>Patients Waiting</Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.nextPatientContainer}>
          <Text style={styles.nextLabel}>Next Patient</Text>
          <View style={styles.nextPatientRow}>
            <View style={styles.avatarPlaceholder}>
              <User size={16} {...({ color: '#64748b' } as any)} />
            </View>
            <Text style={styles.nextPatientName} numberOfLines={1}>
              {nextPatientName || 'None'}
            </Text>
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
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  mainStat: {
    alignItems: 'flex-start',
  },
  queueValue: {
    fontSize: 32,
    fontWeight: '700',
    color: '#0f172a',
    lineHeight: 38,
  },
  queueLabel: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
  },
  divider: {
    width: 1,
    height: 40,
    backgroundColor: '#e2e8f0',
    marginHorizontal: 16,
  },
  nextPatientContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  nextLabel: {
    fontSize: 11,
    textTransform: 'uppercase',
    color: '#94a3b8',
    letterSpacing: 0.5,
    marginBottom: 4,
    fontWeight: '600',
  },
  nextPatientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  avatarPlaceholder: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextPatientName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
    flex: 1,
  },
});


