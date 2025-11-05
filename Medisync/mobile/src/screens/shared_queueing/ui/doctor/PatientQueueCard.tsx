import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { QueueType } from '../../types/queue.types';

interface PatientQueueCardProps {
  patient: any;
  onPress: (patient: any) => void;
}

export default function PatientQueueCard({ patient, onPress }: PatientQueueCardProps) {
  const isCalling = patient.status === 'CALLING';
  const isArrived = patient.status === 'ARRIVED';
  
  const isWalkIn = !patient.appointment_id || 
                  patient.type === QueueType.WALK_IN || 
                  patient.queue_type === 'walk-in' ||
                  patient.queue_type === 'walk_in';

  const patientName = patient.patient?.firstName && patient.patient?.lastName 
    ? `${patient.patient.firstName} ${patient.patient.lastName}`
    : patient.patient_name || 'Unknown Patient';

  const reason = patient.reasonForVisit || patient.reason_for_visit;
  const timeDisplay = isCalling 
    ? new Date((patient.updated_at || Date.now())).toLocaleTimeString()
    : new Date((patient.checkInTime || patient.check_in_time || Date.now())).toLocaleTimeString();

  return (
    <TouchableOpacity 
      style={[
        styles.patientCard,
        isCalling ? styles.callingCard : styles.arrivedCard
      ]} 
      onPress={() => onPress(patient)}
      activeOpacity={0.7}
    >
      {/* Header with Queue Number and Status */}
      <View style={styles.cardHeader}>
        <View style={styles.queueNumberContainer}>
          <Text style={styles.queueNumberLabel}>Queue</Text>
          <Text style={styles.queueNumber}>#{patient.queueNumber || patient.queue_number}</Text>
        </View>
        <View style={isCalling ? styles.calledStatusBadge : styles.statusBadge}>
          <View style={[styles.statusDot, isCalling ? styles.calledStatusDot : styles.arrivedStatusDot]} />
          <Text style={isCalling ? styles.calledStatusText : styles.statusText}>
            {isCalling ? 'CALLING' : 'ARRIVED'}
          </Text>
        </View>
      </View>
      
      {/* Patient Name */}
      <View style={styles.patientNameRow}>
        <MaterialIcons name="person" size={18} color={isCalling ? '#92400e' : '#059669'} style={styles.icon} />
        <Text style={styles.patientName} numberOfLines={1}>
          {patientName}
        </Text>
      </View>
      
      {/* Patient Type and Reason */}
      <View style={styles.detailsRow}>
        <View style={styles.typeBadge}>
          <MaterialIcons 
            name={isWalkIn ? "directions-walk" : "event"} 
            size={14} 
            color="#64748b" 
          />
          <Text style={styles.typeText}>
            {isWalkIn ? 'Walk-in' : 'Scheduled'}
          </Text>
        </View>
        
        {reason && (
          <View style={styles.reasonContainer}>
            <MaterialIcons name="description" size={14} color="#64748b" style={styles.reasonIcon} />
            <Text style={styles.reasonText} numberOfLines={1}>
              {reason}
            </Text>
          </View>
        )}
      </View>
      
      {/* Time Info */}
      <View style={styles.timeRow}>
        <MaterialIcons 
          name={isCalling ? "phone" : "schedule"} 
          size={14} 
          color={isCalling ? '#92400e' : '#64748b'} 
        />
        <Text style={isCalling ? styles.calledTime : styles.arrivedTime}>
          {isCalling ? 'Called' : 'Arrived'}: {timeDisplay}
        </Text>
      </View>
      
      {/* Action Hint */}
      <View style={styles.actionHint}>
        <Text style={styles.actionHintText}>Tap to view details →</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  patientCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1.5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  arrivedCard: {
    backgroundColor: '#ffffff',
    borderColor: '#bbf7d0',
    borderLeftWidth: 4,
    borderLeftColor: '#10b981',
  },
  callingCard: {
    backgroundColor: '#ffffff',
    borderColor: '#fbbf24',
    borderLeftWidth: 4,
    borderLeftColor: '#f59e0b',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  queueNumberContainer: {
    flex: 1,
  },
  queueNumberLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  queueNumber: {
    fontSize: 24,
    fontWeight: '800',
    color: '#059669',
    letterSpacing: -0.5,
  },
  statusBadge: {
    backgroundColor: '#dcfce7',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#bbf7d0',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#166534',
    letterSpacing: 0.3,
  },
  calledStatusBadge: {
    backgroundColor: '#fef3c7',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#fbbf24',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  calledStatusText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#92400e',
    letterSpacing: 0.3,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  arrivedStatusDot: {
    backgroundColor: '#166534',
  },
  calledStatusDot: {
    backgroundColor: '#92400e',
  },
  patientNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  icon: {
    marginRight: 8,
  },
  patientName: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1e293b',
    flex: 1,
  },
  detailsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
    alignItems: 'center',
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
  },
  typeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  reasonContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    minWidth: 120,
  },
  reasonIcon: {
    marginRight: 6,
  },
  reasonText: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
    flex: 1,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    gap: 6,
  },
  arrivedTime: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '600',
  },
  calledTime: {
    fontSize: 12,
    color: '#92400e',
    fontWeight: '600',
  },
  actionHint: {
    marginTop: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    alignItems: 'center',
  },
  actionHintText: {
    fontSize: 11,
    color: '#94a3b8',
    fontWeight: '500',
    letterSpacing: 0.2,
  },
});
