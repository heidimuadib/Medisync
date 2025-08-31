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
      {entry ? (
        <View style={styles.content}>
          <View style={styles.patientInfo}>
            <Text style={styles.queueNumber}>#{entry.queue_number}</Text>
            <Text style={styles.patientName}>{entry.patient_name}</Text>
          </View>
          <View style={styles.statusBadge}>
            <Text style={styles.statusText}>In Consultation</Text>
          </View>
        </View>
      ) : (
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>No patient currently being served</Text>
          <Text style={styles.emptyHint}>Click "Next Patient" to start consultation</Text>
        </View>
      )}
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
    elevation: 6,
    marginBottom: 24
  },
  cardTitle: { 
    fontSize: 22, 
    fontWeight: '700', 
    color: '#0f172a', 
    marginBottom: 20 
  },
  content: {
    alignItems: 'center'
  },
  patientInfo: {
    alignItems: 'center',
    marginBottom: 20
  },
  queueNumber: { 
    fontSize: 48, 
    fontWeight: '900', 
    color: '#3b82f6', 
    marginBottom: 8 
  },
  patientName: { 
    fontSize: 24, 
    fontWeight: '600', 
    color: '#0f172a' 
  },
  statusBadge: {
    backgroundColor: '#dcfce7',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#166534'
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40
  },
  emptyText: {
    fontSize: 18,
    color: '#64748b',
    marginBottom: 8,
    textAlign: 'center'
  },
  emptyHint: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center'
  }
});
