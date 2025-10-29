import React from 'react';
import { View, ScrollView, StyleSheet, ActivityIndicator, Text, TouchableOpacity } from 'react-native';
import { MediSyncColors } from '../../theme';

interface Doctor {
  id: string;
  firstName?: string;
  lastName?: string;
  first_name?: string; // Keep for backward compatibility
  last_name?: string;  // Keep for backward compatibility
  firstname?: string;  // Handle lowercase from backend
  lastname?: string;   // Handle lowercase from backend
  specialization?: string;
  roomNumber?: string;
  isAvailable?: boolean;
  waitingCount?: number;
  status?: 'Accepting' | 'Limited Slots' | 'Busy';
}

interface DoctorCardProps {
  doctor: Doctor;
  onSelect: (doctor: Doctor) => void;
  index?: number;
}

interface DoctorGridProps {
  doctors: Doctor[];
  onDoctorSelect: (doctor: Doctor) => void;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}

// DoctorCard Component
function DoctorCard({ doctor, onSelect, index = 0 }: DoctorCardProps) {
  console.log(`🔍 DoctorCard: Rendering card for ${doctor.firstname} ${doctor.lastname}`);
  
  // Get name values with fallbacks - handle all possible formats
  const firstName = doctor.firstName || doctor.first_name || doctor.firstname || '';
  const lastName = doctor.lastName || doctor.last_name || doctor.lastname || '';
  
  const getStatusConfig = (status?: string) => {
    switch (status) {
      case 'Accepting':
        return {
          backgroundColor: '#D1FAE5',
          color: '#065F46',
          dotColor: '#10B981',
          label: 'Accepting Patients'
        };
      case 'Limited Slots':
        return {
          backgroundColor: '#FEF3C7',
          color: '#92400E',
          dotColor: '#F59E0B',
          label: 'Limited Slots'
        };
      case 'Busy':
        return {
          backgroundColor: '#FEE2E2',
          color: '#991B1B',
          dotColor: '#EF4444',
          label: 'Busy'
        };
      default:
        return {
          backgroundColor: '#F3F4F6',
          color: '#374151',
          dotColor: '#6B7280',
          label: 'Available'
        };
    }
  };

  const statusConfig = getStatusConfig(doctor.status);
  const isAvailable = doctor.isAvailable && doctor.status !== 'Busy';

  return (
    <TouchableOpacity
      style={[styles.card, { marginTop: index === 0 ? 0 : 16 }]}
      onPress={() => onSelect(doctor)}
      activeOpacity={0.7}
    >
      
      {/* Top Section - Avatar and Name */}
      <View style={styles.topSection}>
        <View style={styles.avatarContainer}>
          <Text style={styles.specialtyIcon}>
            {doctor.specialization === 'Dental' ? '🦷' :
             doctor.specialization === 'Pediatrics' ? '👶' :
             doctor.specialization === 'Cardiology' ? '❤️' :
             doctor.specialization === 'Dermatology' ? '🧴' :
             doctor.specialization === 'General' ? '🩺' : '👨‍⚕️'}
          </Text>
        </View>
        <View style={styles.nameContainer}>
          <Text style={styles.doctorName}>
            Dr. {firstName} {lastName}
          </Text>
          <View style={styles.specializationContainer}>
            <Text style={styles.specialtyIconSmall}>
              {doctor.specialization === 'Dental' ? '🦷' :
               doctor.specialization === 'Pediatrics' ? '👶' :
               doctor.specialization === 'Cardiology' ? '❤️' :
               doctor.specialization === 'Dermatology' ? '🧴' :
               doctor.specialization === 'General' ? '🩺' : '👨‍⚕️'}
            </Text>
            <Text style={styles.specialization}>
              {doctor.specialization || 'General Consultation'}
            </Text>
          </View>
        </View>
      </View>

      {/* Divider */}
      <View style={styles.divider} />

      {/* Info Section */}
      <View style={styles.infoSection}>
        <View style={styles.infoItem}>
          <View style={styles.infoItemHeader}>
            <Text style={styles.infoIcon}>🏥</Text>
            <Text style={styles.infoLabel}>Room Number</Text>
          </View>
          <Text style={styles.infoValue}>Room {doctor.roomNumber || '204'}</Text>
        </View>
        <View style={styles.infoItem}>
          <View style={styles.infoItemHeader}>
            <Text style={styles.infoIcon}>👥</Text>
            <Text style={styles.infoLabel}>Queue Status</Text>
          </View>
          <Text style={styles.infoValue}>
            {doctor.waitingCount || 0} {(doctor.waitingCount || 0) === 1 ? 'patient' : 'patients'}
          </Text>
        </View>
      </View>

      {/* Status Badge */}
      <View style={styles.statusContainer}>
        <View style={[styles.statusBadge, { backgroundColor: statusConfig.backgroundColor }]}>
          <View style={[styles.statusDot, { backgroundColor: statusConfig.dotColor }]} />
          <Text style={[styles.statusText, { color: statusConfig.color }]}>
            {statusConfig.label}
          </Text>
        </View>
      </View>

      {/* Action Button */}
      <TouchableOpacity
        style={[
          styles.actionButton,
          isAvailable ? styles.actionButtonActive : styles.actionButtonDisabled
        ]}
        disabled={!isAvailable}
        onPress={() => onSelect(doctor)}
      >
        <Text style={styles.actionIcon}>
          {isAvailable ? '📋' : '⏸️'}
        </Text>
        <Text style={[
          styles.actionButtonText,
          isAvailable ? styles.actionButtonTextActive : styles.actionButtonTextDisabled
        ]}>
          {isAvailable ? 'Join Queue' : 'Not Available'}
        </Text>
        {isAvailable && <Text style={styles.arrowIcon}>→</Text>}
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

// DoctorGrid Component
export default function DoctorGrid({ 
  doctors, 
  onDoctorSelect, 
  loading = false, 
  error = null, 
  onRetry 
}: DoctorGridProps) {
  console.log('🔍 DoctorGrid: Received props:', { 
    doctorsCount: doctors?.length || 0, 
    loading, 
    error,
    doctors: doctors?.slice(0, 2) // Log first 2 doctors for debugging
  });

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3b82f6" />
        <Text style={styles.loadingText}>Loading doctors...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>{error}</Text>
        {onRetry && (
          <TouchableOpacity style={styles.retryButton} onPress={onRetry}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }

  if (!doctors || doctors.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyIcon}>👨‍⚕️</Text>
        <Text style={styles.emptyTitle}>No Doctors Available</Text>
        <Text style={styles.emptyText}>
          There are currently no doctors available. Please try again later.
        </Text>
        {onRetry && (
          <TouchableOpacity style={styles.refreshButton} onPress={onRetry}>
            <Text style={styles.refreshButtonText}>Refresh</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }

  console.log('🔍 DoctorGrid: About to render doctors:', doctors.length);
  
  return (
    <View style={styles.container}>
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.verticalScrollContent}
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
      >
        {doctors.map((doctor, index) => {
          console.log(`🔍 DoctorGrid: Rendering doctor ${index}:`, doctor.firstname, doctor.lastname);
          return (
            <DoctorCard
              key={doctor.id}
              doctor={doctor}
              onSelect={onDoctorSelect}
              index={index}
            />
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  // DoctorCard Styles - Clean Dashboard Design
  card: {
    backgroundColor: MediSyncColors.background.card,
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 8,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: MediSyncColors.border.light,
  },
  
  // Top Section - Clean Design
  topSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  
  // Avatar - Clean Design with Specialty Icon
  avatarContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: MediSyncColors.primary.main,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  specialtyIcon: {
    fontSize: 24,
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
  },
  
  // Name Container - Clean Typography
  nameContainer: {
    flex: 1,
  },
  doctorName: {
    fontSize: 18,
    fontWeight: '700',
    color: MediSyncColors.neutral.gray900,
    marginBottom: 4,
  },
  specializationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  specialtyIconSmall: {
    fontSize: 14,
    marginRight: 4,
  },
  specialization: {
    fontSize: 14,
    color: MediSyncColors.neutral.gray500,
    fontWeight: '500',
  },
  
  // Divider - Clean
  divider: {
    height: 1,
    backgroundColor: MediSyncColors.border.light,
    marginBottom: 12,
  },
  
  // Info Section - Clean
  infoSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
    backgroundColor: MediSyncColors.neutral.gray100,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: MediSyncColors.border.light,
  },
  infoItem: {
    flex: 1,
  },
  infoItemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  infoIcon: {
    fontSize: 14,
    marginRight: 4,
  },
  infoLabel: {
    fontSize: 12,
    color: MediSyncColors.neutral.gray500,
    fontWeight: '600',
  },
  infoValue: {
    fontSize: 14,
    color: MediSyncColors.neutral.gray900,
    fontWeight: '700',
  },
  
  // Status Container - Clean
  statusContainer: {
    marginBottom: 12,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  
  // Action Button - Clean
  actionButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  actionButtonActive: {
    backgroundColor: MediSyncColors.primary.main,
    borderColor: MediSyncColors.primary.main,
  },
  actionButtonDisabled: {
    backgroundColor: MediSyncColors.neutral.gray200,
    borderColor: MediSyncColors.neutral.gray200,
  },
  actionIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },
  actionButtonTextActive: {
    color: '#ffffff',
  },
  actionButtonTextDisabled: {
    color: '#94A3B8',
  },
  arrowIcon: {
    fontSize: 16,
    color: '#ffffff',
    marginLeft: 6,
    fontWeight: '700',
  },

  // DoctorGrid Styles - Vertical Layout
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  verticalScrollContent: {
    paddingVertical: 4,
    paddingBottom: 8,
    paddingHorizontal: 8,
  },
  
  // Loading State
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#64748b',
    fontWeight: '500',
  },
  
  // Error State
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  errorText: {
    fontSize: 16,
    color: '#ef4444',
    textAlign: 'center',
    marginBottom: 20,
    paddingHorizontal: 20,
  },
  retryButton: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  
  // Empty State
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 24,
    paddingHorizontal: 20,
    lineHeight: 24,
  },
  refreshButton: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  refreshButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});