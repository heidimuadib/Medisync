import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

type Props = { total: number; filled: number; available: number };

export default function TodayScheduleBlock({ total, filled, available }: Props) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Today's Schedule</Text>
      <View style={styles.row}><Text style={styles.label}>Appointments Today</Text><Text style={styles.value}>{total}</Text></View>
      <View style={styles.row}><Text style={styles.label}>Slots Filled</Text><Text style={styles.value}>{filled}</Text></View>
      <View style={styles.row}><Text style={styles.label}>Slots Available</Text><Text style={styles.value}>{available}</Text></View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#ffffff', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#e2e8f0', marginHorizontal: 12, marginBottom: 12 },
  title: { fontWeight: '700', marginBottom: 8, color: '#1e293b' },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  label: { color: '#64748b' },
  value: { fontWeight: '700', color: '#0f172a' },
});
