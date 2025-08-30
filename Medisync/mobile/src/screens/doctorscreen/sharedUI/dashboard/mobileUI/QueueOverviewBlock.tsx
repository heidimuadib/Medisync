import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

type Props = { length: number; nextPatientName?: string };

export default function QueueOverviewBlock({ length, nextPatientName }: Props) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Queue Overview</Text>
      <View style={styles.row}><Text style={styles.label}>Current Queue</Text><Text style={styles.value}>{length}</Text></View>
      <Text style={styles.next}>{nextPatientName ? `Next: ${nextPatientName}` : 'No patient queued'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#ffffff', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#e2e8f0', marginHorizontal: 12, marginBottom: 12 },
  title: { fontWeight: '700', marginBottom: 8, color: '#1e293b' },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  label: { color: '#64748b' },
  value: { fontWeight: '700', color: '#0f172a' },
  next: { marginTop: 4, color: '#334155' },
});
