import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { QueueEntry } from '../../../types/queue.types';
import { UserRole } from '../../../types/queue.types';

interface DoctorQueueCardProps {
  entry: QueueEntry;
  onCallNext?: () => void;
  onMarkFinished?: (entryId: string) => void;
  isMobile?: boolean;
  isTablet?: boolean;
  isDesktop?: boolean;
}

export default function DoctorQueueCard({ 
  entry, 
  onCallNext, 
  onMarkFinished, 
  isMobile = false, 
  isTablet = false, 
  isDesktop = false 
}: DoctorQueueCardProps) {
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

  const handleCallNext = () => {
    if (Platform.OS === 'web') {
      const confirmed = window.confirm('Call next patient?');
      if (confirmed && onCallNext) {
        onCallNext();
      }
    } else if (onCallNext) {
      onCallNext();
    }
  };

  const handleMarkFinished = () => {
    if (Platform.OS === 'web') {
      const confirmed = window.confirm('Mark consultation as finished?');
      if (confirmed && onMarkFinished) {
        onMarkFinished(entry.id);
      }
    } else if (onMarkFinished) {
      onMarkFinished(entry.id);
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
          styles.patientName,
          isMobile && styles.patientNameMobile,
          isTablet && styles.patientNameTablet,
          isDesktop && styles.patientNameDesktop
        ]}>
          {entry.patientName}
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
      </View>

      {entry.status === 'WAITING' && onCallNext && (
        <TouchableOpacity
          style={[styles.actionButton, styles.callButton]}
          onPress={handleCallNext}
        >
          <Text style={styles.actionButtonText}>Call Next</Text>
        </TouchableOpacity>
      )}

      {entry.status === 'IN_CONSULTATION' && onMarkFinished && (
        <TouchableOpacity
          style={[styles.actionButton, styles.finishButton]}
          onPress={handleMarkFinished}
        >
          <Text style={styles.actionButtonText}>Mark Finished</Text>
        </TouchableOpacity>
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
  patientName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 4,
  },
  patientNameMobile: {
    fontSize: 14,
  },
  patientNameTablet: {
    fontSize: 18,
  },
  patientNameDesktop: {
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
  actionButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  callButton: {
    backgroundColor: '#3b82f6',
  },
  finishButton: {
    backgroundColor: '#10b981',
  },
  actionButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
});
