import React from 'react';
import { View, Text, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { Doctor } from '../../types/appointment.types';
import { appointmentTheme, commonStyles } from '../../theme';
import ProfileImage from '../../../sharedprofile/component/sharedcomponents/ProfileImage';

interface ConfirmBookingProps {
  doctor: Doctor | null;
  date: string | null;
  reason: string;
  onReasonChange: (reason: string) => void;
  onConfirm: () => void;
  loading?: boolean;
  error?: string;
}

export const ConfirmBooking: React.FC<ConfirmBookingProps> = ({
  doctor,
  date,
  reason,
  onReasonChange,
  onConfirm,
  loading,
  error,
}) => {
  const formatDate = (dateString: string | null) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : undefined} 
      style={styles.container}
    >
      <ScrollView 
        keyboardShouldPersistTaps="handled" 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Modern Confirmation Container */}
        <View style={styles.confirmationContainer}>
          {/* Header Section */}
          <View style={styles.headerSection}>
            <Text style={styles.headerTitle}>Confirm Appointment</Text>
            <Text style={styles.headerSubtitle}>Review your booking details before confirming</Text>
          </View>

          {/* Error Display */}
          {error && (
            <View style={styles.errorCard}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {/* Doctor Information Card */}
          <View style={styles.doctorCard}>
            <View style={styles.doctorHeader}>
              <Text style={styles.cardTitle}>Doctor Information</Text>
            </View>
            
            <View style={styles.doctorInfo}>
              <ProfileImage 
                user={doctor} 
                size={60} 
                backgroundColor={appointmentTheme.colors.primary}
                textColor={appointmentTheme.colors.white}
                showBorder={true}
                borderColor={appointmentTheme.colors.primary}
              />
              
              <View style={styles.doctorDetails}>
                <Text style={styles.doctorName}>
                  Dr. {doctor ? 
                    `${doctor.firstName || ''} ${doctor.lastName || ''}`.trim() || 
                    `${(doctor as any).name || ''}`.trim() || 
                    `${(doctor as any).fullName || ''}`.trim() || 
                    'Unknown' 
                    : 'Not Selected'}
                </Text>
                
                {doctor?.specialization && (
                  <Text style={styles.doctorSpecialization}>
                    {doctor.specialization}
                  </Text>
                )}
                
                {doctor?.experience && (
                  <Text style={styles.doctorExperience}>
                    {doctor.experience} years of experience
                  </Text>
                )}
              </View>
            </View>
          </View>

          {/* Appointment Details Card */}
          <View style={styles.detailsCard}>
            <Text style={styles.cardTitle}>Appointment Details</Text>
            
            <View style={styles.detailRow}>
              <View style={styles.detailIcon}>
                <Text style={styles.detailIconText}>📅</Text>
              </View>
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Date</Text>
                <Text style={styles.detailValue}>{formatDate(date)}</Text>
              </View>
            </View>
            
            <View style={styles.detailRow}>
              <View style={styles.detailIcon}>
                <Text style={styles.detailIconText}>⏰</Text>
              </View>
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Time</Text>
                <Text style={styles.detailValue}>To be confirmed</Text>
              </View>
            </View>
          </View>

          {/* Reason for Visit Card */}
          <View style={styles.reasonCard}>
            <Text style={styles.cardTitle}>Reason for Visit</Text>
            <Text style={styles.reasonSubtitle}>
              Let your doctor know why you're scheduling this appointment (optional)
            </Text>
            
            <TextInput
              value={reason}
              onChangeText={onReasonChange}
              placeholder="e.g., Regular checkup, specific symptoms, follow-up..."
              multiline
              numberOfLines={4}
              style={styles.reasonInput}
              placeholderTextColor={appointmentTheme.colors.text.secondary}
              returnKeyType="done"
              blurOnSubmit
            />
          </View>

          {/* Confirm Button */}
          <TouchableOpacity
            onPress={onConfirm}
            disabled={loading}
            activeOpacity={0.8}
            style={[
              styles.confirmButton,
              { 
                backgroundColor: loading 
                  ? appointmentTheme.colors.background.secondary 
                  : appointmentTheme.colors.success,
                opacity: loading ? 0.7 : 1,
              }
            ]}
          >
            <Text style={styles.confirmButtonText}>
              {loading ? 'Booking Appointment...' : 'Confirm Booking'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: appointmentTheme.colors.background.primary,
  },
  scrollContent: {
    padding: appointmentTheme.spacing.lg,
    paddingBottom: appointmentTheme.spacing.xl,
  },
  confirmationContainer: {
    backgroundColor: appointmentTheme.colors.white,
    borderRadius: 20,
    padding: appointmentTheme.spacing.lg,
    ...appointmentTheme.shadows.lg,
    borderWidth: 1,
    borderColor: appointmentTheme.colors.border,
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: appointmentTheme.spacing.xl,
    paddingBottom: appointmentTheme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: appointmentTheme.colors.border,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: appointmentTheme.colors.text.primary,
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: appointmentTheme.colors.text.secondary,
    textAlign: 'center',
  },
  errorCard: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
    borderWidth: 1,
    borderRadius: 12,
    padding: appointmentTheme.spacing.md,
    marginBottom: appointmentTheme.spacing.lg,
  },
  errorText: {
    color: '#DC2626',
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },
  doctorCard: {
    marginBottom: appointmentTheme.spacing.lg,
    padding: appointmentTheme.spacing.lg,
    backgroundColor: appointmentTheme.colors.background.primary,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: appointmentTheme.colors.border,
  },
  doctorHeader: {
    marginBottom: appointmentTheme.spacing.md,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: appointmentTheme.colors.text.primary,
  },
  doctorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  doctorDetails: {
    flex: 1,
    marginLeft: appointmentTheme.spacing.md,
  },
  doctorName: {
    fontSize: 18,
    fontWeight: '700',
    color: appointmentTheme.colors.text.primary,
    marginBottom: 4,
  },
  doctorSpecialization: {
    fontSize: 14,
    fontWeight: '500',
    color: appointmentTheme.colors.primary,
    fontStyle: 'italic',
    marginBottom: 2,
  },
  doctorExperience: {
    fontSize: 12,
    color: appointmentTheme.colors.text.secondary,
  },
  detailsCard: {
    marginBottom: appointmentTheme.spacing.lg,
    padding: appointmentTheme.spacing.lg,
    backgroundColor: appointmentTheme.colors.background.primary,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: appointmentTheme.colors.border,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: appointmentTheme.spacing.md,
  },
  detailIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: appointmentTheme.colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: appointmentTheme.spacing.md,
  },
  detailIconText: {
    fontSize: 18,
  },
  detailContent: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: appointmentTheme.colors.text.secondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 16,
    fontWeight: '600',
    color: appointmentTheme.colors.text.primary,
  },
  reasonCard: {
    marginBottom: appointmentTheme.spacing.xl,
    padding: appointmentTheme.spacing.lg,
    backgroundColor: appointmentTheme.colors.background.primary,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: appointmentTheme.colors.border,
  },
  reasonSubtitle: {
    fontSize: 14,
    color: appointmentTheme.colors.text.secondary,
    marginBottom: appointmentTheme.spacing.md,
    lineHeight: 20,
  },
  reasonInput: {
    backgroundColor: appointmentTheme.colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: appointmentTheme.colors.border,
    padding: appointmentTheme.spacing.md,
    fontSize: 16,
    color: appointmentTheme.colors.text.primary,
    textAlignVertical: 'top',
    minHeight: 100,
    ...appointmentTheme.shadows.sm,
  },
  confirmButton: {
    backgroundColor: appointmentTheme.colors.success,
    paddingVertical: appointmentTheme.spacing.lg,
    paddingHorizontal: appointmentTheme.spacing.xl,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    ...appointmentTheme.shadows.lg,
  },
  confirmButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: appointmentTheme.colors.white,
  },
});

export default ConfirmBooking;