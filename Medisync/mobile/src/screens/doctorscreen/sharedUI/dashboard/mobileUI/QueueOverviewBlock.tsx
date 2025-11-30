import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Users, User } from 'lucide-react-native';

type Props = { length: number; nextPatientName?: string };

export default function QueueOverviewBlock({ length, nextPatientName }: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Users size={18} {...({ color: '#8b5cf6' } as any)} />
        <Text style={styles.title}>Queue Overview</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.mainStat}>
          <Text style={styles.queueValue}>{length}</Text>
          <Text style={styles.queueLabel}>Waiting</Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.nextPatientContainer}>
          <Text style={styles.nextLabel}>Next Patient</Text>
          <View style={styles.nextPatientRow}>
            <View style={styles.avatarPlaceholder}>
              <User size={14} {...({ color: '#64748b' } as any)} />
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  mainStat: {
    alignItems: 'flex-start',
    minWidth: 60,
  },
  queueValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 2,
  },
  queueLabel: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '500',
  },
  divider: {
    width: 1,
    height: 32,
    backgroundColor: '#e2e8f0',
    marginHorizontal: 12,
  },
  nextPatientContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  nextLabel: {
    fontSize: 10,
    textTransform: 'uppercase',
    color: '#94a3b8',
    letterSpacing: 0.5,
    marginBottom: 4,
    fontWeight: '600',
  },
  nextPatientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  avatarPlaceholder: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextPatientName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    flex: 1,
  },
});
