import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { QueueType } from '../../types/queue.types';

interface PatientQueueCardProps {
  patient: any;
  onPress: (patient: any) => void;
}

export default function PatientQueueCard({ patient, onPress }: PatientQueueCardProps) {
  const isCalling = patient.status === 'CALLING';
  const isArrived = patient.status === 'ARRIVED';

  return (
    <TouchableOpacity 
      style={[
        styles.patientCard,
        isCalling ? styles.callingCard : styles.arrivedCard
      ]} 
      onPress={() => onPress(patient)}
      activeOpacity={0.7}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.queueNumber}>#{patient.queueNumber || patient.queue_number}</Text>
        <View style={
          isCalling ? styles.calledStatusBadge : styles.statusBadge
        }>
          <Text style={
            isCalling ? styles.calledStatusText : styles.statusText
          }>
            {isCalling ? '📞 CALLING' : '✅ ARRIVED'}
          </Text>
        </View>
      </View>
      
      <View style={styles.patientInfo}>
        <Text style={styles.patientName}>
          {patient.patient?.firstName && patient.patient?.lastName 
            ? `${patient.patient.firstName} ${patient.patient.lastName}`
            : patient.patient_name || 'Unknown Patient'
          }
        </Text>
        <Text style={styles.patientType}>
          {(() => {
            // Debug: log the patient data to see what we're getting
            console.log('PatientQueueCard - Patient data:', {
              id: patient.id,
              type: patient.type,
              queue_type: patient.queue_type,
              appointment_id: patient.appointment_id
            });
            
            // Check if it's a walk-in (no appointment_id) or has walk-in queue_type
            const isWalkIn = !patient.appointment_id || 
                            patient.type === QueueType.WALK_IN || 
                            patient.queue_type === 'walk-in' ||
                            patient.queue_type === 'walk_in';
            
            return isWalkIn ? 'Walk-in' : 'Scheduled';
          })()}
        </Text>
      </View>
      
      {(patient.reasonForVisit || patient.reason_for_visit) && (
        <Text style={styles.reasonText}>
          Reason: {patient.reasonForVisit || patient.reason_for_visit}
        </Text>
      )}
      
      <Text style={isCalling ? styles.calledTime : styles.arrivedTime}>
        {isCalling ? 'Called' : 'Arrived'}: {new Date((isCalling ? patient.updated_at : patient.checkInTime || patient.check_in_time) || Date.now()).toLocaleTimeString()}
      </Text>
      
      <View style={styles.tapHint}>
        <Text style={styles.tapHintText}>Tap for details</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  patientCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  arrivedCard: {
    backgroundColor: '#f0fdf4',
    borderColor: '#bbf7d0',
  },
  callingCard: {
    backgroundColor: '#fef3c7',
    borderColor: '#fbbf24',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  queueNumber: {
    fontSize: 18,
    fontWeight: '700',
    color: '#059669',
  },
  statusBadge: {
    backgroundColor: '#dcfce7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#166534',
  },
  calledStatusBadge: {
    backgroundColor: '#fef3c7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#fbbf24',
  },
  calledStatusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#92400e',
  },
  patientInfo: {
    marginBottom: 8,
  },
  patientName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 4,
  },
  patientType: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748b',
    backgroundColor: '#e2e8f0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  reasonText: {
    fontSize: 14,
    color: '#64748b',
    fontStyle: 'italic',
    marginBottom: 8,
  },
  arrivedTime: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '500',
  },
  calledTime: {
    fontSize: 12,
    color: '#92400e',
    fontWeight: '500',
  },
  tapHint: {
    marginTop: 8,
    alignItems: 'center',
  },
  tapHintText: {
    fontSize: 10,
    color: '#94a3b8',
    fontStyle: 'italic',
  },
});
