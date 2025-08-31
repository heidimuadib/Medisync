import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import type { QueueEntry } from './NowServingCard';

export default function UpcomingList({ items }: { items: QueueEntry[] }) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.cardTitle}>Upcoming Patients</Text>
        <View style={styles.countBadge}>
          <Text style={styles.countText}>{items.length}</Text>
        </View>
      </View>
      
      {items.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>No patients waiting</Text>
          <Text style={styles.emptyHint}>All patients have been served</Text>
        </View>
      ) : (
        <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
          {items.map((item, index) => (
            <View key={item.id} style={[styles.row, index === items.length - 1 && styles.lastRow]}>
              <View style={styles.rowLeft}>
                <View style={styles.queueNumberContainer}>
                  <Text style={styles.queueNumber}>#{item.queue_number}</Text>
                </View>
                <View style={styles.patientInfo}>
                  <Text style={styles.patientName}>{item.patient_name}</Text>
                  <Text style={styles.appointmentId}>Appt: {item.appointment_id.slice(0, 8)}...</Text>
                </View>
              </View>
              <View style={styles.rowRight}>
                <View style={styles.statusBadge}>
                  <Text style={styles.statusText}>Waiting</Text>
                </View>
              </View>
            </View>
          ))}
        </ScrollView>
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
    elevation: 6
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24
  },
  cardTitle: { 
    fontSize: 22, 
    fontWeight: '700', 
    color: '#0f172a'
  },
  countBadge: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16
  },
  countText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 14
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40
  },
  emptyText: {
    fontSize: 18,
    color: '#64748b',
    marginBottom: 8
  },
  emptyHint: {
    fontSize: 14,
    color: '#94a3b8'
  },
  list: {
    maxHeight: 400
  },
  row: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    paddingVertical: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e5e7eb'
  },
  lastRow: {
    borderBottomWidth: 0
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16
  },
  queueNumberContainer: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    minWidth: 60,
    alignItems: 'center'
  },
  queueNumber: { 
    fontSize: 18, 
    fontWeight: '800', 
    color: '#0f172a'
  },
  patientInfo: {
    flex: 1
  },
  patientName: { 
    fontSize: 18, 
    fontWeight: '600', 
    color: '#0f172a',
    marginBottom: 4
  },
  appointmentId: {
    fontSize: 14,
    color: '#6b7280',
    fontFamily: 'monospace'
  },
  rowRight: {
    alignItems: 'flex-end'
  },
  statusBadge: { 
    backgroundColor: '#fef3c7',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12
  },
  statusText: { 
    fontSize: 12, 
    fontWeight: '600',
    color: '#92400e'
  },
});
