import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal } from 'react-native';
import { QueueStatus, QueueType } from '../../types/queue.types';

interface QueueEntry {
  id: string;
  queueNumber: number | string;
  status: QueueStatus;
  type: QueueType;
  reasonForVisit?: string;
  createdAt: string;
  patient: {
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    address?: string;
    relationshipToUser?: string;
    primaryUserFirstName?: string;
    primaryUserLastName?: string;
    dateOfBirth?: string;
    gender?: string;
  };
  wasArrivedBeforeSkip?: boolean;
}

interface StaffQueueuingDetailsProps {
  visible: boolean;
  onClose: () => void;
  selectedEntry: QueueEntry | null;
  onMarkAsArrived: (queueEntryId: string) => void;
  onSkipPatient: (queueEntryId: string) => void;
  onCallPatient: (queueEntryId: string) => void;
  onRecallPatient: (queueEntryId: string) => void;
  onFinishConsultation: (queueEntryId: string) => void;
  onMarkAsDone: (queueEntryId: string) => void;
  onMarkAsNoShow: (queueEntryId: string) => void;
}

// Helper functions
const getStatusColor = (status: QueueStatus): string => {
  switch (status) {
    case QueueStatus.WAITING: return '#f59e0b';
    case QueueStatus.ARRIVED: return '#10b981';
    case QueueStatus.CALLING: return '#3b82f6';
    case QueueStatus.SERVING: return '#8b5cf6';
    case QueueStatus.DONE: return '#6b7280';
    case QueueStatus.CANCELLED: return '#ef4444';
    case QueueStatus.SKIPPED: return '#f97316';
    default: return '#6b7280';
  }
};

const getStatusText = (status: QueueStatus): string => {
  switch (status) {
    case QueueStatus.WAITING: return 'Waiting';
    case QueueStatus.ARRIVED: return 'Arrived';
    case QueueStatus.CALLING: return 'Calling';
    case QueueStatus.SERVING: return 'Serving';
    case QueueStatus.DONE: return 'Done';
    case QueueStatus.CANCELLED: return 'Cancelled';
    case QueueStatus.SKIPPED: return 'Skipped';
    default: return 'Unknown';
  }
};

const getRelationshipLabel = (relationship: string): string => {
  switch (relationship?.toUpperCase()) {
    case 'SELF': return 'Self';
    case 'SON': return 'Son';
    case 'DAUGHTER': return 'Daughter';
    case 'SPOUSE': return 'Spouse';
    case 'PARENT': return 'Parent';
    case 'SIBLING': return 'Sibling';
    case 'OTHER': return 'Other';
    default: return 'Self';
  }
};

