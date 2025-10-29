import React, { useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Modal, 
  TouchableOpacity, 
  ScrollView, 
  Alert,
  Platform,
  Animated,
  Dimensions,
  StatusBar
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

const { width, height } = Dimensions.get('window');

export default function PatientDetailsModal({ 
  visible, 
  patient, 
  onClose, 
  onStartConsultation,
  onMarkCompleted,
  onMarkArrived 
}: PatientDetailsModalProps) {
  const slideAnim = useRef(new Animated.Value(20)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    if (visible) {
      StatusBar.setBarStyle('light-content', true);
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 50,
          friction: 7,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 0.9,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start(() => {
        StatusBar.setBarStyle('dark-content', true);
      });
    }
  }, [visible]);

  if (!patient) return null;

  const isCalling = patient.status === 'CALLING';
  const isArrived = patient.status === 'ARRIVED';
  const isServing = patient.status === 'SERVING';

  // Helper functions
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

  // Check if this is a dependent patient
  const isDependentPatient = patient.patient?.relationshipToUser && 
    patient.patient.relationshipToUser.toUpperCase() !== 'SELF';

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
      transparent={true}
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent={true}
    >
      <Animated.View style={[styles.backdrop, { opacity: fadeAnim }]}>
        <TouchableOpacity 
          style={styles.backdropTouchable} 
          activeOpacity={1} 
          onPress={onClose}
        />
      </Animated.View>
      
      <Animated.View 
        style={[
          styles.modalContainer,
          {
            opacity: fadeAnim,
          }
        ]}
      >
        <Animated.View style={[styles.dialog, { transform: [{ translateY: slideAnim }, { scale: scaleAnim }] }]}>
        <View style={styles.dialogContent}>
        <View style={styles.container}>
          {/* Enhanced Header with Gradient */}
          <View style={styles.header}>
            <View style={styles.headerGradient}>
              <View style={styles.headerContent}>
                <View style={styles.headerLeft}>
                  <View style={styles.patientAvatar}>
                    <Text style={styles.avatarText}>
                      {patient.patient?.firstName?.[0] || patient.patient_name?.[0] || 'P'}
                    </Text>
                  </View>
                  <View style={styles.headerTextContainer}>
                    <Text style={styles.title}>Patient Details</Text>
                    <Text style={styles.subtitle}>
                      {patient.patient?.firstName && patient.patient?.lastName 
                        ? `${patient.patient.firstName} ${patient.patient.lastName}`
                        : patient.patient_name || 'Unknown Patient'
                      }
                    </Text>
                  </View>
                </View>
                <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                  <Text style={styles.closeButtonText}>✕</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* User Type Indicator */}
            <View style={[styles.userTypeIndicator, isDependentPatient ? styles.dependentIndicator : styles.primaryIndicator]}>
              <Text style={[styles.userTypeText, isDependentPatient ? styles.dependentIndicatorText : styles.primaryIndicatorText]}>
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
                    {patient.patient?.firstName} {patient.patient?.lastName} ({getRelationshipLabel(patient.patient?.relationshipToUser || 'SELF')}, {patient.patient?.dateOfBirth ? calculateAge(patient.patient.dateOfBirth) : 'N/A'} years old)
                  </Text>
                </View>
                <View style={styles.dependentInfoRow}>
                  <Text style={styles.dependentLabel}>👤 Managed by:</Text>
                  <Text style={styles.dependentValue}>
                    {patient.patient?.primaryUserFirstName} {patient.patient?.primaryUserLastName}
                  </Text>
                </View>
                {patient.patient?.gender && (
                  <View style={styles.dependentInfoRow}>
                    <Text style={styles.dependentLabel}>⚥ Gender:</Text>
                    <Text style={styles.dependentValue}>{patient.patient.gender}</Text>
                  </View>
                )}
              </View>
            )}
            {/* Status Banner */}
            <View style={[
              styles.statusBanner,
              isCalling ? styles.callingBanner : 
              isArrived ? styles.arrivedBanner : 
              isServing ? styles.servingBanner : styles.waitingBanner
            ]}>
              <View style={styles.statusBannerContent}>
                <Text style={styles.statusBannerIcon}>
                  {isCalling ? '📞' : 
                   isArrived ? '✅' : 
                   isServing ? '🩺' : '⏳'}
                </Text>
                <View style={styles.statusBannerText}>
                  <Text style={styles.statusBannerTitle}>
                    {isCalling ? 'Patient Called' : 
                     isArrived ? 'Patient Arrived' : 
                     isServing ? 'In Consultation' : 'Waiting'}
                  </Text>
                  <Text style={styles.statusBannerSubtitle}>
                    {isCalling ? 'Ready for consultation' : 
                     isArrived ? 'Waiting to be called' : 
                     isServing ? 'Currently being served' : 'In queue'}
                  </Text>
                </View>
              </View>
            </View>

            {/* Patient Info Card */}
            <View style={styles.infoCard}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>📋 Patient Information</Text>
                <View style={styles.cardIcon}>
                  <Text style={styles.cardIconText}>👤</Text>
                </View>
              </View>

            <View style={styles.patientDetails}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>🔢 Queue Number:</Text>
                <Text style={styles.detailValue}>#{patient.queueNumber || patient.queue_number}</Text>
              </View>
              
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>👤 Patient Name:</Text>
                <Text style={styles.detailValue}>
                  {patient.patient?.firstName && patient.patient?.lastName 
                    ? `${patient.patient.firstName} ${patient.patient.lastName}`
                    : patient.patient_name || 'Unknown Patient'
                  }
                </Text>
              </View>

              {patient.patient?.email && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>📧 Email:</Text>
                  <Text style={styles.detailValue}>{patient.patient.email}</Text>
                </View>
              )}

              {patient.patient?.phoneNumber && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>📞 Phone:</Text>
                  <Text style={styles.detailValue}>{patient.patient.phoneNumber}</Text>
                </View>
              )}

              {patient.patient?.address && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>📍 Address:</Text>
                  <Text style={styles.detailValue}>{patient.patient.address}</Text>
                </View>
              )}

              {patient.patient?.dateOfBirth && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>🎂 Date of Birth:</Text>
                  <Text style={styles.detailValue}>
                    {new Date(patient.patient.dateOfBirth).toLocaleDateString()} ({calculateAge(patient.patient.dateOfBirth)} years old)
                  </Text>
                </View>
              )}

              {patient.patient?.gender && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>⚥ Gender:</Text>
                  <Text style={styles.detailValue}>{patient.patient.gender}</Text>
                </View>
              )}

              {isDependentPatient && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>👨‍👩‍👧‍👦 Relationship:</Text>
                  <Text style={styles.detailValue}>
                    {getRelationshipLabel(patient.patient?.relationshipToUser || 'SELF')}
                  </Text>
                </View>
              )}
              
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>📝 Visit Type:</Text>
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
                  <Text style={styles.detailLabel}>💭 Reason for Visit:</Text>
                  <Text style={styles.detailValue}>{patient.reasonForVisit || patient.reason_for_visit}</Text>
                </View>
              )}
              
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>⏰ Check-in Time:</Text>
                <Text style={styles.detailValue}>
                  {new Date(patient.checkInTime || patient.check_in_time).toLocaleString()}
                </Text>
              </View>
              
              {patient.consultation_start_time && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>🩺 Consultation Started:</Text>
                  <Text style={styles.detailValue}>
                    {new Date(patient.consultation_start_time).toLocaleString()}
                  </Text>
                </View>
              )}
            </View>
          </View>

            {/* Action Buttons */}
            <View style={styles.actionsCard}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>⚡ Quick Actions</Text>
                <View style={styles.cardIcon}>
                  <Text style={styles.cardIconText}>🎯</Text>
                </View>
              </View>
              
              <View style={styles.actionButtonsContainer}>
                {/* Only show Start Consultation if not SERVING (i.e., ARRIVED or CALLING) */}
                {!isServing && (
                  <TouchableOpacity 
                    style={[styles.actionButton, styles.primaryButton]} 
                    onPress={handleStartConsultation}
                    activeOpacity={0.8}
                  >
                    <View style={styles.actionButtonContent}>
                      <View style={styles.actionButtonText}>
                        <Text style={styles.primaryButtonText}>Start Consultation</Text>
                        <Text style={styles.actionButtonSubtext}>Patient will be set as "Now Serving"</Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                )}
                {isServing && (
                  <TouchableOpacity 
                    style={[styles.actionButton, styles.completeButton]} 
                    onPress={handleMarkCompleted}
                    activeOpacity={0.8}
                  >
                    <View style={styles.actionButtonContent}>
                      <View style={styles.actionButtonText}>
                        <Text style={styles.completeButtonText}>Mark as Completed</Text>
                        <Text style={styles.actionButtonSubtext}>Finish Consultation</Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                )}
                {/* Removed Mark as Arrived action for ARRIVED status so there's no redundancy. */}
              </View>
            </View>
          </ScrollView>
        </View>
        </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  backdropTouchable: {
    flex: 1,
  },
  modalContainer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  dialog: {
    width: '92%',
    maxWidth: 720,
    maxHeight: height * 0.85,
    backgroundColor: '#ffffff',
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 20,
    zIndex: 100,
  },
  dialogContent: {
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#ffffff',
  },
  container: {
    backgroundColor: '#f8fafc',
    width: '100%',
  },
  header: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  headerGradient: {
    backgroundColor: '#1e293b',
    paddingTop: 20,
    paddingBottom: 20,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  patientAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#3b82f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  avatarText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ffffff',
  },
  headerTextContainer: {
    flex: 1,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#cbd5e1',
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 18,
    color: '#ffffff',
    fontWeight: '600',
  },
  content: {
    padding: 24,
    maxHeight: height * 0.65,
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
  cardIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardIconText: {
    fontSize: 16,
  },
  statusBanner: {
    borderRadius: 16,
    marginBottom: 20,
    overflow: 'hidden',
  },
  callingBanner: {
    backgroundColor: '#fef3c7',
    borderLeftWidth: 4,
    borderLeftColor: '#f59e0b',
  },
  arrivedBanner: {
    backgroundColor: '#dcfce7',
    borderLeftWidth: 4,
    borderLeftColor: '#22c55e',
  },
  servingBanner: {
    backgroundColor: '#dbeafe',
    borderLeftWidth: 4,
    borderLeftColor: '#3b82f6',
  },
  waitingBanner: {
    backgroundColor: '#e0e7ff',
    borderLeftWidth: 4,
    borderLeftColor: '#6366f1',
  },
  statusBannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  statusBannerIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  statusBannerText: {
    flex: 1,
  },
  statusBannerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 2,
  },
  statusBannerSubtitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#64748b',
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
  actionButtonsContainer: {
    gap: 12,
  },
  actionButton: {
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  actionButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
  },
  actionButtonIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  actionButtonText: {
    flex: 1,
  },
  actionButtonSubtext: {
    fontSize: 12,
    fontWeight: '500',
    opacity: 0.8,
    marginTop: 2,
  },
  primaryButton: {
    backgroundColor: '#22c55e',
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  completeButton: {
    backgroundColor: '#0ea5e9',
  },
  completeButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryButton: {
    backgroundColor: '#f97316',
  },
  secondaryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  // Enhanced dependent section styles
  dependentSection: {
    backgroundColor: '#fef3c7',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#f59e0b',
  },
  dependentHeader: {
    marginBottom: 12,
  },
  dependentTitle: {
    fontSize: 16,
    fontWeight: '700',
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
    marginRight: 8,
  },
  dependentValue: {
    fontSize: 14,
    color: '#92400e',
    flex: 1,
    fontWeight: '500',
  },
  // User type indicator styles
  userTypeIndicator: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 16,
    alignSelf: 'center',
  },
  primaryIndicator: {
    backgroundColor: '#dbeafe',
    borderWidth: 1,
    borderColor: '#3b82f6',
  },
  dependentIndicator: {
    backgroundColor: '#fef3c7',
    borderWidth: 1,
    borderColor: '#f59e0b',
  },
  userTypeText: {
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  primaryIndicatorText: {
    color: '#1e40af',
  },
  dependentIndicatorText: {
    color: '#92400e',
  },
});
