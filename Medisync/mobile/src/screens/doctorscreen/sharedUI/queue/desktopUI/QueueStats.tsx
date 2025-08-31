import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

type Props = {
  waiting: number;
  finished: number;
};

export default function QueueStats({ waiting, finished }: Props) {
  const total = waiting + finished;
  
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Queue Statistics</Text>
      <View style={styles.statsGrid}>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{waiting}</Text>
          <Text style={styles.statLabel}>Waiting</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{finished}</Text>
          <Text style={styles.statLabel}>Completed</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{total}</Text>
          <Text style={styles.statLabel}>Total Today</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { 
    backgroundColor: '#ffffff', 
    borderRadius: 20, 
    padding: 28, 
    shadowColor: '#000', 
    shadowOpacity: 0.1, 
    shadowRadius: 16, 
    elevation: 6
  },
  cardTitle: { 
    fontSize: 22, 
    fontWeight: '700', 
    color: '#0f172a', 
    marginBottom: 24 
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 20
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 16,
    backgroundColor: '#f8fafc',
    borderRadius: 16
  },
  statNumber: {
    fontSize: 32,
    fontWeight: '800',
    color: '#3b82f6',
    marginBottom: 8
  },
  statLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
    textAlign: 'center'
  }
});
