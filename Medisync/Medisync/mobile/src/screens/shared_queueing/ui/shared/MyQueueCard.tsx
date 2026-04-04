import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, Platform, ActivityIndicator } from 'react-native';
import { Bell, Clock, Users, User, Baby, AlertCircle, Plus, SkipForward, Loader } from 'lucide-react-native';
import { QueueStatus } from '../../types/queue.types';
import { GSYPharmaColors } from '../../theme';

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
  onDismissSkipped?: () => void;
  showMockup?: boolean;
  isStaffMode?: boolean;
  isQueuedWithOtherDoctor?: boolean;
  otherDoctorName?: string;
  isLoading?: boolean;
  isDoctorClosed?: boolean;
  doctorClosedReason?: string | null;
  containerStyle?: any;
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
  onDismissSkipped,
  showMockup = false,
  isStaffMode = false,
  isQueuedWithOtherDoctor = false,
  otherDoctorName,
  isLoading = false,
  isDoctorClosed = false,
  doctorClosedReason = null,
  containerStyle,
}) => {
  // Normalize status to a safe object to avoid crashes when status is null/undefined/enum
  const safeStatus = (() => {
    if (status === undefined || status === null) return { joined: false };
    if (typeof status === 'object' && 'joined' in status) return status as any;
    // status is enum
    const isIn = status === QueueStatus.WAITING || status === QueueStatus.SERVING || status === QueueStatus.SKIPPED;
    return { joined: isIn, status };
  })();

  // Mock data for demonstration - show as upcoming (waiting in queue)
  const mockStatus = showMockup ? QueueStatus.WAITING : safeStatus;
  const mockQueueNumber = showMockup ? '102' : queueNumber;
  const mockPosition = showMockup ? 2 : position;
  const mockDoctorName = showMockup ? 'Cruz' : doctorName;
  const mockEtaMinutes = showMockup ? 25 : etaMinutes;
  const mockPeopleAhead = showMockup ? 2 : peopleAhead;

  const displayStatus = showMockup ? mockStatus : safeStatus;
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
  const currentStatusValue = isStatusObject ? (displayStatus as any).status : displayStatus;
  const isSkipped = currentStatusValue === QueueStatus.SKIPPED;
  const isInQueue = isStatusObject
    ? (displayStatus as any).joined || currentStatusValue === QueueStatus.SERVING || isSkipped
    : (displayStatus === QueueStatus.WAITING || displayStatus === QueueStatus.SERVING || displayStatus === QueueStatus.SKIPPED);

  const isCalled = currentStatusValue === QueueStatus.SERVING;
  const isServing = currentStatusValue === QueueStatus.SERVING;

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
    if (minutes <= 15) return GSYPharmaColors.status.success; // Green - short wait
    if (minutes <= 30) return GSYPharmaColors.status.warning; // Orange - medium wait
    return GSYPharmaColors.status.error; // Red - long wait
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
    if (isSkipped) {
      return {
        icon: AlertCircle,
        title: 'Skipped or Missed',
        subtitle: 'You were marked as skipped because you were not available when called.',
        color: GSYPharmaColors.status.warning,
        borderColor: `${GSYPharmaColors.status.warning}33`, // 20% opacity
      };
    }
    }

    // PRIORITY 2: If SERVING/CALLED, show serving status - Medical teal for active consultation
    if (isCalled || isServing) {
      const medicalTeal = '#06B6D4'; // Medical teal - professional and calming
      return {
        icon: Bell,
        title: 'Now Serving',
        subtitle: 'You are currently with the doctor',
        color: medicalTeal,
        borderColor: `${medicalTeal}33`, // 20% opacity
      };
    }

    // PRIORITY 3: If in queue (WAITING), show queue status - Calming blue for waiting
    if (isInQueue && !isSkipped) {
      return {
        icon: Clock,
        title: 'Waiting in Queue',
        subtitle: `Position ${computedPosition ?? 'N/A'} • Please wait to be called`,
        color: GSYPharmaColors.primary.main,
        borderColor: `${GSYPharmaColors.primary.main}26`, // 15% opacity
      };
    }

    // PRIORITY 4: If DOCTOR IS CLOSED, show closed status
    if (isDoctorClosed) {
      return {
        icon: AlertCircle,
        title: 'Clinic Closed',
        subtitle: doctorClosedReason || 'The doctor is not accepting patients at this time',
        color: GSYPharmaColors.status.error,
        borderColor: `${GSYPharmaColors.status.error}33`, // 20% opacity
      };
    }

    // PRIORITY 5: Not in queue - Professional blue for ready state
    return {
      icon: Plus,
      title: 'Ready to Join',
      subtitle: 'Tap below to join the queue',
      color: GSYPharmaColors.primary.main,
      borderColor: `${GSYPharmaColors.primary.main}26`, // 15% opacity
    };
  };

  const statusInfo = getStatusInfo();
  const StatusIcon = statusInfo.icon;

  // Leave button logic
  const handlePressLeave = () => {
    if (isServing) {
      setShowLeaveWarning(true);
      return;
    }
    onLeaveQueue();
  };

  return (
    <View style={[styles.mainContainer, {
      borderColor: statusInfo.borderColor,
    }, containerStyle]}>
      {/* Header Section */}
      <View style={styles.header}>
        <View style={[styles.iconContainer, { backgroundColor: statusInfo.color }]}>
          <StatusIcon size={18} {...({ color: GSYPharmaColors.neutral.white } as any)} />
        </View>
        <View style={styles.titleContainer}>
          <Text style={styles.title}>My Queue Status</Text>
          <Text style={styles.subtitle}>Your current position</Text>
        </View>
      </View>

      {/* Status Section */}
      <View style={styles.statusHeader}>
        <Text style={[styles.statusTitle, { color: statusInfo.color }]}>{statusInfo.title}</Text>
        {isInQueue && displayQueueNumber && (
          <View style={[styles.queueNumberBadge, { backgroundColor: statusInfo.color }]}>
            <Text style={styles.queueNumberText}>
              {String(displayQueueNumber).startsWith('MS-') || String(displayQueueNumber).startsWith('Q-')
                ? displayQueueNumber
                : `Q-${displayQueueNumber}`}
            </Text>
          </View>
        )}
      </View>

      <Text style={styles.statusSubtitle}>{statusInfo.subtitle}</Text>

      {isInQueue && displayDoctorName && (
        <View style={styles.doctorInfo}>
          <User size={14} {...({ color: GSYPharmaColors.neutral.gray500 } as any)} style={{ marginRight: 6 }} />
          <Text style={styles.doctorLabel}>Doctor:</Text>
          <Text style={styles.doctorName}>Dr. {displayDoctorName}</Text>
        </View>
      )}

      {/* Enhanced Patient Information for Dependent Patients */}
      {isInQueue && isDependentPatient && patient && (
        <>
          <View style={styles.patientInfoHeader}>
            <Baby size={14} {...({ color: GSYPharmaColors.secondary.dark } as any)} style={{ marginRight: 6 }} />
            <Text style={styles.patientInfoTitle}>For:</Text>
            <Text style={styles.patientInfoValue}>
              {patient.firstName} {patient.lastName} ({getRelationshipLabel(patient.relationshipToUser || 'SELF')}, {patient.dateOfBirth ? calculateAge(patient.dateOfBirth) : 'N/A'} years old)
            </Text>
          </View>
          <View style={styles.patientInfoRow}>
            <User size={12} {...({ color: GSYPharmaColors.secondary.dark } as any)} style={{ marginRight: 6 }} />
            <Text style={styles.patientInfoLabel}>Managed by:</Text>
            <Text style={styles.patientInfoValue}>
              {patient.primaryUserFirstName && patient.primaryUserLastName
                ? `${patient.primaryUserFirstName} ${patient.primaryUserLastName}`
                : 'Primary Account Holder'
              }
            </Text>
          </View>
          {patient.gender && (
            <View style={styles.patientInfoRow}>
              <Users size={12} {...({ color: GSYPharmaColors.secondary.dark } as any)} style={{ marginRight: 6 }} />
              <Text style={styles.patientInfoLabel}>Gender:</Text>
              <Text style={styles.patientInfoValue}>
                {patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1).toLowerCase()}
              </Text>
            </View>
          )}
        </>
      )}

      {/* Estimated Wait Time */}
      {isInQueue && estimatedWait && (
        <View style={styles.waitTimeSection}>
          <View style={styles.waitTimeHeader}>
            <View style={styles.waitTimeLabelContainer}>
              <Clock size={14} {...({ color: GSYPharmaColors.neutral.gray500 } as any)} style={{ marginRight: 6 }} />
              <Text style={styles.waitTimeLabel}>Estimated Wait</Text>
            </View>
            <View style={[styles.waitTimeBadge, { backgroundColor: getWaitTimeColor(estimatedWait) }]}>
              <Text style={styles.waitTimeText}>{formatTime(estimatedWait)}</Text>
            </View>
          </View>
          <Text style={styles.waitTimeMessage}>{getWaitTimeMessage(estimatedWait)}</Text>
          {displayPeopleAhead !== undefined && displayPeopleAhead > 0 && (
            <View style={styles.queuePositionRow}>
              <Users size={12} {...({ color: GSYPharmaColors.neutral.gray400 } as any)} style={{ marginRight: 4 }} />
              <Text style={styles.queuePositionText}>
                {displayPeopleAhead} {displayPeopleAhead === 1 ? 'person' : 'people'} ahead of you
              </Text>
            </View>
          )}
          <Text style={styles.waitTimeDisclaimer}>
            * Actual wait time may vary depending on consultation duration
          </Text>
          <Text style={styles.lastUpdatedText}>
            Updated: {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
        </View>
      )}

      {!isInQueue && !isSkipped && (
        <>
          <Text style={styles.emptyText}>You are not currently in a queue.</Text>
          <Text style={styles.emptySubtext}>Join a queue to see your position and status.</Text>
        </>
      )}

      {/* Action Button */}
      {(() => {
        // If already queued with another doctor, only block if it's NOT a staff member
        if (isQueuedWithOtherDoctor && !isStaffMode) {
          return (
            <View style={styles.disabledButtonContainer}>
              <Text style={styles.disabledButtonText}>
                Already in Dr. {otherDoctorName || 'Another Doctor'}'s queue
              </Text>
            </View>
          );
        }

        if (isSkipped) {
          return (
            <View style={styles.skippedActionsContainer}>
              <TouchableOpacity
                style={[styles.rejoinButton, isLoading && styles.joinButtonDisabled]}
                onPress={onJoinQueue}
                disabled={isLoading}
              >
                {isLoading ? (
                  <ActivityIndicator color={GSYPharmaColors.neutral.white} size="small" />
                ) : (
                  <Text style={styles.rejoinButtonText}>Rejoin Queue</Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.dismissButton}
                onPress={onDismissSkipped}
                disabled={isLoading}
              >
                <Text style={styles.dismissButtonText}>Dismiss</Text>
              </TouchableOpacity>
            </View>
          );
        }

        // FIXED: Show "Leave Queue" button for queued patients (they're still in queue)
        if (isInQueue) {
          return (
            <TouchableOpacity
              style={[styles.leaveButton, (isServing || isLoading) && styles.leaveButtonDisabled]}
              onPress={handlePressLeave}
              disabled={isLoading || false}
              activeOpacity={0.7}
            >
              <Text style={styles.leaveButtonText}>{isStaffMode ? 'Remove Patient' : 'Leave Queue'}</Text>
            </TouchableOpacity>
          );
        }

        // If doctor is closed, show a disabled "Closed" button
        if (isDoctorClosed) {
          return (
            <View style={styles.disabledButtonContainer}>
              <Text style={styles.disabledButtonText}>Clinic Currently Closed</Text>
            </View>
          );
        }

        return (
          <TouchableOpacity 
            style={[styles.joinButton, isLoading && styles.joinButtonDisabled]} 
            onPress={onJoinQueue}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color={GSYPharmaColors.neutral.white} size="small" />
            ) : (
              <Text style={styles.joinButtonText}>{isStaffMode ? 'Create Entry' : 'Join Queue'}</Text>
            )}
          </TouchableOpacity>
        );
      })()}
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
  mainContainer: {
    backgroundColor: GSYPharmaColors.neutral.white,
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: GSYPharmaColors.border.light,
    shadowColor: GSYPharmaColors.shadow.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 8,
    overflow: 'hidden',
  },
  container: {
    backgroundColor: GSYPharmaColors.neutral.white,
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 16,
    shadowColor: GSYPharmaColors.neutral.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    overflow: 'visible',
    position: 'relative',
    borderWidth: 1,
    borderColor: GSYPharmaColors.border.light,
  },
  gradientOverlay: {
    display: 'none',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    shadowColor: GSYPharmaColors.primary.main,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 4,
    backgroundColor: GSYPharmaColors.primary.main,
  },
  titleContainer: { flex: 1 },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: GSYPharmaColors.neutral.gray900,
    marginBottom: 2,
    letterSpacing: -0.5,
    lineHeight: 24,
  },
  subtitle: {
    fontSize: 12,
    color: GSYPharmaColors.neutral.gray500,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  content: {
    paddingLeft: 0,
    position: 'relative',
    zIndex: 1,
  },
  statusCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    backgroundColor: GSYPharmaColors.neutral.gray50,
    borderWidth: 1,
    borderColor: GSYPharmaColors.border.light,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  statusTitle: {
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: -0.5,
    lineHeight: 28,
  },
  queueNumberBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    shadowColor: GSYPharmaColors.primary.main,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  queueNumberText: {
    color: GSYPharmaColors.neutral.white,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  statusSubtitle: {
    fontSize: 13,
    color: GSYPharmaColors.neutral.gray600,
    fontWeight: '500',
    marginBottom: 12,
    marginTop: 4,
    letterSpacing: 0.2,
    lineHeight: 18,
  },
  doctorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 12,
    padding: 10,
    backgroundColor: GSYPharmaColors.background.secondary,
    borderRadius: 10,
  },
  doctorLabel: {
    fontSize: 12,
    color: GSYPharmaColors.neutral.gray500,
    fontWeight: '600',
    marginRight: 6,
    letterSpacing: 0.1,
  },
  doctorName: {
    fontSize: 13,
    color: GSYPharmaColors.neutral.gray800,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  emptyText: {
    fontSize: 14,
    color: GSYPharmaColors.neutral.gray700,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 6,
    letterSpacing: -0.3,
  },
  emptySubtext: {
    fontSize: 13,
    color: GSYPharmaColors.neutral.gray500,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
    fontWeight: '500',
  },
  actionContainer: {
    alignItems: 'center',
    marginTop: 12,
  },
  joinButton: {
    backgroundColor: GSYPharmaColors.primary.main,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 16,
    marginTop: 8,
    alignSelf: 'stretch',
    shadowColor: GSYPharmaColors.primary.main,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
    alignItems: 'center',
  },
  joinButtonText: {
    color: GSYPharmaColors.neutral.white,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  disabledButtonContainer: {
    backgroundColor: GSYPharmaColors.neutral.gray200,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 16,
    marginTop: 8,
    alignSelf: 'stretch',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: GSYPharmaColors.neutral.gray300,
  },
  disabledButtonText: {
    color: GSYPharmaColors.neutral.gray500,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  joinButtonDisabled: {
    opacity: 0.6,
  },
  leaveButton: {
    backgroundColor: GSYPharmaColors.status.error,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 14,
    marginTop: 10,
    alignSelf: 'stretch',
    shadowColor: GSYPharmaColors.status.error,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 0,
    alignItems: 'center',
  },
  leaveButtonText: {
    color: GSYPharmaColors.neutral.white,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.4,
    textAlign: 'center',
  },
  skippedActionsContainer: {
    flexDirection: 'row',
    marginTop: 12,
    gap: 12,
  },
  rejoinButton: {
    flex: 2,
    backgroundColor: GSYPharmaColors.primary.main,
    paddingVertical: 14,
    borderRadius: 14,
    shadowColor: GSYPharmaColors.primary.main,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rejoinButtonText: {
    color: GSYPharmaColors.neutral.white,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  dismissButton: {
    flex: 1,
    backgroundColor: GSYPharmaColors.background.secondary,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: GSYPharmaColors.border.light,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dismissButtonText: {
    color: GSYPharmaColors.neutral.gray700,
    fontSize: 14,
    fontWeight: '700',
  },
  waitTimeSection: {
    marginTop: 12,
    marginBottom: 12,
    padding: 12,
    backgroundColor: GSYPharmaColors.primary.lightest,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: `${GSYPharmaColors.primary.main}20`,
  },
  waitTimeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  waitTimeLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  waitTimeLabel: {
    fontSize: 11,
    color: GSYPharmaColors.neutral.gray600,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  waitTimeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 2,
  },
  waitTimeText: {
    color: GSYPharmaColors.neutral.white,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  waitTimeMessage: {
    fontSize: 10,
    color: GSYPharmaColors.neutral.gray500,
    fontWeight: '600',
    marginBottom: 4,
    letterSpacing: 0.1,
  },
  queuePositionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  queuePositionText: {
    fontSize: 10,
    color: GSYPharmaColors.neutral.gray400,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  lastUpdatedText: {
    fontSize: 9,
    color: GSYPharmaColors.neutral.gray400,
    fontWeight: '500',
    letterSpacing: 0.1,
  },
  waitTimeDisclaimer: {
    fontSize: 9,
    color: GSYPharmaColors.neutral.gray500,
    fontWeight: '500',
    fontStyle: 'italic',
    marginTop: 4,
    marginBottom: 4,
    letterSpacing: 0.1,
    lineHeight: 13,
  },
  // Enhanced Patient Information Styles
  patientInfoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 6,
  },
  patientInfoTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: GSYPharmaColors.secondary.dark,
    marginRight: 8,
    letterSpacing: 0.2,
  },
  patientInfoValue: {
    fontSize: 13,
    fontWeight: '600',
    color: GSYPharmaColors.secondary.dark,
    flex: 1,
    letterSpacing: 0.1,
  },
  patientInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 4,
    paddingLeft: 20,
  },
  patientInfoLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: GSYPharmaColors.secondary.dark,
    marginRight: 8,
    letterSpacing: 0.1,
  },
  leaveButtonDisabled: {
    opacity: 0.4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: GSYPharmaColors.background.overlay,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalContentWarning: {
    backgroundColor: GSYPharmaColors.background.card,
    borderRadius: 16,
    padding: 24,
    marginHorizontal: 20,
    maxWidth: 340,
    alignItems: 'center',
    shadowColor: GSYPharmaColors.neutral.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
    borderWidth: 1,
    borderColor: GSYPharmaColors.border.light,
  },
  modalWarningTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: GSYPharmaColors.status.error,
    marginBottom: 8
  },
  modalWarningText: {
    fontSize: 14,
    color: GSYPharmaColors.neutral.gray700,
    marginBottom: 16,
    textAlign: 'center',
  },
  modalWarningButton: {
    backgroundColor: GSYPharmaColors.primary.main,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    shadowColor: GSYPharmaColors.primary.main,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  modalWarningButtonText: {
    color: GSYPharmaColors.neutral.white,
    fontWeight: '600',
    fontSize: 14,
  },
});

export default MyQueueCard;

