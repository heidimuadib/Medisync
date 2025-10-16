import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
interface QueueEntry {
  id: string;
  queueNumber: number | string;
  status: string;
  reasonForVisit?: string;
  createdAt: string;
  patientName: string;
  doctorName?: string;
}

interface StaffQueueCardProps {
  entry: QueueEntry;
  onApprove: (entryId: string, status: string) => void;
  onReject: (entryId: string) => void;
  isMobile?: boolean;
  isTablet?: boolean;
  isDesktop?: boolean;
}

export default function StaffQueueCard({ 
  entry, 
  onApprove, 
  onReject, 
  isMobile = false, 
  isTablet = false, 
  isDesktop = false 
}: StaffQueueCardProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'WAITING': return '#f59e0b';
      case 'SERVING': return '#3b82f6';
      case 'DONE': return '#10b981';
      case 'CANCELLED': return '#ef4444';
      default: return '#6b7280';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'WAITING': return 'Waiting';
      case 'SERVING': return 'In Consultation';
      case 'DONE': return 'Finished';
      case 'CANCELLED': return 'Cancelled';
      default: return status;
    }
  };

  const handleApprove = async () => {
    try {
      if (Platform.OS === 'web') {
        let confirmMessage = '';
        if (entry.status === 'WAITING') {
          confirmMessage = 'Mark this patient as arrived?';
        } else if (entry.status === 'ARRIVED') {
          confirmMessage = 'Call this patient?';
        } else if (entry.status === 'CALLED') {
          confirmMessage = 'Recall this patient?';
        } else if (entry.status === 'SERVING') {
          confirmMessage = 'Finish consultation?';
        }
        
        const confirmed = window.confirm(confirmMessage);
        if (confirmed) {
          await onApprove(entry.id, entry.status);
        }
      } else {
        await onApprove(entry.id, entry.status);
      }
    } catch (error) {
      console.error('Error handling approve action:', error);
    }
  };

  const handleReject = async () => {
    try {
      if (Platform.OS === 'web') {
        const confirmed = window.confirm('Skip this patient? (They will be called again later)');
        if (confirmed) {
          await onReject(entry.id);
        }
      } else {
        await onReject(entry.id);
      }
    } catch (error) {
      console.error('Error handling reject action:', error);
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

        {entry.doctorName && (
          <Text style={[
            styles.doctor,
            isMobile && styles.doctorMobile,
            isTablet && styles.doctorTablet,
            isDesktop && styles.doctorDesktop
          ]}>
            Doctor: {entry.doctorName}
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
          <TouchableOpacity
            style={[styles.actionButton, styles.approveButton]}
            onPress={handleApprove}
          >
            <Text style={styles.actionButtonText}>Mark as Arrived</Text>
          </TouchableOpacity>
        </View>
      )}

      {entry.status === 'ARRIVED' && (
        <View style={[
          styles.actions,
          isMobile && styles.actionsMobile,
          isTablet && styles.actionsTablet,
          isDesktop && styles.actionsDesktop
        ]}>
          <TouchableOpacity
            style={[styles.actionButton, styles.approveButton]}
            onPress={handleApprove}
          >
            <Text style={styles.actionButtonText}>Call</Text>
          </TouchableOpacity>
        </View>
      )}

      {entry.status === 'CALLED' && (
        <View style={[
          styles.actions,
          isMobile && styles.actionsMobile,
          isTablet && styles.actionsTablet,
          isDesktop && styles.actionsDesktop
        ]}>
          <TouchableOpacity
            style={[styles.actionButton, styles.approveButton]}
            onPress={handleApprove}
          >
            <Text style={styles.actionButtonText}>Recall</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.actionButton, styles.rejectButton]}
            onPress={handleReject}
          >
            <Text style={styles.actionButtonText}>Skip</Text>
          </TouchableOpacity>
        </View>
      )}

      {entry.status === 'SERVING' && (
        <View style={[
          styles.actions,
          isMobile && styles.actionsMobile,
          isTablet && styles.actionsTablet,
          isDesktop && styles.actionsDesktop
        ]}>
          <TouchableOpacity
            style={[styles.actionButton, styles.approveButton]}
            onPress={handleApprove}
          >
            <Text style={styles.actionButtonText}>Finish Consultation</Text>
          </TouchableOpacity>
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
  doctor: {
    fontSize: 14,
    color: '#4b5563',
    fontWeight: '500',
  },
  doctorMobile: {
    fontSize: 12,
  },
  doctorTablet: {
    fontSize: 16,
  },
  doctorDesktop: {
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
  approveButton: {
    backgroundColor: '#10b981',
  },
  rejectButton: {
    backgroundColor: '#ef4444',
  },
  actionButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
});
