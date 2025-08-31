import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export type QueueEntry = {
  id: string;
  appointment_id: string;
  patient_name: string;
  queue_number: number;
  status: 'WAITING' | 'IN_CONSULTATION' | 'FINISHED' | string;
};

export default function NowServingCard({ entry }: { entry?: QueueEntry }) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Now Serving</Text>
      <Text style={styles.nowServing}>{entry ? `#${entry.queue_number} • ${entry.patient_name}` : '-'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#ffffff', marginHorizontal: 16, marginTop: 12, borderRadius: 12, padding: 16, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a', marginBottom: 8 },
  nowServing: { fontSize: 20, fontWeight: '800', color: '#111827', marginTop: 4 },
});


