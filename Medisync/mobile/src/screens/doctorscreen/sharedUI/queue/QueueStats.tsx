import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';

type Props = {
  waiting: number;
  finished: number;
  inConsultation: number;
  total: number;
  walkInCount: number;
  scheduledCount: number;
};

export default function QueueStats({ waiting, finished, inConsultation, total, walkInCount, scheduledCount }: Props) {
  const cardStyle = Platform.OS === 'web' ? styles.cardWeb : styles.card;
  return (
    <View style={cardStyle}>
      <Text style={styles.cardTitle}>Queue Statistics</Text>
      <View style={styles.statsGrid}>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{total}</Text>
          <Text style={styles.statLabel}>Total</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{waiting}</Text>
          <Text style={styles.statLabel}>Waiting</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{inConsultation}</Text>
          <Text style={styles.statLabel}>In Progress</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{finished}</Text>
          <Text style={styles.statLabel}>Finished</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{walkInCount}</Text>
          <Text style={styles.statLabel}>Walk-in</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{scheduledCount}</Text>
          <Text style={styles.statLabel}>Scheduled</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#ffffff',
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2
  },
  cardWeb: {
    backgroundColor: '#ffffff',
    marginTop: 12,
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 2,
    maxWidth: 600,
    marginLeft: 'auto',
    marginRight: 'auto'
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 16
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  statItem: {
    flex: 1,
    minWidth: 80,
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    padding: 12,
    borderRadius: 8,
  },
  statNumber: {
    fontSize: 20,
    fontWeight: '800',
    color: '#3b82f6',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '600',
    textAlign: 'center',
  }
});
