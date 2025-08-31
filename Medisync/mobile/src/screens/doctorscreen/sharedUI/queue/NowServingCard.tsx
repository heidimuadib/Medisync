import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';

export type QueueEntry = {
  id: string;
  queue_type: 'scheduled' | 'walk_in';
  appointment_id?: string;
  patient_id?: string;
  patient_name: string;
  doctor_id: string;
  queue_number: number;
  status: 'WAITING' | 'IN_CONSULTATION' | 'FINISHED' | string;
  reason_for_visit?: string;
  check_in_time: Date;
  consultation_start_time?: Date;
  consultation_end_time?: Date;
};

export default function NowServingCard({ entry }: { entry?: QueueEntry }) {
  const cardStyle = Platform.OS === 'web' ? styles.cardWeb : styles.card;
  return (
    <View style={cardStyle}>
      <Text style={styles.cardTitle}>Now Serving</Text>
      <Text style={styles.nowServing}>{entry ? entry.patient_name : '-'}</Text>
      {/* Add more info as needed */}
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
    marginBottom: 8
  },
  nowServing: {
    fontSize: 28,
    fontWeight: '800',
    color: '#111827',
    marginTop: 4
  },
});
