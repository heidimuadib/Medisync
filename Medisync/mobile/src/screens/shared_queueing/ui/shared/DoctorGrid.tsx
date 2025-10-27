import React from 'react';
import { View, ScrollView, StyleSheet, ActivityIndicator, Text, TouchableOpacity } from 'react-native';
import LinearGradient from '../Gradient';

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
      {/* Gradient Background */}
      <LinearGradient
        colors={['#EFF6FF', '#DBEAFE', '#FFFFFF']}
        style={styles.gradientBackground}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />
      
      {/* Decorative Corner */}
      <View style={styles.decorativeCorner} />
      
      {/* Top Section - Avatar and Name */}
      <View style={styles.topSection}>
        <View style={styles.avatarContainer}>
          <Text style={styles.avatarText}>
            {firstName.charAt(0)}{lastName.charAt(0)}
          </Text>
        </View>
        <View style={styles.nameContainer}>
          <Text style={styles.doctorName}>
            Dr. {firstName} {lastName}
          </Text>
          <Text style={styles.specialization}>
            {doctor.specialization || 'General Consultation'}
          </Text>
        </View>
      </View>

      {/* Divider */}
      <View style={styles.divider} />

      {/* Info Section */}
      <View style={styles.infoSection}>
        <View style={styles.infoItem}>
          <Text style={styles.infoLabel}>Room Number</Text>
          <Text style={styles.infoValue}>Room {doctor.roomNumber || '204'}</Text>
        </View>
        <View style={styles.infoItem}>
          <Text style={styles.infoLabel}>Queue Status</Text>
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

  if (doctors.length === 0) {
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

  return (
    <ScrollView 
      style={styles.scrollView}
      contentContainerStyle={styles.verticalScrollContent}
      showsVerticalScrollIndicator={false}
      showsHorizontalScrollIndicator={false}
    >
      {doctors.map((doctor, index) => (
        <DoctorCard
          key={doctor.id}
          doctor={doctor}
          onSelect={onDoctorSelect}
          index={index}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // DoctorCard Styles - Compact Modern Design
  card: {
    borderRadius: 20,
    padding: 18,
    marginHorizontal: 16,
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.9)',
    position: 'relative',
    overflow: 'hidden',
  },
  
  // Gradient Background
  gradientBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 20,
  },
  
  // Decorative Corner - Enhanced
  decorativeCorner: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 120,
    height: 120,
    backgroundColor: 'rgba(37, 99, 235, 0.08)',
    borderBottomLeftRadius: 120,
  },
  
  // Top Section - Compact
  topSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    zIndex: 10,
  },
  
  // Avatar - Compact
  avatarContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#2563EB',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.9)',
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.5,
  },
  
  // Name Container - Enhanced Typography
  nameContainer: {
    flex: 1,
  },
  doctorName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 4,
    letterSpacing: 0.3,
  },
  specialization: {
    fontSize: 13,
    color: '#475569',
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  
  // Divider - Compact
  divider: {
    height: 1,
    backgroundColor: 'rgba(59, 130, 246, 0.15)',
    marginBottom: 16,
    borderRadius: 1,
  },
  
  // Info Section - Compact
  infoSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
    backgroundColor: 'rgba(59, 130, 246, 0.05)',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.1)',
  },
  infoItem: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 14,
    color: '#0F172A',
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  
  // Status Container - Compact
  statusContainer: {
    marginBottom: 16,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    alignSelf: 'flex-start',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  
  // Action Button - Compact
  actionButton: {
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  actionButtonActive: {
    backgroundColor: '#2563EB',
  },
  actionButtonDisabled: {
    backgroundColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  actionButtonText: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  actionButtonTextActive: {
    color: '#ffffff',
  },
  actionButtonTextDisabled: {
    color: '#94A3B8',
  },
  arrowIcon: {
    fontSize: 18,
    color: '#ffffff',
    marginLeft: 8,
    fontWeight: '800',
  },

  // DoctorGrid Styles - Vertical Layout
  scrollView: {
    flex: 1,
  },
  verticalScrollContent: {
    paddingVertical: 16,
    paddingBottom: 32,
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