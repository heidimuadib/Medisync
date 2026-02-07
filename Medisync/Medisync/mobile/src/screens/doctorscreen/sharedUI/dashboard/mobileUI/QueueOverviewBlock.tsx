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
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    padding: 16,
  },
  mainStat: {
    alignItems: 'center',
    flex: 1,
  },
  queueValue: {
    fontSize: 32,
    fontWeight: '800',
    color: '#8b5cf6',
    marginBottom: 4,
  },
  queueLabel: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  divider: {
    width: 1,
    height: 50,
    backgroundColor: '#e2e8f0',
    marginHorizontal: 16,
  },
  nextPatientContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextLabel: {
    fontSize: 11,
    textTransform: 'uppercase',
    color: '#64748b',
    letterSpacing: 0.5,
    marginBottom: 8,
    fontWeight: '600',
  },
  nextPatientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  avatarPlaceholder: {
    width: 28,
    height: 28,
    borderRadius: 10,
    backgroundColor: '#eff6ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextPatientName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1e293b',
    flex: 1,
  },
});
