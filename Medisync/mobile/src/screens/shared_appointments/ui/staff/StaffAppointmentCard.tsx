import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { StaffAppointment, AppointmentStatus, UserRole } from '../../types/appointment.types';
import { appointmentTheme } from '../../theme';
import { canPerformAction, AppointmentAction } from '../../permissions/rolePermissions';

interface StaffAppointmentCardProps {
  appointment: StaffAppointment;
  onPress?: (appointment: StaffAppointment) => void;
  onAction?: (action: string, appointment: StaffAppointment) => void;
  showActions?: boolean;
  variant?: 'default' | 'compact' | 'detailed';
}

const StaffAppointmentCard: React.FC<StaffAppointmentCardProps> = ({
  appointment,
  onPress,
  onAction,
  showActions = true,
  variant = 'default',
}) => {
  const handlePress = () => {
    if (onPress) {
      onPress(appointment);
    }
  };

  const handleAction = (action: string) => {
    if (onAction) {
      onAction(action, appointment);
    }
  };

  const getStatusColor = (status: AppointmentStatus): string => {
    const statusColors: Record<AppointmentStatus, string> = {
      [AppointmentStatus.SCHEDULED]: appointmentTheme.colors.status.scheduled,
      [AppointmentStatus.COMPLETED]: appointmentTheme.colors.status.completed,
      [AppointmentStatus.CANCELLED]: appointmentTheme.colors.status.cancelled,
      [AppointmentStatus.NO_SHOW]: appointmentTheme.colors.status.noShow,
      [AppointmentStatus.IN_PROGRESS]: appointmentTheme.colors.status.inProgress,
      [AppointmentStatus.PENDING]: appointmentTheme.colors.status.pending,
      [AppointmentStatus.APPROVED]: appointmentTheme.colors.status.approved,
      [AppointmentStatus.REJECTED]: appointmentTheme.colors.status.rejected,
      [AppointmentStatus.RESCHEDULED]: appointmentTheme.colors.status.rescheduled,
    };
    
    return statusColors[status] || appointmentTheme.colors.text.muted;
  };

  const getStatusLabel = (status: AppointmentStatus): string => {
    const statusLabels: Record<AppointmentStatus, string> = {
      [AppointmentStatus.SCHEDULED]: 'Scheduled',
      [AppointmentStatus.COMPLETED]: 'Completed',
      [AppointmentStatus.CANCELLED]: 'Cancelled',
      [AppointmentStatus.NO_SHOW]: 'No Show',
      [AppointmentStatus.IN_PROGRESS]: 'In Progress',
      [AppointmentStatus.PENDING]: 'Pending',
      [AppointmentStatus.APPROVED]: 'Approved',
      [AppointmentStatus.REJECTED]: 'Rejected',
      [AppointmentStatus.RESCHEDULED]: 'Rescheduled',
    };
    
    return statusLabels[status] || status;
  };

  const formatDate = (date: string) => {
    const appointmentDate = new Date(date);
    const dateStr = appointmentDate.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric'
    });
    return { dateStr };
  };

  const { dateStr } = formatDate(appointment.appointmentDate);

  const getAvailableActions = () => {
    const actions = [];

    if (canPerformAction(UserRole.STAFF, AppointmentAction.APPROVE) && 
        appointment.status === AppointmentStatus.PENDING) {
      actions.push({
        key: 'approve',
        label: 'Approve',
        action: () => handleAction('approve'),
        style: 'primary'
      });
    }

    if (canPerformAction(UserRole.STAFF, AppointmentAction.REJECT) && 
        appointment.status === AppointmentStatus.PENDING) {
      actions.push({
        key: 'reject',
        label: 'Reject',
        action: () => handleAction('reject'),
        style: 'destructive'
      });
    }

    if (canPerformAction(UserRole.STAFF, AppointmentAction.CANCEL) && 
        (appointment.status === AppointmentStatus.SCHEDULED || appointment.status === AppointmentStatus.APPROVED)) {
      actions.push({
        key: 'cancel',
        label: 'Cancel',
        action: () => handleAction('cancel'),
        style: 'destructive'
      });
    }

    return actions;
  };

  const availableActions = getAvailableActions();

  return (
    <TouchableOpacity
      style={[styles.card, variant === 'compact' && styles.compactCard]}
      onPress={handlePress}
      activeOpacity={0.7}
    >
      <View style={styles.header}>
        <View style={styles.patientInfo}>
          <Text style={styles.patientName}>
            {appointment.patient.firstName} {appointment.patient.lastName}
          </Text>
          <Text style={styles.doctorName}>
            Dr. {appointment.doctor.firstName} {appointment.doctor.lastName}
          </Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(appointment.status) }]}>
          <Text style={styles.statusText}>
            {getStatusLabel(appointment.status)}
          </Text>
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.dateTimeRow}>
          <Text style={styles.dateTimeLabel}>Date:</Text>
          <Text style={styles.dateTimeValue}>{dateStr}</Text>
        </View>

        {appointment.reasonForVisit && (
          <View style={styles.reasonRow}>
            <Text style={styles.reasonLabel}>Reason:</Text>
            <Text style={styles.reasonValue}>{appointment.reasonForVisit}</Text>
          </View>
        )}

        {appointment.queueNumber && (
          <View style={styles.queueRow}>
            <Text style={styles.queueLabel}>Queue #:</Text>
            <Text style={styles.queueValue}>{appointment.queueNumber}</Text>
          </View>
        )}

        {variant === 'detailed' && appointment.notes && (
          <View style={styles.notesRow}>
            <Text style={styles.notesLabel}>Notes:</Text>
            <Text style={styles.notesValue}>{appointment.notes}</Text>
          </View>
        )}

        {appointment.approvalNotes && (
          <View style={styles.approvalRow}>
            <Text style={styles.approvalLabel}>Approval Notes:</Text>
            <Text style={styles.approvalValue}>{appointment.approvalNotes}</Text>
          </View>
        )}

        {appointment.rejectionReason && (
          <View style={styles.rejectionRow}>
            <Text style={styles.rejectionLabel}>Rejection Reason:</Text>
            <Text style={styles.rejectionValue}>{appointment.rejectionReason}</Text>
          </View>
        )}
      </View>

      {showActions && availableActions.length > 0 && (
        <View style={styles.actions}>
          {availableActions.map((action) => (
            <TouchableOpacity
              key={action.key}
              style={[
                styles.actionButton,
                action.style === 'primary' && styles.primaryButton,
                action.style === 'destructive' && styles.destructiveButton
              ]}
              onPress={action.action}
            >
              <Text style={[
                styles.actionButtonText,
                action.style === 'primary' && styles.primaryButtonText,
                action.style === 'destructive' && styles.destructiveButtonText
              ]}>
                {action.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: appointmentTheme.colors.background.secondary,
    borderRadius: appointmentTheme.borderRadius.lg,
    padding: appointmentTheme.spacing.lg,
    marginBottom: appointmentTheme.spacing.md,
    borderWidth: 1,
    borderColor: appointmentTheme.colors.border,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  compactCard: {
    padding: appointmentTheme.spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: appointmentTheme.spacing.md,
  },
  patientInfo: {
    flex: 1,
  },
  patientName: {
    fontSize: appointmentTheme.typography.h4.fontSize,
    fontWeight: appointmentTheme.typography.h4.fontWeight,
    color: appointmentTheme.colors.text.primary,
    marginBottom: appointmentTheme.spacing.xs,
  },
  doctorName: {
    fontSize: appointmentTheme.typography.body.fontSize,
    color: appointmentTheme.colors.text.muted,
  },
  statusBadge: {
    paddingHorizontal: appointmentTheme.spacing.sm,
    paddingVertical: appointmentTheme.spacing.xs,
    borderRadius: appointmentTheme.borderRadius.sm,
  },
  statusText: {
    fontSize: appointmentTheme.typography.caption.fontSize,
    fontWeight: appointmentTheme.typography.caption.fontWeight,
    color: '#fff',
  },
  content: {
    marginBottom: appointmentTheme.spacing.md,
  },
  dateTimeRow: {
    flexDirection: 'row',
    marginBottom: appointmentTheme.spacing.sm,
  },
  dateTimeLabel: {
    fontSize: appointmentTheme.typography.body.fontSize,
    color: appointmentTheme.colors.text.muted,
    marginRight: appointmentTheme.spacing.sm,
    minWidth: 80,
  },
  dateTimeValue: {
    fontSize: appointmentTheme.typography.body.fontSize,
    color: appointmentTheme.colors.text.primary,
    fontWeight: appointmentTheme.typography.body.fontWeight,
  },
  reasonRow: {
    flexDirection: 'row',
    marginBottom: appointmentTheme.spacing.sm,
  },
  reasonLabel: {
    fontSize: appointmentTheme.typography.body.fontSize,
    color: appointmentTheme.colors.text.muted,
    marginRight: appointmentTheme.spacing.sm,
    minWidth: 80,
  },
  reasonValue: {
    fontSize: appointmentTheme.typography.body.fontSize,
    color: appointmentTheme.colors.text.primary,
    flex: 1,
  },
  queueRow: {
    flexDirection: 'row',
    marginBottom: appointmentTheme.spacing.sm,
  },
  queueLabel: {
    fontSize: appointmentTheme.typography.body.fontSize,
    color: appointmentTheme.colors.text.muted,
    marginRight: appointmentTheme.spacing.sm,
    minWidth: 80,
  },
  queueValue: {
    fontSize: appointmentTheme.typography.body.fontSize,
    color: appointmentTheme.colors.text.primary,
    fontWeight: appointmentTheme.typography.body.fontWeight,
  },
  notesRow: {
    marginBottom: appointmentTheme.spacing.sm,
  },
  notesLabel: {
    fontSize: appointmentTheme.typography.body.fontSize,
    color: appointmentTheme.colors.text.muted,
    marginBottom: appointmentTheme.spacing.xs,
  },
  notesValue: {
    fontSize: appointmentTheme.typography.body.fontSize,
    color: appointmentTheme.colors.text.primary,
    fontStyle: 'italic',
  },
  approvalRow: {
    marginBottom: appointmentTheme.spacing.sm,
  },
  approvalLabel: {
    fontSize: appointmentTheme.typography.body.fontSize,
    color: appointmentTheme.colors.text.muted,
    marginBottom: appointmentTheme.spacing.xs,
  },
  approvalValue: {
    fontSize: appointmentTheme.typography.body.fontSize,
    color: appointmentTheme.colors.status.approved,
    fontStyle: 'italic',
  },
  rejectionRow: {
    marginBottom: appointmentTheme.spacing.sm,
  },
  rejectionLabel: {
    fontSize: appointmentTheme.typography.body.fontSize,
    color: appointmentTheme.colors.text.muted,
    marginBottom: appointmentTheme.spacing.xs,
  },
  rejectionValue: {
    fontSize: appointmentTheme.typography.body.fontSize,
    color: appointmentTheme.colors.status.rejected,
    fontStyle: 'italic',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: appointmentTheme.spacing.sm,
  },
  actionButton: {
    paddingHorizontal: appointmentTheme.spacing.md,
    paddingVertical: appointmentTheme.spacing.sm,
    borderRadius: appointmentTheme.borderRadius.md,
    borderWidth: 1,
    borderColor: appointmentTheme.colors.border,
  },
  primaryButton: {
    backgroundColor: appointmentTheme.colors.primary,
    borderColor: appointmentTheme.colors.primary,
  },
  destructiveButton: {
    backgroundColor: appointmentTheme.colors.status.error,
    borderColor: appointmentTheme.colors.status.error,
  },
  actionButtonText: {
    fontSize: appointmentTheme.typography.button.fontSize,
    fontWeight: appointmentTheme.typography.button.fontWeight,
    color: appointmentTheme.colors.text.primary,
  },
  primaryButtonText: {
    color: '#fff',
  },
  destructiveButtonText: {
    color: '#fff',
  },
});

export default StaffAppointmentCard;
