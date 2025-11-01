import React, { useMemo, useCallback } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, FlatList, StyleSheet, ListRenderItem } from 'react-native';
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
  cardSpacing?: number; // Optional spacing between cards
  horizontalPadding?: number; // Optional horizontal padding (controls card width)
}


export const DoctorPicker: React.FC<DoctorPickerProps> = ({ 
  selectedDoctor, 
  onSelect, 
  onViewDoctor, 
  doctors, 
  loading, 
  error, 
  refresh,
  cardSpacing = appointmentTheme.spacing.md, // Default to md (16px)
  horizontalPadding = appointmentTheme.spacing.lg // Default to lg (24px)
}) => {
  // Only show loading spinner if we have no doctors AND are loading
  // With lazy loading, we don't want to block the UI if we already have some doctors
  const shouldShowLoading = loading && doctors.length === 0;

  if (shouldShowLoading) {
    return (
      <View style={[commonStyles.flex1, commonStyles.alignCenter, commonStyles.justifyCenter, { padding: appointmentTheme.spacing.lg }]}>
        <ActivityIndicator color={appointmentTheme.colors.primary} />
        <Text style={[commonStyles.textSecondary, { marginTop: appointmentTheme.spacing.sm }]}>Loading doctors...</Text>
      </View>
    );
  }

  if (error && doctors.length === 0) {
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

  // Memoized render item for FlatList - prevents unnecessary re-renders
  const renderDoctorCard = useCallback<ListRenderItem<Doctor>>(({ item: doc }) => {
    const active = selectedDoctor?.id === doc.id || selectedDoctor?.userId === doc.userId;
    
    return (
      <View style={{ width: '100%', position: 'relative', paddingHorizontal: horizontalPadding, marginBottom: cardSpacing }}>
              {/* Absolute 'View' button sits above, not nested inside the select touchable */}
        {onViewDoctor && (
              <TouchableOpacity
            onPress={() => onViewDoctor(doc)}
                activeOpacity={0.8}
                style={{
                  position: 'absolute',
              right: appointmentTheme.spacing.sm + appointmentTheme.spacing.lg,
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
        )}

              <TouchableOpacity
                onPress={() => onSelect(doc)}
          activeOpacity={0.7}
          delayPressIn={0}
          delayPressOut={0}
                style={[
                  styles.doctorCard,
                  {
                    backgroundColor: active ? '#EFF6FF' : '#FFFFFF',
              borderColor: '#E5E7EB',
              borderWidth: active ? 0 : 1,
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
                      👨‍⚕️ Dr. {doc.firstName} {doc.lastName}
                    </Text>
                    
                    {!!doc.specialization && (
                      <View style={styles.specializationContainer}>
                        <Text style={[
                          styles.specialization,
                          { color: active ? '#3B82F6' : '#6B7280' }
                        ]}>
                          🩺 {doc.specialization}
                        </Text>
                      </View>
                    )}
                    
              {/* Clinic Info */}
              {doc.clinic && (
                      <View style={styles.contactInfo}>
                        <Text style={[
                          styles.contactText,
                          { color: active ? '#3B82F6' : '#6B7280' }
                        ]}>
                    🏥 {doc.clinic}
                        </Text>
                      </View>
                    )}
                    
                    {/* Additional Info */}
                    <View style={styles.additionalInfo}>
                      {doc.experience && (
                        <View style={[
                          styles.infoBadge,
                          { backgroundColor: active ? 'rgba(59, 130, 246, 0.15)' : 'rgba(59, 130, 246, 0.1)' }
                        ]}>
                          <Text style={[
                            styles.infoBadgeText,
                            { color: active ? '#1D4ED8' : '#3B82F6' }
                          ]}>
                            🏥 {doc.experience} years exp
                          </Text>
                        </View>
                      )}
                      {doc.rating && (
                        <View style={[
                          styles.infoBadge,
                          { backgroundColor: active ? 'rgba(16, 185, 129, 0.15)' : 'rgba(16, 185, 129, 0.1)' }
                        ]}>
                          <Text style={[
                            styles.infoBadgeText,
                            { color: active ? '#047857' : '#10B981' }
                          ]}>
                            ⭐ {doc.rating}
                          </Text>
                        </View>
                      )}
                      {doc.consultationFee && (
                        <View style={[
                          styles.infoBadge,
                          { backgroundColor: active ? 'rgba(245, 158, 11, 0.15)' : 'rgba(245, 158, 11, 0.1)' }
                        ]}>
                          <Text style={[
                            styles.infoBadgeText,
                            { color: active ? '#B45309' : '#F59E0B' }
                          ]}>
                            💰 ₱{doc.consultationFee}
                          </Text>
                        </View>
                      )}
                    </View>
                    
                    {/* Availability Status */}
                    <View style={styles.availabilityContainer}>
                      <View style={[
                        styles.availabilityBadge,
                        { backgroundColor: active ? '#D1FAE5' : '#F0FDF4' }
                      ]}>
                        <Text style={[
                          styles.availabilityText,
                          { color: active ? '#047857' : '#10B981' }
                        ]}>
                          🟢 Available Today
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            </View>
          );
  }, [selectedDoctor, onSelect, onViewDoctor]);

  // Memoize key extractor
  const keyExtractor = useCallback((item: Doctor) => item.id || item.userId || String(Math.random()), []);

  // Memoize getItemLayout for better performance
  const getItemLayout = useCallback((_data: any, index: number) => ({
    length: 200, // Approximate card height
    offset: 200 * index,
    index,
  }), []);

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
    <FlatList
      data={doctors}
      renderItem={renderDoctorCard}
      keyExtractor={keyExtractor}
      getItemLayout={getItemLayout}
      contentContainerStyle={{ paddingTop: 10, paddingBottom: appointmentTheme.spacing.lg }}
      initialNumToRender={3} // Only render first 3 cards initially
      maxToRenderPerBatch={5} // Render 5 more per batch
      windowSize={5} // Keep 5 screens worth of items in memory
      removeClippedSubviews={true} // Remove off-screen items from native view hierarchy
      updateCellsBatchingPeriod={50} // Batch update period
      ListEmptyComponent={null} // No empty component - handled above
    />
  );
};

const styles = StyleSheet.create({
  doctorCard: {
    borderRadius: 16,
    marginBottom: appointmentTheme.spacing.md,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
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
    alignItems: 'flex-start',
    paddingVertical: appointmentTheme.spacing.lg,
    paddingLeft: appointmentTheme.spacing.sm,
    paddingRight: appointmentTheme.spacing.md,
    position: 'relative',
    zIndex: 1,
  },
  profileSection: {
    marginRight: appointmentTheme.spacing.sm,
  },
  infoSection: {
    flex: 1,
    justifyContent: 'flex-start',
    paddingTop: appointmentTheme.spacing.xs,
    paddingRight: appointmentTheme.spacing.xl,
  },
  doctorName: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 6,
    letterSpacing: 0.5,
    lineHeight: 30,
    minHeight: 26,
  },
  specializationContainer: {
    marginBottom: 6,
  },
  specialization: {
    fontSize: 14,
    fontWeight: '500',
    fontStyle: 'italic',
  },
  contactInfo: {
    marginBottom: 4,
  },
  contactText: {
    fontSize: 12,
    fontWeight: '500',
  },
  additionalInfo: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 8,
  },
  infoBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.2)',
  },
  infoBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  availabilityContainer: {
    marginTop: 4,
  },
  availabilityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  availabilityText: {
    fontSize: 11,
    fontWeight: '600',
  },
});