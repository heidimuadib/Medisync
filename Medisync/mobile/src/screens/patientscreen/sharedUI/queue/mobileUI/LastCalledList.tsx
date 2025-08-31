import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

type Item = { id: string; code: string; calledAt: string };

export default function LastCalledList({ items }: { items: Item[] }) {
  if (!items || items.length === 0) return null;
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Last Called</Text>
      {items.slice(0, 5).map(item => (
        <View key={item.id} style={styles.row}>
          <Text style={styles.rowCode}>{item.code}</Text>
          <Text style={styles.rowTime}>{new Date(item.calledAt).toLocaleTimeString()}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#ffffff', marginHorizontal: 16, marginTop: 12, borderRadius: 12, padding: 16, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a', marginBottom: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#e2e8f0' },
  rowCode: { fontSize: 14, fontWeight: '700', color: '#0f172a' },
  rowTime: { fontSize: 12, color: '#64748b' },
});