const calculateAge = (dateOfBirth: string): number => {
  const today = new Date();
  const birthDate = new Date(dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  
  return age;
};

export default function StaffQueueuingDetails({
  visible,
  onClose,
  selectedEntry,
  onMarkAsArrived,
  onSkipPatient,
  onCallPatient,
  onRecallPatient,
  onFinishConsultation,
  onMarkAsDone,
  onMarkAsNoShow,
}: StaffQueueuingDetailsProps) {
  if (!selectedEntry) return null;

  const isDependentPatient = selectedEntry.patient.relationshipToUser && 
    selectedEntry.patient.relationshipToUser.toUpperCase() !== 'SELF';

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Queue Entry Details</Text>
            <TouchableOpacity onPress={onClose}>
              <Text style={styles.modalCloseButton}>✕</Text>
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.modalBody}>
            {/* User Type Indicator */}
            <View style={[styles.userTypeIndicator, isDependentPatient ? styles.dependentIndicator : styles.primaryIndicator]}>
              <Text style={styles.userTypeText}>
                {isDependentPatient ? '👶 DEPENDENT PATIENT' : '👤 PRIMARY USER'}
              </Text>
            </View>

            {/* Enhanced Patient Information for Dependent Patients */}
            {isDependentPatient && (
              <View style={styles.dependentSection}>
                <View style={styles.dependentHeader}>
                  <Text style={styles.dependentTitle}>👶 Dependent Patient Information</Text>
                </View>
                <View style={styles.dependentInfoRow}>
                  <Text style={styles.dependentLabel}>For:</Text>
                  <Text style={styles.dependentValue}>
                    {selectedEntry.patient.firstName} {selectedEntry.patient.lastName} ({getRelationshipLabel(selectedEntry.patient.relationshipToUser || 'SELF')}, {selectedEntry.patient.dateOfBirth ? calculateAge(selectedEntry.patient.dateOfBirth) : 'N/A'} years old)
                  </Text>
                </View>
                <View style={styles.dependentInfoRow}>
                  <Text style={styles.dependentLabel}>👤 Managed by:</Text>
                  <Text style={styles.dependentValue}>
                    {selectedEntry.patient.primaryUserFirstName} {selectedEntry.patient.primaryUserLastName}
                  </Text>
                </View>
                {selectedEntry.patient.gender && (
                  <View style={styles.dependentInfoRow}>
                    <Text style={styles.dependentLabel}>⚥ Gender:</Text>
                    <Text style={styles.dependentValue}>{selectedEntry.patient.gender}</Text>
                  </View>
                )}
              </View>
            )}

            {/* Comprehensive Patient Information */}
            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>📋 Patient Information</Text>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>👤 Name:</Text>
                <Text style={styles.detailValue}>
                  {selectedEntry.patient.firstName} {selectedEntry.patient.lastName}
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>📧 Email:</Text>
                <Text style={styles.detailValue}>{selectedEntry.patient.email}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>📞 Phone:</Text>
                <Text style={styles.detailValue}>{selectedEntry.patient.phone || 'N/A'}</Text>
              </View>
              {selectedEntry.patient.address && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>📍 Address:</Text>
                  <Text style={styles.detailValue}>{selectedEntry.patient.address}</Text>
                </View>
              )}
              {selectedEntry.patient.dateOfBirth && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>🎂 Date of Birth:</Text>
                  <Text style={styles.detailValue}>
                    {new Date(selectedEntry.patient.dateOfBirth).toLocaleDateString()} ({calculateAge(selectedEntry.patient.dateOfBirth)} years old)
                  </Text>
                </View>
              )}
              {selectedEntry.patient.gender && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>⚥ Gender:</Text>
                  <Text style={styles.detailValue}>{selectedEntry.patient.gender}</Text>
                </View>
              )}
              {isDependentPatient && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>👨‍👩‍👧‍👦 Relationship:</Text>
                  <Text style={styles.detailValue}>
                    {getRelationshipLabel(selectedEntry.patient.relationshipToUser || 'SELF')}
                  </Text>
                </View>
              )}
            </View>

            {/* Queue Information */}
            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>🎯 Queue Information</Text>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>🔢 Queue Number:</Text>
                <Text style={styles.detailValue}>#{selectedEntry.queueNumber}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>📊 Status:</Text>
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(selectedEntry.status) }]}>
                  <Text style={styles.statusText}>{getStatusText(selectedEntry.status)}</Text>
                </View>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>📝 Type:</Text>
                <Text style={styles.detailValue}>
                  {selectedEntry.type === QueueType.WALK_IN ? 'Walk-in' : 'Scheduled'}
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>⏰ Joined:</Text>
                <Text style={styles.detailValue}>
                  {new Date(selectedEntry.createdAt).toLocaleString()}
                </Text>
              </View>
              {selectedEntry.reasonForVisit && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>💭 Reason:</Text>
                  <Text style={styles.detailValue}>{selectedEntry.reasonForVisit}</Text>
                </View>
              )}
            </View>
          </ScrollView>

          <View style={styles.modalFooter}>
            {/* WAITING -> allow Mark as Arrived; no Skip; no Close (header X exists) */}
            {selectedEntry.status === QueueStatus.WAITING && (
              <>
                <TouchableOpacity
                  style={[styles.modalButton, styles.arrivedButton]}
                  onPress={() => {
                    onMarkAsArrived(selectedEntry.id);
                    onClose();
                  }}
                >
                  <Text style={styles.modalButtonText}>✅ Mark as Arrived</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalButton, styles.skipButton]}
                  onPress={() => {
                    onSkipPatient(selectedEntry.id);
                    onClose();
                  }}
                >
                  <Text style={styles.modalButtonText}>⏭️ Skip</Text>
                </TouchableOpacity>
              </>
            )}

            {/* SKIPPED -> if previously ARRIVED then show Call, else Mark as Arrived */}
            {selectedEntry.status === QueueStatus.SKIPPED && (
              selectedEntry.wasArrivedBeforeSkip ? (
                <TouchableOpacity
                  style={[styles.modalButton, styles.callButton]}
                  onPress={() => {
                    onCallPatient(selectedEntry.id);
                    onClose();
                  }}
                >
                  <Text style={styles.modalButtonText}>📞 Call</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={[styles.modalButton, styles.arrivedButton]}
                  onPress={() => {
                    onMarkAsArrived(selectedEntry.id);
                    onClose();
                  }}
                >
                  <Text style={styles.modalButtonText}>✅ Mark as Arrived</Text>
                </TouchableOpacity>
              )
            )}

            {/* ARRIVED -> allow Call later */}
            {selectedEntry.status === QueueStatus.ARRIVED && (
              <>
                <TouchableOpacity
                  style={[styles.modalButton, styles.callButton]}
                  onPress={() => {
                    onCallPatient(selectedEntry.id);
                    onClose();
                  }}
                >
                  <Text style={styles.modalButtonText}>📞 Call</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalButton, styles.skipButton]}
                  onPress={() => {
                    onSkipPatient(selectedEntry.id);
                    onClose();
                  }}
                >
                  <Text style={styles.modalButtonText}>⏭️ Skip</Text>
                </TouchableOpacity>
              </>
            )}

            {/* CALLING -> Always show Recall and Skip buttons */}
            {selectedEntry.status === QueueStatus.CALLING && (
              <>
                <TouchableOpacity
                  style={[styles.modalButton, styles.callButton]}
                  onPress={() => {
                    onRecallPatient(selectedEntry.id);
                    onClose();
                  }}
                >
                  <Text style={styles.modalButtonText}>🔄 Recall</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[styles.modalButton, styles.skipButton]}
                  onPress={() => {
                    onSkipPatient(selectedEntry.id);
                    onClose();
                  }}
                >
                  <Text style={styles.modalButtonText}>⏭️ Skip</Text>
                </TouchableOpacity>
              </>
            )}

            {/* SERVING -> Finish or Done */}
            {selectedEntry.status === QueueStatus.SERVING && (
              <>
                <TouchableOpacity
                  style={[styles.modalButton, styles.finishButton]}
                  onPress={() => {
                    onFinishConsultation(selectedEntry.id);
                    onClose();
                  }}
                >
                  <Text style={styles.modalButtonText}>✅ Finish Consultation</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[styles.modalButton, styles.doneButton]}
                  onPress={() => {
                    onMarkAsDone(selectedEntry.id);
                    onClose();
                  }}
                >
                  <Text style={styles.modalButtonText}>✅ Mark as Done</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 12,
    width: '90%',
    maxHeight: '80%',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  modalCloseButton: {
    fontSize: 20,
    color: '#6b7280',
    fontWeight: 'bold',
  },
  modalBody: {
    padding: 20,
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    gap: 10,
  },
  
  // User Type Indicator Styles
  userTypeIndicator: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    marginBottom: 16,
    alignItems: 'center',
  },
  primaryIndicator: {
    backgroundColor: '#dbeafe',
    borderColor: '#3b82f6',
    borderWidth: 2,
  },
  dependentIndicator: {
    backgroundColor: '#fef3c7',
    borderColor: '#f59e0b',
    borderWidth: 2,
  },
  userTypeText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  
  // Dependent Patient Section Styles
  dependentSection: {
    backgroundColor: '#fef3c7',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#f59e0b',
  },
  dependentHeader: {
    marginBottom: 12,
  },
  dependentTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#92400e',
  },
  dependentInfoRow: {
    flexDirection: 'row',
    marginBottom: 8,
    alignItems: 'flex-start',
  },
  dependentLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#92400e',
    width: 100,
    flexShrink: 0,
  },
  dependentValue: {
    fontSize: 14,
    color: '#92400e',
    flex: 1,
    marginLeft: 8,
  },

  // Standard Detail Section Styles
  detailSection: {
    marginBottom: 20,
  },
  detailSectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    marginBottom: 8,
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
    width: 100,
    flexShrink: 0,
  },
  detailValue: {
    fontSize: 14,
    color: '#1f2937',
    flex: 1,
    marginLeft: 8,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 8,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: 'white',
  },

  // Modal Button Styles
  modalButton: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    flex: 1,
    alignItems: 'center',
  },
  arrivedButton: {
    backgroundColor: '#10b981',
  },
  callButton: {
    backgroundColor: '#3b82f6',
  },
  skipButton: {
    backgroundColor: '#f97316',
  },
  finishButton: {
    backgroundColor: '#8b5cf6',
  },
  doneButton: {
    backgroundColor: '#6b7280',
  },
  modalButtonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 14,
  },
});
