import React from 'react';
import { View, Text, Image, ActivityIndicator, ScrollView, StyleSheet } from 'react-native';
// @ts-ignore - TS resolver sometimes fails on .ts in some setups
import { useDoctorDetails } from '../../hooks/useDoctorDetails';
import { appointmentTheme } from '../../theme';
import { Doctor } from '../../types/appointment.types';

type Props = {
  doctorId?: string;
  // or pass preloaded minimal info
  doctor?: {
    id: string;
    firstName: string;
    lastName: string;
    profilePictureUrl?: string;
    specialization?: string;
  };
};

const DoctorDetails: React.FC<Props> = ({ doctorId, doctor }) => {
  // Web usage passes props directly; native navigation can still pass props
  const paramDoctorId = doctorId;
  const paramDoctor = doctor;
  const { doctor: full, loading, error, reload } = useDoctorDetails(paramDoctorId, paramDoctor as any);
  const d = full || (paramDoctor as any);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={appointmentTheme.colors.primary} />
        <Text style={styles.loadingText}>Loading doctor...</Text>
      </View>
    );
  }

  if (error || !d) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>{error || 'Doctor not found'}</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <View style={styles.profileSection}>
        <Image
          source={
            d.profilePictureUrl
              ? { uri: d.profilePictureUrl }
              : { uri: 'https://via.placeholder.com/120x120/6B7280/FFFFFF?text=DR' } // fallback image
          }
          style={styles.profileImage}
        />
        <Text style={styles.doctorName}>
          Dr. {d.firstName} {d.lastName}
        </Text>
        {d.specialization && (
          <Text style={styles.specialization}>{d.specialization}</Text>
        )}
      </View>

      <View style={styles.detailsSection}>
        {d.bio && (
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>About</Text>
            <Text style={styles.detailValue}>{d.bio}</Text>
          </View>
        )}

        {d.experience && (
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Experience</Text>
            <Text style={styles.detailValue}>{d.experience} years</Text>
          </View>
        )}

        {d.consultationFee && (
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Consultation Fee</Text>
            <Text style={styles.detailValue}>₱{d.consultationFee}</Text>
          </View>
        )}

        {d.languages && d.languages.length > 0 && (
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Languages</Text>
            <Text style={styles.detailValue}>{d.languages.join(', ')}</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: appointmentTheme.colors.background.primary,
  },
  contentContainer: {
    padding: appointmentTheme.spacing.lg,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: appointmentTheme.spacing.lg,
  },
  loadingText: {
    marginTop: appointmentTheme.spacing.md,
    fontSize: appointmentTheme.typography.body.fontSize,
    color: appointmentTheme.colors.text.muted,
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: appointmentTheme.spacing.lg,
  },
  errorText: {
    fontSize: appointmentTheme.typography.body.fontSize,
    color: appointmentTheme.colors.status.error,
    textAlign: 'center',
  },
  profileSection: {
    alignItems: 'center',
    marginBottom: appointmentTheme.spacing.xl,
  },
  profileImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    marginBottom: appointmentTheme.spacing.md,
    backgroundColor: appointmentTheme.colors.border,
  },
  doctorName: {
    fontSize: appointmentTheme.typography.h2.fontSize,
    fontWeight: appointmentTheme.typography.h2.fontWeight,
    color: appointmentTheme.colors.text.primary,
    marginBottom: appointmentTheme.spacing.xs,
  },
  specialization: {
    fontSize: appointmentTheme.typography.body.fontSize,
    color: appointmentTheme.colors.text.muted,
  },
  detailsSection: {
    backgroundColor: appointmentTheme.colors.background.secondary,
    borderRadius: appointmentTheme.borderRadius.lg,
    padding: appointmentTheme.spacing.lg,
  },
  detailItem: {
    marginBottom: appointmentTheme.spacing.md,
  },
  detailLabel: {
    fontSize: appointmentTheme.typography.caption.fontSize,
    fontWeight: appointmentTheme.typography.caption.fontWeight,
    color: appointmentTheme.colors.text.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: appointmentTheme.spacing.xs,
  },
  detailValue: {
    fontSize: appointmentTheme.typography.body.fontSize,
    color: appointmentTheme.colors.text.primary,
    lineHeight: appointmentTheme.typography.body.lineHeight * 1.2,
  },
});

export default DoctorDetails;
