import React from 'react';
import { View, Text, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { Doctor } from '../../types/appointment.types';
import { appointmentTheme } from '../../theme';

interface StepConfirmProps {
  doctor: Doctor | null;
  date: string | null;
  time: string | null;
  reason: string;
  onReasonChange: (reason: string) => void;
  onConfirm: () => void;
  loading?: boolean;
}

const StepConfirm: React.FC<StepConfirmProps> = ({
  doctor,
  date,
  time,
  reason,
  onReasonChange,
  onConfirm,
  loading,
}) => {
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.contentContainer}>
        <View style={styles.confirmationCard}>
          <Text style={styles.confirmationTitle}>Confirm your booking</Text>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Doctor</Text>
            <Text style={styles.detailValue}>{doctor ? `Dr. ${doctor.firstName} ${doctor.lastName}` : '-'}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Date</Text>
            <Text style={styles.detailValue}>{date || '-'}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Time</Text>
            <Text style={styles.detailValue}>{time || '-'}</Text>
          </View>
        </View>

        {/* Reason for Visit Section */}
        <View style={styles.reasonCard}>
          <Text style={styles.reasonTitle}>Reason for Visit</Text>
          <Text style={styles.reasonSubtitle}>
            Let your doctor know why you're scheduling this appointment (optional)
          </Text>

          <TextInput
            style={styles.reasonInput}
            placeholder="Enter your reason for visit..."
            value={reason}
            onChangeText={onReasonChange}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />

          {doctor?.consultationFee && (
            <View style={styles.feeContainer}>
              <Text style={styles.feeLabel}>Consultation Fee:</Text>
              <Text style={styles.feeValue}>₱{doctor.consultationFee}</Text>
            </View>
          )}
        </View>

        {/* Confirm Button */}
        <TouchableOpacity
          style={[styles.confirmButton, loading && styles.confirmButtonDisabled]}
          onPress={onConfirm}
          disabled={loading}
        >
          {loading ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <ActivityIndicator size="small" color="#fff" />
              <Text style={styles.confirmButtonText}>Booking...</Text>
            </View>
          ) : (
            <Text style={styles.confirmButtonText}>Confirm Booking</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    padding: appointmentTheme.spacing.lg,
    paddingBottom: appointmentTheme.spacing.xl,
  },
  confirmationCard: {
    backgroundColor: appointmentTheme.colors.background.secondary,
    borderRadius: appointmentTheme.borderRadius.lg,
    borderWidth: 1,
    borderColor: appointmentTheme.colors.border,
    padding: appointmentTheme.spacing.lg,
    marginBottom: appointmentTheme.spacing.lg,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  confirmationTitle: {
    fontSize: appointmentTheme.typography.h3.fontSize,
    fontWeight: appointmentTheme.typography.h3.fontWeight,
    color: appointmentTheme.colors.text.primary,
    marginBottom: appointmentTheme.spacing.md,
  },
  detailRow: {
    marginBottom: appointmentTheme.spacing.sm,
  },
  detailLabel: {
    fontSize: appointmentTheme.typography.caption.fontSize,
    color: appointmentTheme.colors.text.muted,
    marginBottom: appointmentTheme.spacing.xs,
  },
  detailValue: {
    fontSize: appointmentTheme.typography.body.fontSize,
    fontWeight: appointmentTheme.typography.body.fontWeight,
    color: appointmentTheme.colors.text.primary,
  },
  reasonCard: {
    backgroundColor: appointmentTheme.colors.background.secondary,
    borderRadius: appointmentTheme.borderRadius.lg,
    borderWidth: 1,
    borderColor: appointmentTheme.colors.border,
    padding: appointmentTheme.spacing.lg,
    marginBottom: appointmentTheme.spacing.lg,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  reasonTitle: {
    fontSize: appointmentTheme.typography.h3.fontSize,
    fontWeight: appointmentTheme.typography.h3.fontWeight,
    color: appointmentTheme.colors.text.primary,
    marginBottom: appointmentTheme.spacing.xs,
  },
  reasonSubtitle: {
    fontSize: appointmentTheme.typography.body.fontSize,
    color: appointmentTheme.colors.text.muted,
    marginBottom: appointmentTheme.spacing.md,
  },
  reasonInput: {
    borderWidth: 1,
    borderColor: appointmentTheme.colors.border,
    borderRadius: appointmentTheme.borderRadius.md,
    padding: appointmentTheme.spacing.md,
    fontSize: appointmentTheme.typography.body.fontSize,
    color: appointmentTheme.colors.text.primary,
    backgroundColor: appointmentTheme.colors.background.primary,
    minHeight: 100,
  },
  feeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: appointmentTheme.spacing.md,
    paddingTop: appointmentTheme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: appointmentTheme.colors.border,
  },
  feeLabel: {
    fontSize: appointmentTheme.typography.body.fontSize,
    color: appointmentTheme.colors.text.muted,
  },
  feeValue: {
    fontSize: appointmentTheme.typography.body.fontSize,
    fontWeight: appointmentTheme.typography.body.fontWeight,
    color: appointmentTheme.colors.primary,
  },
  confirmButton: {
    backgroundColor: appointmentTheme.colors.primary,
    paddingVertical: appointmentTheme.spacing.md,
    paddingHorizontal: appointmentTheme.spacing.lg,
    borderRadius: appointmentTheme.borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmButtonDisabled: {
    opacity: 0.6,
  },
  confirmButtonText: {
    color: '#fff',
    fontSize: appointmentTheme.typography.button.fontSize,
    fontWeight: appointmentTheme.typography.button.fontWeight,
  },
});

export default StepConfirm;
