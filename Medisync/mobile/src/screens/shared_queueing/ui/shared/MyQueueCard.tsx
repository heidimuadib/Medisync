import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, Platform } from 'react-native';
import { Bell, Clock, Users, User, Baby, AlertCircle, Plus, SkipForward, Loader } from 'lucide-react-native';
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
    if (minutes <= 15) return MediSyncColors.status.success; // Green - short wait
    if (minutes <= 30) return MediSyncColors.status.warning; // Orange - medium wait
    return MediSyncColors.status.error; // Red - long wait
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
        icon: AlertCircle,
        title: 'Skipped for Now',
        subtitle: 'Please wait to be called again or rejoin the queue',
        color: MediSyncColors.status.warning,
        borderColor: `${MediSyncColors.status.warning}33`, // 20% opacity
      };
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
        color: MediSyncColors.primary.main,
        borderColor: `${MediSyncColors.primary.main}26`, // 15% opacity
      };
    }
    
    // PRIORITY 4: Not in queue - Professional blue for ready state
    return {
      icon: Plus,
      title: 'Ready to Join',
      subtitle: 'Tap below to join the queue',
      color: MediSyncColors.primary.main,
      borderColor: `${MediSyncColors.primary.main}26`, // 15% opacity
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
    }]}>
      {/* Header Section */}
      <View style={styles.header}>
        <View style={[styles.iconContainer, { backgroundColor: statusInfo.color }]}>
          <StatusIcon size={18} {...({ color: MediSyncColors.neutral.white } as any)} />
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
            <Text style={styles.queueNumberText}>Q-{displayQueueNumber}</Text>
          </View>
        )}
      </View>
      
      <Text style={styles.statusSubtitle}>{statusInfo.subtitle}</Text>
      
      {isInQueue && displayDoctorName && (
        <View style={styles.doctorInfo}>
          <User size={14} {...({ color: MediSyncColors.neutral.gray500 } as any)} style={{ marginRight: 6 }} />
          <Text style={styles.doctorLabel}>Doctor:</Text>
          <Text style={styles.doctorName}>Dr. {displayDoctorName}</Text>
        </View>
      )}

      {/* Enhanced Patient Information for Dependent Patients */}
      {isInQueue && isDependentPatient && patient && (
        <>
          <View style={styles.patientInfoHeader}>
            <Baby size={14} {...({ color: MediSyncColors.secondary.dark } as any)} style={{ marginRight: 6 }} />
            <Text style={styles.patientInfoTitle}>For:</Text>
            <Text style={styles.patientInfoValue}>
              {patient.firstName} {patient.lastName} ({getRelationshipLabel(patient.relationshipToUser || 'SELF')}, {patient.dateOfBirth ? calculateAge(patient.dateOfBirth) : 'N/A'} years old)
            </Text>
          </View>
          <View style={styles.patientInfoRow}>
            <User size={12} {...({ color: MediSyncColors.secondary.dark } as any)} style={{ marginRight: 6 }} />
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
              <Users size={12} {...({ color: MediSyncColors.secondary.dark } as any)} style={{ marginRight: 6 }} />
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
                <Clock size={14} {...({ color: MediSyncColors.neutral.gray500 } as any)} style={{ marginRight: 6 }} />
                <Text style={styles.waitTimeLabel}>Estimated Wait</Text>
              </View>
              <View style={[styles.waitTimeBadge, { backgroundColor: getWaitTimeColor(estimatedWait) }]}>
                <Text style={styles.waitTimeText}>{formatTime(estimatedWait)}</Text>
              </View>
            </View>
            <Text style={styles.waitTimeMessage}>{getWaitTimeMessage(estimatedWait)}</Text>
            {displayPeopleAhead !== undefined && displayPeopleAhead > 0 && (
              <View style={styles.queuePositionRow}>
                <Users size={12} {...({ color: MediSyncColors.neutral.gray400 } as any)} style={{ marginRight: 4 }} />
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
    backgroundColor: 'transparent',
    borderRadius: 20,
    padding: 18,
    marginHorizontal: 16,
    marginBottom: 12,
    borderWidth: 1.5,
    shadowColor: MediSyncColors.shadow.secondary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
    overflow: 'hidden',
    ...Platform.select({
      web: {
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        boxShadow: `0 4px 16px ${MediSyncColors.shadow.secondary}`,
        ':hover': {
          boxShadow: `0 6px 20px ${MediSyncColors.shadow.secondary}`,
        },
      },
    }),
  },
  container: {
    backgroundColor: 'transparent',
    borderRadius: 18,
    padding: 14,
    marginHorizontal: 16,
    marginBottom: 12,
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
    overflow: 'visible',
    position: 'relative',
    borderWidth: 0,
    ...Platform.select({
      web: {
        background: 'transparent',
        transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
      },
    }),
  },
  gradientOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '100%',
    backgroundColor: 'transparent',
    ...Platform.select({
      web: {
        background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.04) 0%, rgba(96, 165, 250, 0.02) 25%, transparent 50%)',
      },
    }),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    shadowColor: MediSyncColors.primary.main,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
    ...Platform.select({
      web: {
        background: `linear-gradient(135deg, ${MediSyncColors.primary.light} 0%, ${MediSyncColors.primary.main} 50%, ${MediSyncColors.primary.dark} 100%)`,
        boxShadow: `0 4px 16px ${MediSyncColors.shadow.primary}, 0 0 0 3px ${MediSyncColors.shadow.light}, inset 0 1px 0 rgba(255, 255, 255, 0.5)`,
      },
    }),
  },
  titleContainer: { flex: 1 },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: MediSyncColors.neutral.gray900,
    marginBottom: 3,
    letterSpacing: -0.5,
    lineHeight: 24,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
    ...Platform.select({
      web: {
        background: `linear-gradient(135deg, ${MediSyncColors.primary.dark} 0%, ${MediSyncColors.primary.main} 50%, ${MediSyncColors.primary.light} 100%)`,
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        backgroundClip: 'text',
      },
    }),
  },
  subtitle: {
    fontSize: 11,
    color: MediSyncColors.neutral.gray500,
    fontWeight: '600',
    letterSpacing: 0.1,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  content: {
    paddingLeft: 0,
    position: 'relative',
    zIndex: 1,
  },
  statusCard: {
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    ...Platform.select({
      web: {
        background: 'transparent',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
      },
    }),
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  statusTitle: {
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: -0.5,
    lineHeight: 24,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  queueNumberBadge: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 18,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
    ...Platform.select({
      web: {
        border: '1px solid rgba(255, 255, 255, 0.4)',
        boxShadow: '0 3px 12px rgba(0, 0, 0, 0.15), inset 0 1px 0 rgba(255, 255, 255, 0.4)',
      },
    }),
  },
  queueNumberText: {
    color: MediSyncColors.neutral.white,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.3,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  statusSubtitle: {
    fontSize: 14,
    color: MediSyncColors.neutral.gray600,
    fontWeight: '600',
    marginBottom: 12,
    marginTop: 2,
    letterSpacing: 0.2,
    lineHeight: 20,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  doctorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 12,
  },
  doctorLabel: {
    fontSize: 13,
    color: MediSyncColors.neutral.gray500,
    fontWeight: '600',
    marginRight: 8,
    letterSpacing: 0.1,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  doctorName: {
    fontSize: 14,
    color: MediSyncColors.neutral.gray800,
    fontWeight: '800',
    letterSpacing: -0.2,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  emptyText: {
    fontSize: 14,
    color: MediSyncColors.neutral.gray600,
    fontWeight: '600',
    textAlign: 'left',
    marginTop: 8,
    marginBottom: 4,
    letterSpacing: 0.1,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  emptySubtext: {
    fontSize: 12,
    color: MediSyncColors.neutral.gray500,
    textAlign: 'left',
    lineHeight: 18,
    marginBottom: 12,
    fontWeight: '500',
    letterSpacing: 0.1,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  actionContainer: {
    alignItems: 'center',
    marginTop: 12,
  },
  joinButton: {
    backgroundColor: MediSyncColors.primary.main,
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 16,
    marginTop: 12,
    alignSelf: 'center',
    shadowColor: MediSyncColors.primary.main,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
    ...Platform.select({
      web: {
        background: `linear-gradient(135deg, ${MediSyncColors.primary.light} 0%, ${MediSyncColors.primary.main} 50%, ${MediSyncColors.primary.dark} 100%)`,
        border: '1px solid rgba(255, 255, 255, 0.3)',
        boxShadow: `0 4px 20px ${MediSyncColors.shadow.primary}, inset 0 1px 0 rgba(255, 255, 255, 0.4)`,
        transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
        ':hover': {
          transform: 'translateY(-2px)',
          boxShadow: `0 6px 28px ${MediSyncColors.shadow.primary}, inset 0 1px 0 rgba(255, 255, 255, 0.5)`,
        },
        ':active': {
          transform: 'translateY(0px)',
          boxShadow: `0 3px 12px ${MediSyncColors.shadow.primary}, inset 0 1px 0 rgba(255, 255, 255, 0.3)`,
        },
      },
    }),
  },
  joinButtonText: {
    color: MediSyncColors.neutral.white,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.4,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
    textAlign: 'center',
  },
  leaveButton: {
    backgroundColor: MediSyncColors.status.error,
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 16,
    marginTop: 12,
    alignSelf: 'center',
    shadowColor: MediSyncColors.status.error,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    ...Platform.select({
      web: {
        background: `linear-gradient(135deg, ${MediSyncColors.status.error} 0%, #DC2626 50%, #B91C1C 100%)`,
        boxShadow: `0 6px 20px ${MediSyncColors.shadow.dark}, inset 0 1px 0 rgba(255, 255, 255, 0.2)`,
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        ':hover': {
          transform: 'translateY(-1px)',
          boxShadow: `0 8px 24px ${MediSyncColors.shadow.dark}, inset 0 1px 0 rgba(255, 255, 255, 0.3)`,
        },
        ':active': {
          transform: 'translateY(0px)',
          boxShadow: `0 4px 12px ${MediSyncColors.shadow.dark}, inset 0 1px 0 rgba(255, 255, 255, 0.2)`,
        },
      },
    }),
  },
  leaveButtonText: {
    color: MediSyncColors.neutral.white,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.4,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
    textAlign: 'center',
  },
  waitTimeSection: {
    marginTop: 8,
    marginBottom: 12,
    padding: 14,
    backgroundColor: MediSyncColors.primary.lightest,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: `${MediSyncColors.primary.main}33`, // 20% opacity
    ...Platform.select({
      web: {
        background: MediSyncColors.primary.lightest,
      },
    }),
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
    fontSize: 12,
    color: MediSyncColors.neutral.gray600,
    fontWeight: '700',
    letterSpacing: 0.3,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  waitTimeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 2,
    ...Platform.select({
      web: {
        boxShadow: '0 1px 6px rgba(0, 0, 0, 0.15)',
      },
    }),
  },
  waitTimeText: {
    color: MediSyncColors.neutral.white,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.2,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  waitTimeMessage: {
    fontSize: 11,
    color: MediSyncColors.neutral.gray500,
    fontWeight: '600',
    marginBottom: 6,
    letterSpacing: 0.1,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  queuePositionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  queuePositionText: {
    fontSize: 10,
    color: MediSyncColors.neutral.gray400,
    fontWeight: '600',
    letterSpacing: 0.1,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  lastUpdatedText: {
    fontSize: 9,
    color: MediSyncColors.neutral.gray400,
    fontWeight: '500',
    letterSpacing: 0.1,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  waitTimeDisclaimer: {
    fontSize: 9,
    color: MediSyncColors.neutral.gray500,
    fontWeight: '500',
    fontStyle: 'italic',
    marginTop: 4,
    marginBottom: 4,
    letterSpacing: 0.1,
    lineHeight: 13,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  // Enhanced Patient Information Styles - Medical green theme for patient info
  patientInfoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 6,
  },
  patientInfoTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: MediSyncColors.secondary.dark,
    marginRight: 8,
    letterSpacing: 0.2,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  patientInfoValue: {
    fontSize: 13,
    fontWeight: '600',
    color: MediSyncColors.secondary.dark,
    flex: 1,
    letterSpacing: 0.1,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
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
    color: MediSyncColors.secondary.dark,
    marginRight: 8,
    letterSpacing: 0.1,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  leaveButtonDisabled: {
    opacity: 0.4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: MediSyncColors.background.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      web: {
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
      },
    }),
  },
  modalContentWarning: {
    backgroundColor: MediSyncColors.background.card,
    borderRadius: 16,
    padding: 24,
    marginHorizontal: 20,
    maxWidth: 340,
    alignItems: 'center',
    shadowColor: MediSyncColors.neutral.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
    borderWidth: 1,
    borderColor: MediSyncColors.border.light,
    ...Platform.select({
      web: {
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        boxShadow: `0 4px 24px ${MediSyncColors.shadow.dark}, inset 0 1px 0 ${MediSyncColors.neutral.white}`,
      },
    }),
  },
  modalWarningTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: MediSyncColors.status.error,
    marginBottom: 8
  },
  modalWarningText: {
    fontSize: 14,
    color: MediSyncColors.neutral.gray700,
    marginBottom: 16,
    textAlign: 'center',
  },
  modalWarningButton: {
    backgroundColor: MediSyncColors.primary.main,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    shadowColor: MediSyncColors.primary.main,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
    ...Platform.select({
      web: {
        background: `linear-gradient(135deg, ${MediSyncColors.primary.light} 0%, ${MediSyncColors.primary.main} 50%, ${MediSyncColors.primary.dark} 100%)`,
        boxShadow: `0 2px 10px ${MediSyncColors.shadow.primary}`,
      },
    }),
  },
  modalWarningButtonText: {
    color: MediSyncColors.neutral.white,
    fontWeight: '600',
    fontSize: 14,
  },
});

export default MyQueueCard;

