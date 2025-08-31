import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import type { QueueEntry } from './NowServingCard';

export default function UpcomingList({ items }: { items: QueueEntry[] }) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Up Next</Text>
      {items.length === 0 ? <Text style={styles.muted}>No patients waiting</Text> : null}
      {items.map(item => (
        <View key={item.id} style={styles.row}>
          <Text style={styles.rowLeft}>#{item.queue_number}</Text>
          <Text style={styles.rowMid}>{item.patient_name}</Text>
          <Text style={styles.rowRight}>{item.status}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#ffffff', marginHorizontal: 16, marginTop: 12, borderRadius: 12, padding: 16, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a', marginBottom: 8 },
  muted: { fontSize: 14, color: '#64748b' },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#e5e7eb' },
  rowLeft: { width: 48, fontWeight: '800', color: '#0f172a' },
  rowMid: { flex: 1, color: '#0f172a' },
  rowRight: { color: '#64748b', fontSize: 12 },
});


