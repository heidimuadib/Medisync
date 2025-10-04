import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { StaffAppointment, AppointmentStatus } from '../../types/appointment.types';
import { appointmentTheme } from '../../theme';

interface ApprovalCardProps {
  appointment: StaffAppointment;
  onApprove?: (appointment: StaffAppointment) => void;
  onReject?: (appointment: StaffAppointment) => void;
  onViewDetails?: (appointment: StaffAppointment) => void;
  loading?: boolean;
}

const ApprovalCard: React.FC<ApprovalCardProps> = ({
  appointment,
  onApprove,
  onReject,
  onViewDetails,
  loading = false
}) => {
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

  const isPending = appointment.status === AppointmentStatus.PENDING;

  return (
    <View style={[styles.card, !isPending && styles.inactiveCard]}>
      <View style={styles.header}>
        <View style={styles.patientInfo}>
          <Text style={styles.patientName}>
            {appointment.patient.firstName} {appointment.patient.lastName}
          </Text>
          <Text style={styles.doctorName}>
            Dr. {appointment.doctor.firstName} {appointment.doctor.lastName}
          </Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: isPending ? '#F59E0B' : '#10B981' }]}>
          <Text style={styles.statusText}>
            {isPending ? 'Pending Approval' : 'Approved'}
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

        {appointment.doctor.specialization && (
          <View style={styles.specializationRow}>
            <Text style={styles.specializationLabel}>Specialization:</Text>
            <Text style={styles.specializationValue}>{appointment.doctor.specialization}</Text>
          </View>
        )}

        {appointment.patient.phoneNumber && (
          <View style={styles.contactRow}>
            <Text style={styles.contactLabel}>Contact:</Text>
            <Text style={styles.contactValue}>{appointment.patient.phoneNumber}</Text>
          </View>
        )}
      </View>

      {isPending && (
        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.rejectButton}
            onPress={() => onReject?.(appointment)}
            disabled={loading}
          >
            <Text style={styles.rejectButtonText}>Reject</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.approveButton}
            onPress={() => onApprove?.(appointment)}
            disabled={loading}
          >
            <Text style={styles.approveButtonText}>Approve</Text>
          </TouchableOpacity>
        </View>
      )}

      {onViewDetails && (
        <TouchableOpacity
          style={styles.detailsButton}
          onPress={() => onViewDetails(appointment)}
        >
          <Text style={styles.detailsButtonText}>View Details</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: appointmentTheme.colors.background.secondary,
    borderRadius: appointmentTheme.borderRadius.lg,
    padding: appointmentTheme.spacing.lg,
    marginBottom: appointmentTheme.spacing.md,
    borderWidth: 2,
    borderColor: '#F59E0B',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  inactiveCard: {
    borderColor: appointmentTheme.colors.border,
    opacity: 0.7,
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
  specializationRow: {
    flexDirection: 'row',
    marginBottom: appointmentTheme.spacing.sm,
  },
  specializationLabel: {
    fontSize: appointmentTheme.typography.body.fontSize,
    color: appointmentTheme.colors.text.muted,
    marginRight: appointmentTheme.spacing.sm,
    minWidth: 80,
  },
  specializationValue: {
    fontSize: appointmentTheme.typography.body.fontSize,
    color: appointmentTheme.colors.text.primary,
    flex: 1,
  },
  contactRow: {
    flexDirection: 'row',
    marginBottom: appointmentTheme.spacing.sm,
  },
  contactLabel: {
    fontSize: appointmentTheme.typography.body.fontSize,
    color: appointmentTheme.colors.text.muted,
    marginRight: appointmentTheme.spacing.sm,
    minWidth: 80,
  },
  contactValue: {
    fontSize: appointmentTheme.typography.body.fontSize,
    color: appointmentTheme.colors.text.primary,
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: appointmentTheme.spacing.md,
    gap: appointmentTheme.spacing.sm,
  },
  rejectButton: {
    flex: 1,
    backgroundColor: appointmentTheme.colors.status.error,
    paddingVertical: appointmentTheme.spacing.md,
    paddingHorizontal: appointmentTheme.spacing.lg,
    borderRadius: appointmentTheme.borderRadius.md,
    alignItems: 'center',
  },
  rejectButtonText: {
    color: '#fff',
    fontSize: appointmentTheme.typography.button.fontSize,
    fontWeight: appointmentTheme.typography.button.fontWeight,
  },
  approveButton: {
    flex: 1,
    backgroundColor: appointmentTheme.colors.status.approved,
    paddingVertical: appointmentTheme.spacing.md,
    paddingHorizontal: appointmentTheme.spacing.lg,
    borderRadius: appointmentTheme.borderRadius.md,
    alignItems: 'center',
  },
  approveButtonText: {
    color: '#fff',
    fontSize: appointmentTheme.typography.button.fontSize,
    fontWeight: appointmentTheme.typography.button.fontWeight,
  },
  detailsButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: appointmentTheme.colors.primary,
    paddingVertical: appointmentTheme.spacing.sm,
    paddingHorizontal: appointmentTheme.spacing.lg,
    borderRadius: appointmentTheme.borderRadius.md,
    alignItems: 'center',
  },
  detailsButtonText: {
    color: appointmentTheme.colors.primary,
    fontSize: appointmentTheme.typography.button.fontSize,
    fontWeight: appointmentTheme.typography.button.fontWeight,
  },
});

export default ApprovalCard;
