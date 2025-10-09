import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { QueueEntry } from '../../../types/queue.types';
import { UserRole } from '../../../types/queue.types';

interface PatientQueueCardProps {
  entry: QueueEntry;
  onLeave?: () => void;
  onConfirmReady?: (entryId: string) => void;
  isMobile?: boolean;
  isTablet?: boolean;
  isDesktop?: boolean;
}

export default function PatientQueueCard({ 
  entry, 
  onLeave, 
  onConfirmReady, 
  isMobile = false, 
  isTablet = false, 
  isDesktop = false 
}: PatientQueueCardProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'WAITING': return '#f59e0b';
      case 'IN_CONSULTATION': return '#3b82f6';
      case 'FINISHED': return '#10b981';
      case 'CANCELLED': return '#ef4444';
      default: return '#6b7280';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'WAITING': return 'Waiting';
      case 'IN_CONSULTATION': return 'In Consultation';
      case 'FINISHED': return 'Finished';
      case 'CANCELLED': return 'Cancelled';
      default: return status;
    }
  };

  const handleLeave = () => {
    if (Platform.OS === 'web') {
      const confirmed = window.confirm('Leave the queue?');
      if (confirmed && onLeave) {
        onLeave();
      }
    } else if (onLeave) {
      onLeave();
    }
  };

  const handleConfirmReady = () => {
    if (Platform.OS === 'web') {
      const confirmed = window.confirm('Confirm you are ready?');
      if (confirmed && onConfirmReady) {
        onConfirmReady(entry.id);
      }
    } else if (onConfirmReady) {
      onConfirmReady(entry.id);
    }
  };

  return (
    <View style={[
      styles.card,
      isMobile && styles.cardMobile,
      isTablet && styles.cardTablet,
      isDesktop && styles.cardDesktop
    ]}>
      <View style={styles.header}>
        <Text style={[
          styles.queueNumber,
          isMobile && styles.queueNumberMobile,
          isTablet && styles.queueNumberTablet,
          isDesktop && styles.queueNumberDesktop
        ]}>
          {entry.queueNumber}
        </Text>
        <View style={[
          styles.statusBadge,
          { backgroundColor: getStatusColor(entry.status) }
        ]}>
          <Text style={styles.statusText}>
            {getStatusText(entry.status)}
          </Text>
        </View>
      </View>

      <View style={styles.content}>
        <Text style={[
          styles.doctorName,
          isMobile && styles.doctorNameMobile,
          isTablet && styles.doctorNameTablet,
          isDesktop && styles.doctorNameDesktop
        ]}>
          Dr. {entry.doctorName}
        </Text>
        
        {entry.reasonForVisit && (
          <Text style={[
            styles.reason,
            isMobile && styles.reasonMobile,
            isTablet && styles.reasonTablet,
            isDesktop && styles.reasonDesktop
          ]}>
            Reason: {entry.reasonForVisit}
          </Text>
        )}

        <Text style={[
          styles.time,
          isMobile && styles.timeMobile,
          isTablet && styles.timeTablet,
          isDesktop && styles.timeDesktop
        ]}>
          Joined: {new Date(entry.createdAt).toLocaleTimeString()}
        </Text>

        {entry.peopleAhead !== undefined && (
          <Text style={[
            styles.position,
            isMobile && styles.positionMobile,
            isTablet && styles.positionTablet,
            isDesktop && styles.positionDesktop
          ]}>
            {entry.peopleAhead === 0 ? 'You\'re next!' : `${entry.peopleAhead} people ahead`}
          </Text>
        )}
      </View>

      {entry.status === 'WAITING' && (
        <View style={[
          styles.actions,
          isMobile && styles.actionsMobile,
          isTablet && styles.actionsTablet,
          isDesktop && styles.actionsDesktop
        ]}>
          {onLeave && (
            <TouchableOpacity
              style={[styles.actionButton, styles.leaveButton]}
              onPress={handleLeave}
            >
              <Text style={styles.actionButtonText}>Leave Queue</Text>
            </TouchableOpacity>
          )}
          
          {entry.peopleAhead === 0 && onConfirmReady && (
            <TouchableOpacity
              style={[styles.actionButton, styles.readyButton]}
              onPress={handleConfirmReady}
            >
              <Text style={styles.actionButtonText}>I'm Ready</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  cardMobile: {
    padding: 12,
    marginBottom: 8,
  },
  cardTablet: {
    padding: 18,
    marginBottom: 14,
  },
  cardDesktop: {
    padding: 20,
    marginBottom: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  queueNumber: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
  },
  queueNumberMobile: {
    fontSize: 16,
  },
  queueNumberTablet: {
    fontSize: 20,
  },
  queueNumberDesktop: {
    fontSize: 22,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  content: {
    marginBottom: 12,
  },
  doctorName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 4,
  },
  doctorNameMobile: {
    fontSize: 14,
  },
  doctorNameTablet: {
    fontSize: 18,
  },
  doctorNameDesktop: {
    fontSize: 20,
  },
  reason: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 4,
  },
  reasonMobile: {
    fontSize: 12,
  },
  reasonTablet: {
    fontSize: 16,
  },
  reasonDesktop: {
    fontSize: 18,
  },
  time: {
    fontSize: 12,
    color: '#9ca3af',
    marginBottom: 4,
  },
  timeMobile: {
    fontSize: 11,
  },
  timeTablet: {
    fontSize: 13,
  },
  timeDesktop: {
    fontSize: 14,
  },
  position: {
    fontSize: 14,
    color: '#3b82f6',
    fontWeight: '600',
  },
  positionMobile: {
    fontSize: 12,
  },
  positionTablet: {
    fontSize: 16,
  },
  positionDesktop: {
    fontSize: 18,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionsMobile: {
    gap: 6,
  },
  actionsTablet: {
    gap: 10,
  },
  actionsDesktop: {
    gap: 12,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  leaveButton: {
    backgroundColor: '#ef4444',
  },
  readyButton: {
    backgroundColor: '#10b981',
  },
  actionButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
});
