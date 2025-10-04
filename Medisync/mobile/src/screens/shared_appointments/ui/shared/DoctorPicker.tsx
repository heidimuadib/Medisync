import React from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, ScrollView, StyleSheet } from 'react-native';
import { Doctor } from '../../types/appointment.types';
import { appointmentTheme, commonStyles } from '../../theme';
import ProfileImage from '../../../sharedprofile/component/sharedcomponents/ProfileImage';

interface DoctorPickerProps {
  selectedDoctor: Doctor | null;
  onSelect: (doctor: Doctor) => void;
  onViewDoctor?: (doctor: Doctor) => void;
  doctors: Doctor[];
  loading: boolean;
  error: string | undefined;
  refresh: () => void;
}


export const DoctorPicker: React.FC<DoctorPickerProps> = ({ 
  selectedDoctor, 
  onSelect, 
  onViewDoctor, 
  doctors, 
  loading, 
  error, 
  refresh 
}) => {

  if (loading) {
    return (
      <View style={[commonStyles.flex1, commonStyles.alignCenter, commonStyles.justifyCenter, { padding: appointmentTheme.spacing.lg }]}>
        <ActivityIndicator color={appointmentTheme.colors.primary} />
        <Text style={[commonStyles.textSecondary, { marginTop: appointmentTheme.spacing.sm }]}>Loading doctors...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[commonStyles.alignCenter, { padding: appointmentTheme.spacing.lg }]}>
        <Text style={[commonStyles.textError, { marginBottom: appointmentTheme.spacing.sm }]}>Failed to load doctors</Text>
        <TouchableOpacity 
          onPress={refresh} 
          style={[
            commonStyles.buttonPrimary,
            { paddingHorizontal: appointmentTheme.spacing.lg, paddingVertical: appointmentTheme.spacing.sm }
          ]}
        >
          <Text style={commonStyles.buttonTextPrimary}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!loading && !error && doctors.length === 0) {
    return (
      <View style={[commonStyles.flex1, commonStyles.alignCenter, commonStyles.justifyCenter, { padding: appointmentTheme.spacing.lg }]}>
        <Text style={[commonStyles.textSecondary, { marginBottom: appointmentTheme.spacing.sm }]}>No doctors available.</Text>
        <TouchableOpacity 
          onPress={refresh} 
          style={[commonStyles.buttonPrimary, { paddingHorizontal: appointmentTheme.spacing.lg, paddingVertical: appointmentTheme.spacing.sm }]}
        >
          <Text style={commonStyles.buttonTextPrimary}>Refresh</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={{ padding: appointmentTheme.spacing.lg }}>
      <View style={commonStyles.column}>
        {doctors.map((doc) => {
          const active = selectedDoctor?.id === doc.id || selectedDoctor?.userId === doc.userId;
          return (
            <View key={doc.id || doc.userId} style={{ width: '100%', position: 'relative' }}>
              {/* Absolute 'View' button sits above, not nested inside the select touchable */}
              <TouchableOpacity
                onPress={() => onViewDoctor && onViewDoctor(doc)}
                activeOpacity={0.8}
                style={{
                  position: 'absolute',
                  right: appointmentTheme.spacing.sm,
                  top: appointmentTheme.spacing.sm,
                  paddingHorizontal: appointmentTheme.spacing.sm,
                  paddingVertical: appointmentTheme.spacing.xs,
                  borderRadius: 9999,
                  borderWidth: 1,
                  borderColor: appointmentTheme.colors.border,
                  backgroundColor: appointmentTheme.colors.white,
                  zIndex: 10,
                }}
              >
                <Text style={{ color: appointmentTheme.colors.primary, fontWeight: '700', fontSize: 12 }}>View</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => onSelect(doc)}
                activeOpacity={0.8}
                style={[
                  styles.doctorCard,
                  {
                    backgroundColor: active ? '#EFF6FF' : '#FFFFFF',
                    borderColor: active ? appointmentTheme.colors.primary : '#E5E7EB',
                    borderWidth: active ? 2 : 1,
                  }
                ]}
              >
                {/* White-Blue Gradient Overlay */}
                <View style={[
                  styles.gradientOverlay,
                  {
                    backgroundColor: active 
                      ? 'rgba(59, 130, 246, 0.05)' 
                      : 'rgba(255, 255, 255, 0.8)',
                  }
                ]} />
                
                {/* Card Content */}
                <View style={styles.cardContent}>
                  {/* Profile Image Section */}
                  <View style={styles.profileSection}>
                    <ProfileImage 
                      user={doc} 
                      size={64} 
                      backgroundColor={active ? appointmentTheme.colors.primary : '#6B7280'}
                      textColor={appointmentTheme.colors.white}
                      showBorder={true}
                      borderColor={active ? appointmentTheme.colors.primary : '#E5E7EB'}
                    />
                  </View>
                  
                  {/* Doctor Info Section */}
                  <View style={styles.infoSection}>
                    <Text style={[
                      styles.doctorName,
                      { color: active ? appointmentTheme.colors.primary : '#1F2937' }
                    ]}>
                      Dr. {doc.firstName} {doc.lastName}
                    </Text>
                    
                    {!!doc.specialization && (
                      <View style={styles.specializationContainer}>
                        <Text style={[
                          styles.specialization,
                          { color: active ? '#3B82F6' : '#6B7280' }
                        ]}>
                          {doc.specialization}
                        </Text>
                      </View>
                    )}
                    
                    {/* Additional Info */}
                    <View style={styles.additionalInfo}>
                      {doc.experience && (
                        <View style={styles.infoBadge}>
                          <Text style={styles.infoBadgeText}>
                            {doc.experience} years exp
                          </Text>
                        </View>
                      )}
                      {doc.rating && (
                        <View style={styles.infoBadge}>
                          <Text style={styles.infoBadgeText}>
                            ⭐ {doc.rating}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  doctorCard: {
    borderRadius: 16,
    marginBottom: appointmentTheme.spacing.md,
    overflow: 'hidden',
    position: 'relative',
    ...appointmentTheme.shadows.md,
  },
  gradientOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 16,
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: appointmentTheme.spacing.lg,
    position: 'relative',
    zIndex: 1,
  },
  profileSection: {
    marginRight: appointmentTheme.spacing.md,
  },
  infoSection: {
    flex: 1,
    justifyContent: 'center',
  },
  doctorName: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  specializationContainer: {
    marginBottom: 8,
  },
  specialization: {
    fontSize: 14,
    fontWeight: '500',
    fontStyle: 'italic',
  },
  additionalInfo: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  infoBadge: {
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.2)',
  },
  infoBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3B82F6',
  },
});