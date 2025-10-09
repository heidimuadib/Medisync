import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { QueueStatus } from '../../types/queue.types';

interface MyQueueCardProps {
  status: QueueStatus | { joined: boolean; status?: QueueStatus; queueNumber?: string; position?: number; etaMinutes?: number; peopleAhead?: number };
  queueNumber?: string;
  position?: number;
  doctorName?: string;
  etaMinutes?: number;
  peopleAhead?: number;
  onJoinQueue: () => void;
  onLeaveQueue: () => void;
  showMockup?: boolean;
}

const MyQueueCard: React.FC<MyQueueCardProps> = ({
  status,
  queueNumber,
  position,
  doctorName,
  etaMinutes,
  peopleAhead,
  onJoinQueue,
  onLeaveQueue,
  showMockup = false,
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

  // Update time every minute for real-time display
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000); // Update every minute

    return () => clearInterval(interval);
  }, []);
  // Handle both object status (from PatientQueueContainer) and enum status
  const isStatusObject = typeof displayStatus === 'object' && displayStatus !== null && 'joined' in displayStatus;
  const isInQueue = isStatusObject ? displayStatus.joined : (displayStatus === QueueStatus.WAITING || displayStatus === QueueStatus.IN_CONSULTATION);
  const isCalled = isStatusObject ? displayStatus.status === QueueStatus.IN_CONSULTATION : displayStatus === QueueStatus.IN_CONSULTATION;
  const isServing = isStatusObject ? displayStatus.status === QueueStatus.IN_CONSULTATION : displayStatus === QueueStatus.IN_CONSULTATION;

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

  const estimatedWait = calculateEstimatedWait();

  const getStatusInfo = () => {
    if (isServing) {
      return {
        icon: '🟢',
        title: 'Now Being Served',
        subtitle: 'You are currently with the doctor',
        color: '#10b981',
        bgColor: '#ecfdf5',
        borderColor: '#a7f3d0',
      };
    }
    if (isCalled) {
      return {
        icon: '🔔',
        title: 'You\'re Up Next!',
        subtitle: 'Please proceed to the doctor',
        color: '#f59e0b',
        bgColor: '#fffbeb',
        borderColor: '#fed7aa',
      };
    }
    if (isInQueue) {
      return {
        icon: '⏳',
        title: 'In Queue',
        subtitle: `Position ${position || 'N/A'} in line`,
        color: '#3b82f6',
        bgColor: '#eff6ff',
        borderColor: '#bfdbfe',
      };
    }
    return {
      icon: '➕',
      title: 'Not in Queue',
      subtitle: 'Join a queue to see your position',
      color: '#6b7280',
      bgColor: '#f9fafb',
      borderColor: '#e5e7eb',
    };
  };

  const statusInfo = getStatusInfo();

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
          
          {!isInQueue && (
            <View style={styles.emptyStateContainer}>
              <View style={styles.emptyState}>
                <Text style={styles.emptyText}>You are not currently in a queue.</Text>
                <Text style={styles.emptySubtext}>Join a queue to see your position and status.</Text>
              </View>
            </View>
          )}
        </View>
        
        <View style={styles.actionContainer}>
          {isInQueue ? (
            <TouchableOpacity style={styles.leaveButton} onPress={onLeaveQueue}>
              <Text style={styles.leaveButtonText}>Leave Queue</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.joinButton} onPress={onJoinQueue}>
              <Text style={styles.joinButtonText}>Join Queue</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 12,
    marginBottom: -120,
    marginTop: -10,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  icon: {
    fontSize: 20,
  },
  titleContainer: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '500',
    marginTop: 2,
  },
  content: {
    paddingLeft: 0,
  },
  statusCard: {
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  statusTitle: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  queueNumberBadge: {
    backgroundColor: '#1e293b',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  queueNumberText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  statusSubtitle: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
    marginBottom: 8,
  },
  doctorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  doctorLabel: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '600',
    marginRight: 6,
  },
  doctorName: {
    fontSize: 13,
    color: '#1e293b',
    fontWeight: '600',
  },
  emptyStateContainer: {
    backgroundColor: '#eff6ff',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#3b82f6',
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 4,
  },
  emptySubtext: {
    fontSize: 12,
    color: '#60a5fa',
    textAlign: 'center',
    lineHeight: 16,
  },
  actionContainer: {
    alignItems: 'center',
  },
  joinButton: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
    shadowColor: '#3b82f6',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  joinButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  leaveButton: {
    backgroundColor: '#ef4444',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
    shadowColor: '#ef4444',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  leaveButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  waitTimeSection: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  waitTimeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  waitTimeLabel: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '600',
  },
  waitTimeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  waitTimeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  waitTimeMessage: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '500',
    marginBottom: 4,
  },
  queuePositionText: {
    fontSize: 10,
    color: '#94a3b8',
    fontWeight: '500',
    marginBottom: 4,
  },
  lastUpdatedText: {
    fontSize: 9,
    color: '#94a3b8',
    fontWeight: '400',
  },
});

export default MyQueueCard;
