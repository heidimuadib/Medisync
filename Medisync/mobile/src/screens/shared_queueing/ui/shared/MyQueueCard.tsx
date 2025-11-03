import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal } from 'react-native';
import { QueueStatus } from '../../types/queue.types';
import { MediSyncColors } from '../../theme';

interface MyQueueCardProps {
  status: QueueStatus | { joined: boolean; status?: QueueStatus; queueNumber?: string; position?: number; etaMinutes?: number; peopleAhead?: number; patient?: any };
  queueNumber?: string;
  position?: number;
  doctorName?: string;
  etaMinutes?: number;
  peopleAhead?: number;
  patient?: {
    firstName?: string;
    lastName?: string;
    relationshipToUser?: string;
    dateOfBirth?: string;
    gender?: string;
    primaryUserFirstName?: string;
    primaryUserLastName?: string;
  };
  onJoinQueue: () => void;
  onLeaveQueue: () => void;
  showMockup?: boolean;
  isStaffMode?: boolean;
}

const MyQueueCard: React.FC<MyQueueCardProps> = ({
  status,
  queueNumber,
  position,
  doctorName,
  etaMinutes,
  peopleAhead,
  patient,
  onJoinQueue,
  onLeaveQueue,
  showMockup = false,
  isStaffMode = false,
}) => {
  // Mock data for demonstration - show as upcoming (waiting in queue)
  const mockStatus = showMockup ? QueueStatus.WAITING : status;
  const mockQueueNumber = showMockup ? '102' : queueNumber;
  const mockPosition = showMockup ? 2 : position;
  const mockDoctorName = showMockup ? 'Cruz' : doctorName;
  const mockEtaMinutes = showMockup ? 25 : etaMinutes;
  const mockPeopleAhead = showMockup ? 2 : peopleAhead;
  
  const displayStatus = showMockup ? mockStatus : status;
  const displayQueueNumber = showMockup ? mockQueueNumber : queueNumber;
  const displayPosition = showMockup ? mockPosition : position;
  const displayDoctorName = showMockup ? mockDoctorName : doctorName;
  const displayEtaMinutes = showMockup ? mockEtaMinutes : etaMinutes;
  const displayPeopleAhead = showMockup ? mockPeopleAhead : peopleAhead;
  
  const [currentTime, setCurrentTime] = useState(new Date());
  const [showLeaveWarning, setShowLeaveWarning] = useState(false);

  // Compute position fallback from peopleAhead when missing
  const computedPosition = (() => {
    if (!displayStatus) return undefined as number | undefined;
    const isObj = typeof displayStatus === 'object' && displayStatus !== null && 'joined' in displayStatus;
    const joined = isObj ? (displayStatus as any).joined : (displayStatus === QueueStatus.WAITING || displayStatus === QueueStatus.SERVING);
    if (!joined) return undefined;
    if (displayPosition && typeof displayPosition === 'number') return displayPosition;
    if (typeof displayPeopleAhead === 'number') return displayPeopleAhead + 1;
    return undefined;
  })();

  // Update time every minute for real-time display
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000); // Update every minute

    return () => clearInterval(interval);
  }, []);
  // Handle both object status (from PatientQueueContainer) and enum status
  const isStatusObject = typeof displayStatus === 'object' && displayStatus !== null && 'joined' in displayStatus;
  // Fix isInQueue logic: treat SKIPPED as still 'in queue' for display purposes
  const isSkipped = isStatusObject ? displayStatus.status === QueueStatus.SKIPPED : displayStatus === QueueStatus.SKIPPED;
  const isInQueue = isStatusObject
    ? displayStatus.joined || displayStatus.status === QueueStatus.SKIPPED
    : (displayStatus === QueueStatus.WAITING || displayStatus === QueueStatus.SERVING || displayStatus === QueueStatus.SKIPPED);

  const isCalled = isStatusObject ? displayStatus.status === QueueStatus.SERVING : displayStatus === QueueStatus.SERVING;
  const isServing = isStatusObject ? displayStatus.status === QueueStatus.SERVING : displayStatus === QueueStatus.SERVING;

  // Estimated wait time calculations
  const calculateEstimatedWait = () => {
    if (!isInQueue) return null;
    
    // Use provided ETA if available
    if (displayEtaMinutes !== undefined && displayEtaMinutes > 0) {
      return displayEtaMinutes;
    }
    
    // Calculate based on people ahead and average consultation time (15 min)
    if (displayPeopleAhead !== undefined && displayPeopleAhead > 0) {
      return displayPeopleAhead * 15;
    }
    
    return null;
  };

  const formatTime = (minutes: number) => {
    if (minutes < 60) {
      return `${Math.round(minutes)} min`;
    }
    
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = Math.round(minutes % 60);
    
    if (remainingMinutes === 0) {
      return `${hours}h`;
    }
    
    return `${hours}h ${remainingMinutes}m`;
  };

  const getWaitTimeColor = (minutes: number) => {
    if (minutes <= 15) return '#10b981'; // Green - short wait
    if (minutes <= 30) return '#f59e0b'; // Orange - medium wait
    return '#ef4444'; // Red - long wait
  };

  const getWaitTimeMessage = (minutes: number) => {
    if (minutes <= 5) return 'Almost your turn!';
    if (minutes <= 15) return 'Short wait ahead';
    if (minutes <= 30) return 'Moderate wait time';
    if (minutes <= 60) return 'Longer wait expected';
    return 'Extended wait time';
  };

  // Helper functions for patient relationship display
  const getRelationshipLabel = (relationship: string): string => {
    if (!relationship || relationship === 'SELF') return 'Self';
    return relationship.charAt(0).toUpperCase() + relationship.slice(1).toLowerCase();
  };

  const calculateAge = (dateOfBirth: string): string => {
    if (!dateOfBirth) return '';
    const today = new Date();
    const birthDate = new Date(dateOfBirth);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age.toString();
  };

  const isDependentPatient = patient?.relationshipToUser && patient.relationshipToUser !== 'SELF';

  const estimatedWait = calculateEstimatedWait();

  const getStatusInfo = () => {
    // PRIORITY 1: If SKIPPED, ALWAYS show skip status (regardless of joined state)
    if (isSkipped) {
      return {
        icon: '⏭️',
        title: 'You have been skipped',
        subtitle: 'Please wait to be called again',
        color: '#F59E0B',
        bgColor: '#FFFBEB',
        borderColor: '#FED7AA',
      };
    }
    
    // PRIORITY 2: If SERVING/CALLED, show serving status
    if (isCalled || isServing) {
      return {
        icon: '🔔',
        title: 'You\'re Up Next!',
        subtitle: 'Please proceed to the doctor',
        color: '#059669',
        bgColor: '#ECFDF5',
        borderColor: '#D1FAE5',
      };
    }
    
    // PRIORITY 3: If in queue (WAITING), show queue status
    if (isInQueue && !isSkipped) {
      return {
        icon: '⏳',
        title: 'In Queue',
        subtitle: `Position ${computedPosition ?? 'N/A'} in line`,
        color: '#3B82F6',
        bgColor: '#EFF6FF',
        borderColor: '#DBEAFE',
      };
    }
    
    // PRIORITY 4: Not in queue
    return {
      icon: '➕',
      title: 'Not in Queue',
      subtitle: 'Join a queue to see your position',
      color: '#6B7280',
      bgColor: '#F9FAFB',
      borderColor: '#E5E7EB',
    };
  };

  const statusInfo = getStatusInfo();

  // Leave button logic
  const handlePressLeave = () => {
    if (isServing) {
      setShowLeaveWarning(true);
      return;
    }
    onLeaveQueue();
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.iconContainer}>
          <Text style={styles.icon}>{statusInfo.icon}</Text>
        </View>
        <View style={styles.titleContainer}>
          <Text style={styles.title}>My Queue Status</Text>
          <Text style={styles.subtitle}>Your current position</Text>
        </View>
      </View>
      
      <View style={styles.content}>
        <View style={[styles.statusCard, { backgroundColor: statusInfo.bgColor, borderColor: statusInfo.borderColor }]}>
          <View style={styles.statusHeader}>
            <Text style={[styles.statusTitle, { color: statusInfo.color }]}>{statusInfo.title}</Text>
            {isInQueue && displayQueueNumber && (
              <View style={styles.queueNumberBadge}>
                <Text style={styles.queueNumberText}>Q-{displayQueueNumber}</Text>
              </View>
            )}
          </View>
          
          <Text style={styles.statusSubtitle}>{statusInfo.subtitle}</Text>
          
          {isInQueue && displayDoctorName && (
            <View style={styles.doctorInfo}>
              <Text style={styles.doctorLabel}>Doctor:</Text>
              <Text style={styles.doctorName}>Dr. {displayDoctorName}</Text>
            </View>
          )}

          {/* Enhanced Patient Information for Dependent Patients */}
          {isInQueue && isDependentPatient && patient && (
            <View style={styles.patientInfoSection}>
              <View style={styles.patientInfoHeader}>
                <Text style={styles.patientInfoTitle}>👶 For:</Text>
                <Text style={styles.patientInfoValue}>
                  {patient.firstName} {patient.lastName} ({getRelationshipLabel(patient.relationshipToUser || 'SELF')}, {patient.dateOfBirth ? calculateAge(patient.dateOfBirth) : 'N/A'} years old)
                </Text>
              </View>
              <View style={styles.patientInfoRow}>
                <Text style={styles.patientInfoLabel}>👤 Managed by:</Text>
                <Text style={styles.patientInfoValue}>
                  {patient.primaryUserFirstName && patient.primaryUserLastName
                    ? `${patient.primaryUserFirstName} ${patient.primaryUserLastName}`
                    : 'Primary Account Holder'
                  }
                </Text>
              </View>
              {patient.gender && (
                <View style={styles.patientInfoRow}>
                  <Text style={styles.patientInfoLabel}>⚥ Gender:</Text>
                  <Text style={styles.patientInfoValue}>
                    {patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1).toLowerCase()}
                  </Text>
                </View>
              )}
            </View>
          )}

          {/* Estimated Wait Time */}
          {isInQueue && estimatedWait && (
            <View style={styles.waitTimeSection}>
              <View style={styles.waitTimeHeader}>
                <Text style={styles.waitTimeLabel}>⏱️ Estimated Wait</Text>
                <View style={[styles.waitTimeBadge, { backgroundColor: getWaitTimeColor(estimatedWait) }]}>
                  <Text style={styles.waitTimeText}>{formatTime(estimatedWait)}</Text>
                </View>
              </View>
              <Text style={styles.waitTimeMessage}>{getWaitTimeMessage(estimatedWait)}</Text>
              {displayPeopleAhead !== undefined && displayPeopleAhead > 0 && (
                <Text style={styles.queuePositionText}>
                  {displayPeopleAhead} {displayPeopleAhead === 1 ? 'person' : 'people'} ahead of you
                </Text>
              )}
              <Text style={styles.lastUpdatedText}>
                Updated: {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </Text>
            </View>
          )}
          
          {!isInQueue && !isSkipped && (
            <View style={styles.emptyStateContainer}>
              <View style={styles.emptyState}>
                <Text style={styles.emptyText}>You are not currently in a queue.</Text>
                <Text style={styles.emptySubtext}>Join a queue to see your position and status.</Text>
              </View>
            </View>
          )}
        </View>
        
        <View style={styles.actionContainer}>
          {(() => {
            // FIXED: Show "Leave Queue" button for skipped patients (they're still in queue)
            if (isInQueue || isSkipped) {
              return (
                <TouchableOpacity
                  style={[styles.leaveButton, isServing && styles.leaveButtonDisabled]}
                  onPress={handlePressLeave}
                  disabled={false}
                  activeOpacity={0.7}
                >
                  <Text style={styles.leaveButtonText}>Leave Queue</Text>
                </TouchableOpacity>
              );
            }
            return (
              <TouchableOpacity style={styles.joinButton} onPress={onJoinQueue}>
                <Text style={styles.joinButtonText}>{isStaffMode ? 'Create Entry' : 'Join Queue'}</Text>
              </TouchableOpacity>
            );
          })()}
        </View>
      </View>
      {/* Modal for leave warning if serving */}
      <Modal transparent visible={showLeaveWarning} animationType="fade" onRequestClose={() => setShowLeaveWarning(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContentWarning}>
            <Text style={styles.modalWarningTitle}>Consultation in progress</Text>
            <Text style={styles.modalWarningText}>
              You can’t leave the queue while being attended by your doctor.
            </Text>
            <TouchableOpacity style={styles.modalWarningButton} onPress={() => setShowLeaveWarning(false)}>
              <Text style={styles.modalWarningButtonText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: MediSyncColors.background.card,
    borderRadius: 12,
    padding: 14,
    marginHorizontal: 8,
    marginBottom: 10,
    borderWidth: 2,
    borderColor: MediSyncColors.primary.main,
    shadowColor: MediSyncColors.shadow.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: MediSyncColors.primary.main,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    shadowColor: MediSyncColors.primary.main,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 1,
  },
  icon: {
    fontSize: 16,
    color: MediSyncColors.neutral.white,
  },
  titleContainer: { flex: 1 },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: MediSyncColors.neutral.gray900,
    marginBottom: 2,
  },
  subtitle: {
    fontSize: 11,
    color: MediSyncColors.neutral.gray500,
    fontWeight: '500',
  },
  content: {
    paddingLeft: 0,
  },
  statusCard: {
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    marginBottom: 6,
    backgroundColor: MediSyncColors.neutral.gray100,
    borderColor: MediSyncColors.border.light,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  statusTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: MediSyncColors.neutral.gray700,
    letterSpacing: -0.1,
  },
  queueNumberBadge: {
    backgroundColor: MediSyncColors.primary.main,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
  },
  queueNumberText: {
    color: MediSyncColors.neutral.white,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
  statusSubtitle: {
    fontSize: 11,
    color: MediSyncColors.neutral.gray500,
    fontWeight: '500',
    marginBottom: 6,
    marginTop: 0,
  },
  doctorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 4,
  },
  doctorLabel: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
    marginRight: 6,
  },
  doctorName: {
    fontSize: 12,
    color: '#111827',
    fontWeight: '600',
  },
  emptyStateContainer: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  emptyText: {
    fontSize: 13,
    color: '#374151',
    fontWeight: '500',
    textAlign: 'center',
    marginBottom: 4,
  },
  emptySubtext: {
    fontSize: 11,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 16,
  },
  actionContainer: {
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 4,
  },
  joinButton: {
    backgroundColor: '#374151',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  joinButtonText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
  leaveButton: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    marginTop: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  leaveButtonText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
  waitTimeSection: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  waitTimeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  waitTimeLabel: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '500',
  },
  waitTimeBadge: {
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
  },
  waitTimeText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '600',
  },
  waitTimeMessage: {
    fontSize: 10,
    color: '#6B7280',
    fontWeight: '500',
    marginBottom: 4,
  },
  queuePositionText: {
    fontSize: 9,
    color: '#9CA3AF',
    fontWeight: '500',
    marginBottom: 4,
  },
  lastUpdatedText: {
    fontSize: 8,
    color: '#9CA3AF',
    fontWeight: '400',
  },
  // Enhanced Patient Information Styles
  patientInfoSection: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#FEF3C7',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FCD34D',
  },
  patientInfoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  patientInfoTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#92400E',
    marginRight: 8,
    minWidth: 40,
  },
  patientInfoValue: {
    fontSize: 12,
    fontWeight: '500',
    color: '#B45309',
    flex: 1,
  },
  patientInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  patientInfoLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#92400E',
    marginRight: 8,
    minWidth: 100,
  },
  leaveButtonDisabled: {
    opacity: 0.4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalContentWarning: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 24,
    maxWidth: 320,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  modalWarningTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#DC2626',
    marginBottom: 8
  },
  modalWarningText: {
    fontSize: 14,
    color: '#374151',
    marginBottom: 16,
    textAlign: 'center',
  },
  modalWarningButton: {
    backgroundColor: '#374151',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 6,
  },
  modalWarningButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
});

export default MyQueueCard;
