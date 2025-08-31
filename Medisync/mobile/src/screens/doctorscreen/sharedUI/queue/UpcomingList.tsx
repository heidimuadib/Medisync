import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';

type QueueEntry = {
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

export default function UpcomingList({ items }: { items: QueueEntry[] }) {
  const cardStyle = Platform.OS === 'web' ? styles.cardWeb : styles.card;
  
  return (
    <View style={cardStyle}>
      <Text style={styles.cardTitle}>Up Next ({items.length})</Text>
      {items.length === 0 ? (
        <Text style={styles.muted}>No patients waiting</Text>
      ) : (
        items.map((item: QueueEntry, index: number) => (
          <View key={item.id} style={[styles.row, index === items.length - 1 && styles.lastRow]}>
            <View style={styles.rowLeft}>
              <View style={styles.queueNumberContainer}>
                <Text style={styles.queueNumber}>#{item.queue_number}</Text>
              </View>
              <View style={[styles.queueTypeBadge, item.queue_type === 'walk_in' ? styles.walkInBadge : styles.scheduledBadge]}>
                <Text style={styles.queueTypeText}>
                  {item.queue_type === 'walk_in' ? 'Walk-in' : 'Scheduled'}
                </Text>
              </View>
            </View>
            <View style={styles.patientInfo}>
              <Text style={styles.patientName}>{item.patient_name}</Text>
              {item.reason_for_visit && (
                <Text style={styles.reasonText} numberOfLines={2}>
                  {item.reason_for_visit}
                </Text>
              )}
            </View>
            <View style={styles.rowRight}>
              <Text style={styles.checkInTime}>
                {new Date(item.check_in_time).toLocaleTimeString([], { 
                  hour: '2-digit', 
                  minute: '2-digit' 
                })}
              </Text>
            </View>
          </View>
        ))
      )}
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
    marginBottom: 12
  },
  muted: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    paddingVertical: 20
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e5e7eb'
  },
  lastRow: {
    borderBottomWidth: 0
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginRight: 12,
  },
  queueNumberContainer: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    minWidth: 40,
    alignItems: 'center'
  },
  queueNumber: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a'
  },
  queueTypeBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  walkInBadge: {
    backgroundColor: '#fef3c7',
  },
  scheduledBadge: {
    backgroundColor: '#dbeafe',
  },
  queueTypeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#92400e',
  },
  patientInfo: {
    flex: 1,
    marginRight: 12,
  },
  patientName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0f172a',
    marginBottom: 4
  },
  reasonText: {
    fontSize: 14,
    color: '#64748b',
    lineHeight: 18,
  },
  rowRight: {
    alignItems: 'flex-end',
    minWidth: 60,
  },
  checkInTime: {
    color: '#64748b',
    fontSize: 12,
    fontWeight: '500',
  }
});
