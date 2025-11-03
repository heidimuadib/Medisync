import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, Platform } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { QueueStatus, QueueType } from '../../types/queue.types';
import ProfileImage from '../../../sharedprofile/component/sharedcomponents/ProfileImage';
import { appointmentTheme, commonStyles } from '../../../shared_appointments/theme';

const isWeb = typeof window !== 'undefined' && typeof document !== 'undefined';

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
    primaryUserEmail?: string;
    primaryUserPhone?: string;
    primaryUserAddress?: string;
    primaryUserDOB?: string;
    primaryUserGender?: string;
    dateOfBirth?: string;
    gender?: string;
  };
  doctor?: {
    id: string;
    firstName?: string;
    lastName?: string;
    first_name?: string;
    last_name?: string;
    specialization?: string;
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

  const getPatientDisplayName = () => {
    return `${selectedEntry.patient.firstName} ${selectedEntry.patient.lastName}`;
  };

  const getPatientAge = () => {
    if (!selectedEntry.patient.dateOfBirth) return '';
    const age = calculateAge(selectedEntry.patient.dateOfBirth);
    return `${age} years old`;
  };

  const getDoctorName = () => {
    if (!selectedEntry.doctor) return '';
    const firstName = selectedEntry.doctor.firstName || selectedEntry.doctor.first_name || '';
    const lastName = selectedEntry.doctor.lastName || selectedEntry.doctor.last_name || '';
    return `Dr. ${firstName} ${lastName}`.trim();
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          {/* Header Section */}
          <View style={styles.headerSection}>
            <Text style={styles.headerTitle}>Queue Entry Details</Text>
            <Text style={styles.headerSubtitle}>Review patient information and queue status</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <MaterialIcons name="close" size={24} color={appointmentTheme.colors.text.secondary} />
            </TouchableOpacity>
          </View>
          
          <ScrollView 
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={true}
            nestedScrollEnabled={true}
            bounces={false}
          >
            {/* Patient Information Card - Enhanced with ProfileImage */}
            <View style={styles.patientCard}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>Patient Information</Text>
                {isDependentPatient ? (
                  <View style={styles.dependentBadge}>
                    <Text style={styles.dependentBadgeTextSmall}>Dependent</Text>
            </View>
                ) : (
                  <View style={styles.primaryBadge}>
                    <Text style={styles.primaryBadgeTextSmall}>Primary</Text>
                  </View>
                )}
              </View>
              
              <View style={styles.patientInfo}>
                <ProfileImage 
                  user={selectedEntry.patient} 
                  size={48} 
                  backgroundColor={isDependentPatient ? '#F59E0B' : appointmentTheme.colors.primary}
                  textColor={appointmentTheme.colors.white}
                  showBorder={true}
                  borderColor={isDependentPatient ? '#F59E0B' : appointmentTheme.colors.primary}
                />
                
                <View style={styles.patientDetails}>
                  <Text style={styles.patientName}>{getPatientDisplayName()}</Text>
                  {isDependentPatient && (
                    <Text style={styles.patientType}>
                      {getRelationshipLabel(selectedEntry.patient.relationshipToUser || 'SELF')} • Managed by {selectedEntry.patient.primaryUserFirstName} {selectedEntry.patient.primaryUserLastName}
                    </Text>
                  )}
                  {(getPatientAge() || selectedEntry.patient.gender) && (
                    <Text style={styles.patientSubtitle}>
                      {[getPatientAge(), selectedEntry.patient.gender].filter(Boolean).join(' • ')}
                </Text>
                  )}
                </View>
              </View>

              {/* Patient Details Rows - Icon-based like ConfirmBooking */}
              <View style={styles.detailsCard}>
              <View style={styles.detailRow}>
                  <View style={[styles.detailIcon, styles.detailIconEmail]}>
                    <MaterialIcons name="email" size={16} color="#059669" />
                  </View>
                  <View style={styles.detailContent}>
                    <Text style={styles.detailLabel}>Email</Text>
                <Text style={styles.detailValue}>{selectedEntry.patient.email}</Text>
              </View>
                </View>

                {selectedEntry.patient.phone && (
              <View style={styles.detailRow}>
                    <View style={[styles.detailIcon, styles.detailIconPhone]}>
                      <MaterialIcons name="phone" size={16} color="#10B981" />
                    </View>
                    <View style={styles.detailContent}>
                      <Text style={styles.detailLabel}>Phone</Text>
                      <Text style={styles.detailValue}>{selectedEntry.patient.phone}</Text>
                    </View>
              </View>
                )}

              {selectedEntry.patient.address && (
                <View style={styles.detailRow}>
                    <View style={[styles.detailIcon, styles.detailIconLocation]}>
                      <MaterialIcons name="location-on" size={16} color="#EF4444" />
                    </View>
                    <View style={styles.detailContent}>
                      <Text style={styles.detailLabel}>Address</Text>
                  <Text style={styles.detailValue}>{selectedEntry.patient.address}</Text>
                    </View>
                </View>
              )}

              {selectedEntry.patient.dateOfBirth && (
                <View style={styles.detailRow}>
                    <View style={[styles.detailIcon, styles.detailIconBirthday]}>
                      <MaterialIcons name="cake" size={16} color="#EC4899" />
                    </View>
                    <View style={styles.detailContent}>
                      <Text style={styles.detailLabel}>Date of Birth</Text>
                  <Text style={styles.detailValue}>
                        {new Date(selectedEntry.patient.dateOfBirth).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}
                  </Text>
                </View>
                </View>
              )}

                {isDependentPatient && selectedEntry.patient.relationshipToUser && (
                <View style={styles.detailRow}>
                    <View style={[styles.detailIcon, styles.detailIconFamily]}>
                      <MaterialIcons name="family-restroom" size={16} color="#F59E0B" />
                    </View>
                    <View style={styles.detailContent}>
                      <Text style={styles.detailLabel}>Relationship</Text>
                  <Text style={styles.detailValue}>
                        {getRelationshipLabel(selectedEntry.patient.relationshipToUser)}
                  </Text>
                    </View>
                </View>
              )}
              </View>
            </View>

            {/* Primary Patient Information Card - Only show for dependents */}
            {isDependentPatient && selectedEntry.patient.primaryUserFirstName && selectedEntry.patient.primaryUserLastName && (
              <View style={styles.detailsCard}>
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle}>Primary Patient Information</Text>
                  <View style={styles.primaryBadge}>
                    <Text style={styles.primaryBadgeTextSmall}>Primary</Text>
                  </View>
                </View>
                <View style={styles.primaryInfoRow}>
                  <ProfileImage 
                    user={{
                      firstName: selectedEntry.patient.primaryUserFirstName,
                      lastName: selectedEntry.patient.primaryUserLastName,
                      email: selectedEntry.patient.email, // Use the email which is the primary's email for dependents
                    }} 
                    size={48} 
                    backgroundColor={appointmentTheme.colors.primary}
                    textColor={appointmentTheme.colors.white}
                    showBorder={true}
                    borderColor={appointmentTheme.colors.primary}
                  />
                  <View style={styles.primaryDetails}>
                    <Text style={styles.primaryName}>
                      {selectedEntry.patient.primaryUserFirstName} {selectedEntry.patient.primaryUserLastName}
                    </Text>
                    <Text style={styles.primarySubtitle}>Account Holder</Text>
                  </View>
                </View>
                
                {/* Primary Patient Details */}
                {(selectedEntry.patient.primaryUserEmail || selectedEntry.patient.email) && (
                  <View style={styles.detailRow}>
                    <View style={[styles.detailIcon, styles.detailIconEmail]}>
                      <MaterialIcons name="email" size={16} color="#059669" />
                    </View>
                    <View style={styles.detailContent}>
                      <Text style={styles.detailLabel}>Email</Text>
                      <Text style={styles.detailValue}>{selectedEntry.patient.primaryUserEmail || selectedEntry.patient.email}</Text>
                    </View>
                  </View>
                )}

                {selectedEntry.patient.primaryUserPhone && (
                  <View style={styles.detailRow}>
                    <View style={[styles.detailIcon, styles.detailIconPhone]}>
                      <MaterialIcons name="phone" size={16} color="#10B981" />
                    </View>
                    <View style={styles.detailContent}>
                      <Text style={styles.detailLabel}>Phone</Text>
                      <Text style={styles.detailValue}>{selectedEntry.patient.primaryUserPhone}</Text>
                    </View>
                  </View>
                )}

                {selectedEntry.patient.primaryUserAddress && (
                  <View style={styles.detailRow}>
                    <View style={[styles.detailIcon, styles.detailIconLocation]}>
                      <MaterialIcons name="location-on" size={16} color="#EF4444" />
                    </View>
                    <View style={styles.detailContent}>
                      <Text style={styles.detailLabel}>Address</Text>
                      <Text style={styles.detailValue}>{selectedEntry.patient.primaryUserAddress}</Text>
                    </View>
                  </View>
                )}

                {selectedEntry.patient.primaryUserDOB && (
                  <View style={styles.detailRow}>
                    <View style={[styles.detailIcon, styles.detailIconBirthday]}>
                      <MaterialIcons name="cake" size={16} color="#EC4899" />
                    </View>
                    <View style={styles.detailContent}>
                      <Text style={styles.detailLabel}>Date of Birth</Text>
                      <Text style={styles.detailValue}>
                        {new Date(selectedEntry.patient.primaryUserDOB).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}
                      </Text>
                    </View>
                  </View>
                )}

                {selectedEntry.patient.primaryUserGender && (
                  <View style={styles.detailRow}>
                    <View style={[styles.detailIcon, styles.detailIconFamily]}>
                      <MaterialIcons name="person" size={16} color="#8B5CF6" />
                    </View>
                    <View style={styles.detailContent}>
                      <Text style={styles.detailLabel}>Gender</Text>
                      <Text style={styles.detailValue}>{selectedEntry.patient.primaryUserGender}</Text>
                    </View>
                  </View>
                )}
              </View>
            )}

            {/* Doctor Information Card */}
            {selectedEntry.doctor && (
              <View style={styles.detailsCard}>
                <Text style={styles.cardTitle}>Doctor Information</Text>
                <View style={styles.doctorInfoRow}>
                  <ProfileImage 
                    user={selectedEntry.doctor} 
                    size={48} 
                    backgroundColor={appointmentTheme.colors.primary}
                    textColor={appointmentTheme.colors.white}
                    showBorder={true}
                    borderColor={appointmentTheme.colors.primary}
                  />
                  <View style={styles.doctorTextInfo}>
                    <Text style={styles.doctorName}>{getDoctorName()}</Text>
                    {selectedEntry.doctor.specialization && (
                      <Text style={styles.doctorSpecialization}>{selectedEntry.doctor.specialization}</Text>
                    )}
                  </View>
                </View>
              </View>
            )}

            {/* Queue Information Card */}
            <View style={[styles.detailsCard, styles.queueInfoCard]}>
              <Text style={styles.cardTitle}>Queue Information</Text>
              
              <View style={styles.detailRow}>
                <View style={[styles.detailIcon, styles.detailIconQueue]}>
                  <MaterialIcons name="tag" size={16} color="#3B82F6" />
                </View>
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Queue Number</Text>
                  <Text style={styles.detailValue}>MS-{selectedEntry.queueNumber}</Text>
                </View>
              </View>

              <View style={styles.detailRow}>
                <View style={[styles.detailIcon, { backgroundColor: `${getStatusColor(selectedEntry.status)}15` }]}>
                  <MaterialIcons name="info" size={16} color={getStatusColor(selectedEntry.status)} />
                </View>
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Status</Text>
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(selectedEntry.status) }]}>
                  <Text style={styles.statusText}>{getStatusText(selectedEntry.status)}</Text>
                  </View>
                </View>
              </View>

              <View style={styles.detailRow}>
                <View style={[styles.detailIcon, styles.detailIconType]}>
                  <MaterialIcons name="event-note" size={16} color="#8B5CF6" />
                </View>
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Type</Text>
                <Text style={styles.detailValue}>
                  {selectedEntry.type === QueueType.WALK_IN ? 'Walk-in' : 'Scheduled'}
                </Text>
                </View>
              </View>

              <View style={styles.detailRow}>
                <View style={[styles.detailIcon, styles.detailIconTime]}>
                  <MaterialIcons name="schedule" size={16} color="#06B6D4" />
                </View>
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Joined</Text>
                <Text style={styles.detailValue}>
                    {new Date(selectedEntry.createdAt).toLocaleDateString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </Text>
                  <Text style={styles.detailValueTime}>
                    {new Date(selectedEntry.createdAt).toLocaleTimeString('en-US', {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                </Text>
                </View>
              </View>

              {selectedEntry.reasonForVisit && (
                <View style={styles.reasonRow}>
                  <View style={[styles.detailIcon, styles.detailIconNote]}>
                    <MaterialIcons name="note" size={16} color="#6366F1" />
                  </View>
                  <View style={styles.detailContent}>
                    <Text style={styles.detailLabel}>Reason for Visit</Text>
                    <Text style={styles.reasonValue}>{selectedEntry.reasonForVisit}</Text>
                  </View>
                </View>
              )}
            </View>
          </ScrollView>

          {/* Action Buttons - Enhanced */}
          <View style={styles.actionButtonsContainer}>
            {/* WAITING -> allow Mark as Arrived and Skip */}
            {selectedEntry.status === QueueStatus.WAITING && (
              <>
                <TouchableOpacity
                  style={[styles.actionButton, styles.arrivedButton]}
                  onPress={() => {
                    onMarkAsArrived(selectedEntry.id);
                    onClose();
                  }}
                  activeOpacity={0.8}
                >
                  <MaterialIcons name="check-circle" size={18} color={appointmentTheme.colors.white} />
                  <Text style={styles.actionButtonText}>Mark as Arrived</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionButton, styles.skipButton]}
                  onPress={() => {
                    onSkipPatient(selectedEntry.id);
                    onClose();
                  }}
                  activeOpacity={0.8}
                >
                  <MaterialIcons name="skip-next" size={16} color={appointmentTheme.colors.white} />
                  <Text style={styles.actionButtonText}>Skip</Text>
                </TouchableOpacity>
              </>
            )}

            {/* SKIPPED -> if previously ARRIVED then show Call, else Mark as Arrived */}
            {selectedEntry.status === QueueStatus.SKIPPED && (
              selectedEntry.wasArrivedBeforeSkip ? (
                <TouchableOpacity
                  style={[styles.actionButton, styles.callButton]}
                  onPress={() => {
                    onCallPatient(selectedEntry.id);
                    onClose();
                  }}
                  activeOpacity={0.8}
                >
                  <MaterialIcons name="phone" size={16} color={appointmentTheme.colors.white} />
                  <Text style={styles.actionButtonText}>Call Patient</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={[styles.actionButton, styles.arrivedButton]}
                  onPress={() => {
                    onMarkAsArrived(selectedEntry.id);
                    onClose();
                  }}
                  activeOpacity={0.8}
                >
                  <MaterialIcons name="check-circle" size={18} color={appointmentTheme.colors.white} />
                  <Text style={styles.actionButtonText}>Mark as Arrived</Text>
                </TouchableOpacity>
              )
            )}

            {/* ARRIVED -> allow Call and Skip */}
            {selectedEntry.status === QueueStatus.ARRIVED && (
              <>
                <TouchableOpacity
                  style={[styles.actionButton, styles.callButton]}
                  onPress={() => {
                    onCallPatient(selectedEntry.id);
                    onClose();
                  }}
                  activeOpacity={0.8}
                >
                  <MaterialIcons name="phone" size={16} color={appointmentTheme.colors.white} />
                  <Text style={styles.actionButtonText}>Call Patient</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionButton, styles.skipButton]}
                  onPress={() => {
                    onSkipPatient(selectedEntry.id);
                    onClose();
                  }}
                  activeOpacity={0.8}
                >
                  <MaterialIcons name="skip-next" size={16} color={appointmentTheme.colors.white} />
                  <Text style={styles.actionButtonText}>Skip</Text>
                </TouchableOpacity>
              </>
            )}

            {/* CALLING -> Always show Recall and Skip buttons */}
            {selectedEntry.status === QueueStatus.CALLING && (
              <>
                <TouchableOpacity
                  style={[styles.actionButton, styles.callButton]}
                  onPress={() => {
                    onRecallPatient(selectedEntry.id);
                    onClose();
                  }}
                  activeOpacity={0.8}
                >
                  <MaterialIcons name="refresh" size={16} color={appointmentTheme.colors.white} />
                  <Text style={styles.actionButtonText}>Recall</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[styles.actionButton, styles.skipButton]}
                  onPress={() => {
                    onSkipPatient(selectedEntry.id);
                    onClose();
                  }}
                  activeOpacity={0.8}
                >
                  <MaterialIcons name="skip-next" size={16} color={appointmentTheme.colors.white} />
                  <Text style={styles.actionButtonText}>Skip</Text>
                </TouchableOpacity>
              </>
            )}

            {/* SERVING -> Finish Consultation or Mark as Done */}
            {selectedEntry.status === QueueStatus.SERVING && (
              <>
                <TouchableOpacity
                  style={[styles.actionButton, styles.finishButton]}
                  onPress={() => {
                    onFinishConsultation(selectedEntry.id);
                    onClose();
                  }}
                  activeOpacity={0.8}
                >
                  <MaterialIcons name="check-circle" size={16} color={appointmentTheme.colors.white} />
                  <Text style={styles.actionButtonText}>Finish Consultation</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[styles.actionButton, styles.doneButton]}
                  onPress={() => {
                    onMarkAsDone(selectedEntry.id);
                    onClose();
                  }}
                  activeOpacity={0.8}
                >
                  <MaterialIcons name="done" size={16} color={appointmentTheme.colors.white} />
                  <Text style={styles.actionButtonText}>Mark as Done</Text>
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
    backgroundColor: appointmentTheme.colors.background.modal,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Platform.OS === 'web' ? appointmentTheme.spacing.lg : appointmentTheme.spacing.md,
  },
  modalContent: {
    backgroundColor: appointmentTheme.colors.white,
    borderRadius: appointmentTheme.borderRadius.lg,
    width: Platform.OS === 'web' ? '85%' : '96%',
    maxWidth: Platform.OS === 'web' ? 600 : '100%',
    height: Platform.OS === 'web' ? '85%' : '90%',
    maxHeight: Platform.OS === 'web' ? '85%' : '90%',
    ...appointmentTheme.shadows.xl,
    borderWidth: 1,
    borderColor: appointmentTheme.colors.border,
    overflow: 'hidden',
    flexDirection: 'column',
  },
  headerSection: {
    position: 'relative',
    alignItems: 'center',
    paddingVertical: appointmentTheme.spacing.sm,
    paddingHorizontal: appointmentTheme.spacing.md,
    borderBottomWidth: 0.5,
    borderBottomColor: appointmentTheme.colors.border,
    flexShrink: 0,
  },
  closeButton: {
    position: 'absolute',
    top: appointmentTheme.spacing.xs,
    right: appointmentTheme.spacing.sm,
    padding: appointmentTheme.spacing.xs,
  },
  headerTitle: {
    fontSize: appointmentTheme.typography.sizes.md,
    fontWeight: appointmentTheme.typography.weights.bold,
    color: appointmentTheme.colors.text.primary,
    marginBottom: 1,
  },
  headerSubtitle: {
    fontSize: appointmentTheme.typography.sizes.xs,
    color: appointmentTheme.colors.text.secondary,
    textAlign: 'center',
    lineHeight: 14,
  },
  scrollView: {
    flex: 1,
    minHeight: 0,
  },
  scrollContent: {
    padding: appointmentTheme.spacing.md,
    paddingTop: appointmentTheme.spacing.xs,
    paddingBottom: appointmentTheme.spacing.xs,
  },
  patientTypeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    paddingHorizontal: appointmentTheme.spacing.sm,
    borderRadius: appointmentTheme.borderRadius.sm,
    marginBottom: appointmentTheme.spacing.xs,
    gap: 4,
    borderWidth: 1,
    alignSelf: 'center',
  },
  primaryBadgeContainer: {
    backgroundColor: '#DBEAFE',
    borderColor: '#3B82F6',
  },
  dependentBadgeContainer: {
    backgroundColor: '#FEF3C7',
    borderColor: '#F59E0B',
  },
  patientTypeBadgeText: {
    fontSize: appointmentTheme.typography.sizes.xs,
    fontWeight: appointmentTheme.typography.weights.bold,
    color: '#1E40AF',
    letterSpacing: 0.3,
  },
  patientCard: {
    marginTop: 0,
    marginBottom: appointmentTheme.spacing.sm,
    padding: appointmentTheme.spacing.sm,
    backgroundColor: appointmentTheme.colors.background.secondary,
    borderRadius: appointmentTheme.borderRadius.md,
    borderWidth: 1,
    borderColor: appointmentTheme.colors.border,
    ...appointmentTheme.shadows.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: appointmentTheme.spacing.sm,
  },
  cardTitle: {
    fontSize: appointmentTheme.typography.sizes.md,
    fontWeight: appointmentTheme.typography.weights.semibold,
    color: appointmentTheme.colors.text.primary,
  },
  dependentBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: appointmentTheme.spacing.sm,
    paddingVertical: 4,
    borderRadius: appointmentTheme.borderRadius.sm,
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  primaryBadge: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: appointmentTheme.spacing.sm,
    paddingVertical: 4,
    borderRadius: appointmentTheme.borderRadius.sm,
    borderWidth: 1,
    borderColor: '#3B82F6',
  },
  dependentBadgeText: {
    fontSize: appointmentTheme.typography.sizes.sm,
    fontWeight: appointmentTheme.typography.weights.bold,
    color: '#92400E',
    letterSpacing: 0.5,
  },
  dependentBadgeTextSmall: {
    fontSize: appointmentTheme.typography.sizes.xs,
    fontWeight: appointmentTheme.typography.weights.bold,
    color: '#92400E',
    letterSpacing: 0.3,
  },
  primaryBadgeTextSmall: {
    fontSize: appointmentTheme.typography.sizes.xs,
    fontWeight: appointmentTheme.typography.weights.bold,
    color: '#1E40AF',
    letterSpacing: 0.3,
  },
  patientInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: appointmentTheme.spacing.sm,
  },
  patientDetails: {
    flex: 1,
    marginLeft: appointmentTheme.spacing.sm,
  },
  patientName: {
    fontSize: appointmentTheme.typography.sizes.md,
    fontWeight: appointmentTheme.typography.weights.bold,
    color: appointmentTheme.colors.text.primary,
    marginBottom: 3,
    lineHeight: 20,
  },
  patientType: {
    fontSize: appointmentTheme.typography.sizes.xs,
    color: appointmentTheme.colors.text.secondary,
    marginBottom: 2,
    lineHeight: 16,
  },
  patientSubtitle: {
    fontSize: appointmentTheme.typography.sizes.xs,
    color: appointmentTheme.colors.text.secondary,
    lineHeight: 16,
  },
  primaryInfoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: appointmentTheme.spacing.xs,
    marginBottom: appointmentTheme.spacing.xs,
  },
  primaryDetails: {
    flex: 1,
    marginLeft: appointmentTheme.spacing.sm,
  },
  primaryName: {
    fontSize: appointmentTheme.typography.sizes.sm,
    fontWeight: appointmentTheme.typography.weights.bold,
    color: appointmentTheme.colors.text.primary,
    marginBottom: 2,
    lineHeight: 18,
  },
  primarySubtitle: {
    fontSize: appointmentTheme.typography.sizes.xs,
    color: appointmentTheme.colors.text.secondary,
    lineHeight: 14,
  },
  detailsCard: {
    marginBottom: appointmentTheme.spacing.sm,
    padding: appointmentTheme.spacing.sm,
    backgroundColor: appointmentTheme.colors.background.secondary,
    borderRadius: appointmentTheme.borderRadius.md,
    borderWidth: 1,
    borderColor: appointmentTheme.colors.border,
    ...appointmentTheme.shadows.sm,
  },
  queueInfoCard: {
    marginBottom: 4,
  },
  doctorInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: appointmentTheme.spacing.xs,
  },
  doctorTextInfo: {
    flex: 1,
    marginLeft: appointmentTheme.spacing.sm,
  },
  doctorName: {
    fontSize: appointmentTheme.typography.sizes.sm,
    fontWeight: appointmentTheme.typography.weights.bold,
    color: appointmentTheme.colors.text.primary,
    marginBottom: 1,
  },
  doctorSpecialization: {
    fontSize: appointmentTheme.typography.sizes.xs,
    color: appointmentTheme.colors.text.secondary,
    fontStyle: 'italic',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: appointmentTheme.spacing.sm,
  },
  reasonRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: appointmentTheme.spacing.xs,
    paddingTop: appointmentTheme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: appointmentTheme.colors.border,
  },
  detailIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: appointmentTheme.colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: appointmentTheme.spacing.sm,
  },
  detailIconEmail: {
    backgroundColor: '#05966915',
  },
  detailIconPhone: {
    backgroundColor: '#10B98115',
  },
  detailIconLocation: {
    backgroundColor: '#EF444415',
  },
  detailIconBirthday: {
    backgroundColor: '#EC489915',
  },
  detailIconFamily: {
    backgroundColor: '#F59E0B15',
  },
  detailIconQueue: {
    backgroundColor: '#3B82F615',
  },
  detailIconType: {
    backgroundColor: '#8B5CF615',
  },
  detailIconTime: {
    backgroundColor: '#06B6D415',
  },
  detailIconNote: {
    backgroundColor: '#6366F115',
  },
  detailIconText: {
    fontSize: appointmentTheme.typography.sizes.sm,
    fontWeight: appointmentTheme.typography.weights.bold,
    color: appointmentTheme.colors.primary,
  },
  detailContent: {
    flex: 1,
  },
  detailLabel: {
    fontSize: appointmentTheme.typography.sizes.xs,
    fontWeight: appointmentTheme.typography.weights.semibold,
    color: appointmentTheme.colors.text.secondary,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    marginBottom: 1,
  },
  detailValue: {
    fontSize: appointmentTheme.typography.sizes.sm,
    fontWeight: appointmentTheme.typography.weights.semibold,
    color: appointmentTheme.colors.text.primary,
    lineHeight: 18,
  },
  detailValueTime: {
    fontSize: appointmentTheme.typography.sizes.sm,
    fontWeight: appointmentTheme.typography.weights.semibold,
    color: appointmentTheme.colors.text.secondary,
    marginTop: 2,
    lineHeight: 16,
  },
  reasonValue: {
    fontSize: appointmentTheme.typography.sizes.sm,
    color: appointmentTheme.colors.text.secondary,
    fontStyle: 'italic',
    lineHeight: 20,
  },
  statusBadge: {
    paddingHorizontal: appointmentTheme.spacing.sm,
    paddingVertical: 4,
    borderRadius: appointmentTheme.borderRadius.sm,
    alignSelf: 'flex-start',
  },
  statusText: {
    fontSize: appointmentTheme.typography.sizes.xs,
    fontWeight: appointmentTheme.typography.weights.bold,
    color: appointmentTheme.colors.white,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  actionButtonsContainer: {
    flexDirection: 'row',
    paddingVertical: appointmentTheme.spacing.md,
    paddingHorizontal: appointmentTheme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: appointmentTheme.colors.border,
    gap: appointmentTheme.spacing.xs,
    flexShrink: 0,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: appointmentTheme.spacing.sm,
    paddingHorizontal: appointmentTheme.spacing.sm,
    borderRadius: appointmentTheme.borderRadius.sm,
    gap: 6,
    ...appointmentTheme.shadows.sm,
  },
  actionButtonText: {
    fontSize: appointmentTheme.typography.sizes.xs,
    fontWeight: appointmentTheme.typography.weights.bold,
    color: appointmentTheme.colors.white,
  },
  arrivedButton: {
    backgroundColor: appointmentTheme.colors.success,
  },
  callButton: {
    backgroundColor: appointmentTheme.colors.primary,
  },
  skipButton: {
    backgroundColor: appointmentTheme.colors.status.noShow,
  },
  finishButton: {
    backgroundColor: appointmentTheme.colors.status.inProgress,
  },
  doneButton: {
    backgroundColor: appointmentTheme.colors.text.secondary,
  },
});
