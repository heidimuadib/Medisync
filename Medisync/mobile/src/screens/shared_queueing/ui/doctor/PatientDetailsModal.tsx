import React from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Modal, 
  TouchableOpacity, 
  ScrollView, 
  Alert,
  Platform 
} from 'react-native';
import { QueueType } from '../../types/queue.types';

interface PatientDetailsModalProps {
  visible: boolean;
  patient: any | null;
  onClose: () => void;
  onStartConsultation: (patient: any) => void;
  onMarkCompleted: (patient: any) => void;
  onMarkArrived: (patient: any) => void;
}

export default function PatientDetailsModal({ 
  visible, 
  patient, 
  onClose, 
  onStartConsultation,
  onMarkCompleted,
  onMarkArrived 
}: PatientDetailsModalProps) {
  if (!patient) return null;

  const isCalling = patient.status === 'CALLING';
  const isArrived = patient.status === 'ARRIVED';
  const isServing = patient.status === 'SERVING';

  const handleStartConsultation = () => {
    const message = `Start consultation with ${patient.patient_name || 'Patient'}?`;
    if (Platform.OS === 'web') {
      if (window.confirm(message)) {
        onStartConsultation(patient);
        onClose();
      }
    } else {
      Alert.alert(
        'Start Consultation',
        message,
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Start', 
            onPress: () => {
              onStartConsultation(patient);
              onClose();
            }
          }
        ]
      );
    }
  };

  const handleMarkCompleted = () => {
    const message = `Mark consultation with ${patient.patient_name || 'Patient'} as completed?`;
    if (Platform.OS === 'web') {
      if (window.confirm(message)) {
        onMarkCompleted(patient);
        onClose();
      }
    } else {
      Alert.alert(
        'Mark as Completed',
        message,
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Mark Completed', 
            onPress: () => {
              onMarkCompleted(patient);
              onClose();
            }
          }
        ]
      );
    }
  };

  const handleMarkArrived = () => {
    const message = `Mark ${patient.patient_name || 'Patient'} as arrived?`;
    if (Platform.OS === 'web') {
      if (window.confirm(message)) {
        onMarkArrived(patient);
        onClose();
      }
    } else {
      Alert.alert(
        'Mark as Arrived',
        message,
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Mark Arrived', 
            onPress: () => {
              onMarkArrived(patient);
              onClose();
            }
          }
        ]
      );
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Patient Details</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Text style={styles.closeButtonText}>✕</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Patient Info Card */}
          <View style={styles.infoCard}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Patient Information</Text>
              <View style={
                isCalling ? styles.calledStatusBadge : 
                isArrived ? styles.statusBadge : 
                isServing ? styles.servingStatusBadge : styles.waitingStatusBadge
              }>
                <Text style={
                  isCalling ? styles.calledStatusText : 
                  isArrived ? styles.statusText : 
                  isServing ? styles.servingStatusText : styles.waitingStatusText
                }>
                  {isCalling ? '📞 CALLING' : 
                   isArrived ? '✅ ARRIVED' : 
                   isServing ? '🩺 IN CONSULTATION' : '⏳ WAITING'}
                </Text>
              </View>
            </View>

            <View style={styles.patientDetails}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Queue Number:</Text>
                <Text style={styles.detailValue}>#{patient.queueNumber || patient.queue_number}</Text>
              </View>
              
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Patient Name:</Text>
                <Text style={styles.detailValue}>
                  {patient.patient?.firstName && patient.patient?.lastName 
                    ? `${patient.patient.firstName} ${patient.patient.lastName}`
                    : patient.patient_name || 'Unknown Patient'
                  }
                </Text>
              </View>
              
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Visit Type:</Text>
                <Text style={styles.detailValue}>
                  {(() => {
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
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Reason for Visit:</Text>
                  <Text style={styles.detailValue}>{patient.reasonForVisit || patient.reason_for_visit}</Text>
                </View>
              )}
              
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Check-in Time:</Text>
                <Text style={styles.detailValue}>
                  {new Date(patient.checkInTime || patient.check_in_time).toLocaleString()}
                </Text>
              </View>
              
              {patient.consultation_start_time && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Consultation Started:</Text>
                  <Text style={styles.detailValue}>
                    {new Date(patient.consultation_start_time).toLocaleString()}
                  </Text>
                </View>
              )}
            </View>
          </View>

          {/* Action Buttons */}
          <View style={styles.actionsCard}>
            <Text style={styles.cardTitle}>Actions</Text>
            
            {!isServing && (
              <TouchableOpacity 
                style={[styles.actionButton, styles.primaryButton]} 
                onPress={handleStartConsultation}
              >
                <Text style={styles.primaryButtonText}>🩺 Start Consultation</Text>
              </TouchableOpacity>
            )}
            
            {isServing && (
              <TouchableOpacity 
                style={[styles.actionButton, styles.completeButton]} 
                onPress={handleMarkCompleted}
              >
                <Text style={styles.completeButtonText}>✅ Mark as Completed</Text>
              </TouchableOpacity>
            )}
            
            {!isArrived && !isServing && (
              <TouchableOpacity 
                style={[styles.actionButton, styles.secondaryButton]} 
                onPress={handleMarkArrived}
              >
                <Text style={styles.secondaryButtonText}>📍 Mark as Arrived</Text>
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1e293b',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 16,
    color: '#64748b',
    fontWeight: '600',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  infoCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
  },
  patientDetails: {
    gap: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  detailLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#64748b',
    flex: 1,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
    flex: 2,
    textAlign: 'right',
  },
  statusBadge: {
    backgroundColor: '#dcfce7',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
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
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#fbbf24',
  },
  calledStatusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#92400e',
  },
  servingStatusBadge: {
    backgroundColor: '#dbeafe',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#93c5fd',
  },
  servingStatusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1e40af',
  },
  waitingStatusBadge: {
    backgroundColor: '#e0e7ff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#a5b4fc',
  },
  waitingStatusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3730a3',
  },
  actionsCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  actionButton: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    marginBottom: 12,
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: '#3b82f6',
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  completeButton: {
    backgroundColor: '#10b981',
  },
  completeButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  secondaryButtonText: {
    color: '#475569',
    fontSize: 16,
    fontWeight: '600',
  },
});
