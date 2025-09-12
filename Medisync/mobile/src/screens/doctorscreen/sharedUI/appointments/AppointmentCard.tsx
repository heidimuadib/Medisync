import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { AppointmentCardProps, AppointmentStatus, isWeb, isMobile } from '../../sharedLogic/appointments';

const AppointmentCard: React.FC<AppointmentCardProps> = ({
  appointment,
  onPress,
  onAction,
  showActions = true,
  variant = 'default'
}) => {
  const { patient, appointmentDate, appointmentTime, status, reasonForVisit, notes } = appointment;

  // Format date and time
  const formatDateTime = (date: string, time: string) => {
    const normalizedTime = /\d{2}:\d{2}:\d{2}/.test(time) ? time : `${time}:00`;
    const appointmentDate = new Date(`${date}T${normalizedTime}`);
    const dateStr = appointmentDate.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric'
    });
    const timeStr = appointmentDate.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
    return { dateStr, timeStr };
  };

  const { dateStr, timeStr } = formatDateTime(appointmentDate, appointmentTime);

  // Get status color and text
  const getStatusInfo = (status: AppointmentStatus) => {
    switch (status) {
      case AppointmentStatus.SCHEDULED:
        return { color: '#3B82F6', text: 'Scheduled', bgColor: '#EFF6FF' };
      case AppointmentStatus.IN_PROGRESS:
        return { color: '#F59E0B', text: 'In Progress', bgColor: '#FFFBEB' };
      case AppointmentStatus.COMPLETED:
        return { color: '#10B981', text: 'Completed', bgColor: '#ECFDF5' };
      case AppointmentStatus.CANCELLED:
        return { color: '#EF4444', text: 'Cancelled', bgColor: '#FEF2F2' };
      case AppointmentStatus.NO_SHOW:
        return { color: '#6B7280', text: 'No Show', bgColor: '#F9FAFB' };
      default:
        return { color: '#6B7280', text: 'Unknown', bgColor: '#F9FAFB' };
    }
  };

  const statusInfo = getStatusInfo(status);

  // Get priority for sorting
  const getPriority = (status: AppointmentStatus) => {
    switch (status) {
      case AppointmentStatus.IN_PROGRESS: return 1;
      case AppointmentStatus.SCHEDULED: return 2;
      case AppointmentStatus.COMPLETED: return 3;
      case AppointmentStatus.CANCELLED: return 4;
      case AppointmentStatus.NO_SHOW: return 5;
      default: return 6;
    }
  };

  const priority = getPriority(status);

  // Platform-specific styles
  const getPlatformStyles = () => {
    const baseStyles = {
      card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        padding: 16,
        marginVertical: 4,
        marginHorizontal: isWeb ? 0 : 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
        borderWidth: 1,
        borderColor: '#E5E7EB',
      },
      compactCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 8,
        padding: 12,
        marginVertical: 2,
        marginHorizontal: isWeb ? 0 : 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 2,
        borderWidth: 1,
        borderColor: '#E5E7EB',
      },
      detailedCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 20,
        marginVertical: 8,
        marginHorizontal: isWeb ? 0 : 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 5,
        borderWidth: 1,
        borderColor: '#E5E7EB',
      }
    };

    return baseStyles;
  };

  const platformStyles = getPlatformStyles();
  const cardStyle = variant === 'compact' ? platformStyles.compactCard : 
                   variant === 'detailed' ? platformStyles.detailedCard : 
                   platformStyles.card;

  const handlePress = () => {
    onPress?.(appointment);
  };

  const handleAction = (action: string) => {
    onAction?.(action, appointment);
  };

  return (
    <TouchableOpacity
      style={[cardStyle, { opacity: status === AppointmentStatus.CANCELLED ? 0.6 : 1 }]}
      onPress={handlePress}
      activeOpacity={0.7}
    >
      {/* Header with patient name and status */}
      <View style={styles.header}>
        <View style={styles.patientInfo}>
          <Text style={[styles.patientName, { fontSize: variant === 'compact' ? 16 : 18 }]}>
            {patient.firstName} {patient.lastName}
          </Text>
          {variant !== 'compact' && (
            <Text style={styles.patientEmail}>{patient.email}</Text>
          )}
        </View>
        <View style={[styles.statusBadge, { backgroundColor: statusInfo.bgColor }]}>
          <Text style={[styles.statusText, { color: statusInfo.color }]}>
            {statusInfo.text}
          </Text>
        </View>
      </View>

      {/* Date and time */}
      <View style={styles.dateTimeContainer}>
        <View style={styles.dateTimeItem}>
          <Text style={styles.dateTimeLabel}>Date</Text>
          <Text style={[styles.dateTimeValue, { fontSize: variant === 'compact' ? 14 : 16 }]}>
            {dateStr}
          </Text>
        </View>
        <View style={styles.dateTimeItem}>
          <Text style={styles.dateTimeLabel}>Time</Text>
          <Text style={[styles.dateTimeValue, { fontSize: variant === 'compact' ? 14 : 16 }]}>
            {timeStr}
          </Text>
        </View>
        {appointment.queueNumber && (
          <View style={styles.dateTimeItem}>
            <Text style={styles.dateTimeLabel}>Queue</Text>
            <Text style={[styles.dateTimeValue, { fontSize: variant === 'compact' ? 14 : 16 }]}>
              #{appointment.queueNumber}
            </Text>
          </View>
        )}
      </View>

      {/* Reason for visit */}
      {reasonForVisit && variant !== 'compact' && (
        <View style={styles.reasonContainer}>
          <Text style={styles.reasonLabel}>Reason</Text>
          <Text style={styles.reasonText}>{reasonForVisit}</Text>
        </View>
      )}

      {/* Notes */}
      {notes && variant === 'detailed' && (
        <View style={styles.notesContainer}>
          <Text style={styles.notesLabel}>Notes</Text>
          <Text style={styles.notesText}>{notes}</Text>
        </View>
      )}

      {/* Actions */}
      {showActions && variant !== 'compact' && (
        <View style={styles.actionsContainer}>
          {status === AppointmentStatus.SCHEDULED && (
            <>
              <TouchableOpacity
                style={[styles.actionButton, styles.primaryButton]}
                onPress={() => handleAction('start')}
              >
                <Text style={styles.primaryButtonText}>Start</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionButton, styles.secondaryButton]}
                onPress={() => handleAction('cancel')}
              >
                <Text style={styles.secondaryButtonText}>Cancel</Text>
              </TouchableOpacity>
            </>
          )}
          {status === AppointmentStatus.IN_PROGRESS && (
            <>
              <TouchableOpacity
                style={[styles.actionButton, styles.primaryButton]}
                onPress={() => handleAction('complete')}
              >
                <Text style={styles.primaryButtonText}>Complete</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionButton, styles.secondaryButton]}
                onPress={() => handleAction('notes')}
              >
                <Text style={styles.secondaryButtonText}>Add Notes</Text>
              </TouchableOpacity>
            </>
          )}
          {status === AppointmentStatus.COMPLETED && (
            <TouchableOpacity
              style={[styles.actionButton, styles.secondaryButton]}
              onPress={() => handleAction('notes')}
            >
              <Text style={styles.secondaryButtonText}>Add Notes</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  patientInfo: {
    flex: 1,
  },
  patientName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 2,
  },
  patientEmail: {
    fontSize: 14,
    color: '#6B7280',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  dateTimeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  dateTimeItem: {
    flex: 1,
    alignItems: 'center',
  },
  dateTimeLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
    fontWeight: '500',
  },
  dateTimeValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  reasonContainer: {
    marginBottom: 12,
  },
  reasonLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
    fontWeight: '500',
  },
  reasonText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  notesContainer: {
    marginBottom: 12,
  },
  notesLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
    fontWeight: '500',
  },
  notesText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
    fontStyle: 'italic',
  },
  actionsContainer: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: '#3B82F6',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  secondaryButton: {
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  secondaryButtonText: {
    color: '#374151',
    fontWeight: '600',
    fontSize: 14,
  },
});

export default AppointmentCard;
