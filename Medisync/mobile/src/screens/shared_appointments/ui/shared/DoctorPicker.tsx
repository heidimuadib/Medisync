import React, { useMemo, useCallback } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, FlatList, StyleSheet, ListRenderItem, Platform } from 'react-native';
import { Doctor } from '../../types/appointment.types';
import { appointmentTheme, commonStyles } from '../../theme';
import ProfileImage from '../../../sharedprofile/component/sharedcomponents/ProfileImage';
import { Stethoscope, Award, Star, DollarSign, Clock, MapPin, CheckCircle2, ShieldCheck } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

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
                  activeOpacity={0.95}
                  style={[
                    styles.doctorCard,
                    {
                      backgroundColor: active ? '#FFFFFF' : '#FFFFFF',
                      borderColor: active ? appointmentTheme.colors.primary : '#E5E7EB',
                      borderWidth: active ? 2 : 1,
                    }
                  ]}
                >
                  {/* Modern Gradient Overlay */}
                  {active && (
                    <LinearGradient
                      colors={['rgba(59, 130, 246, 0.08)', 'rgba(147, 197, 253, 0.04)', 'rgba(255, 255, 255, 0.02)']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.gradientOverlay}
                    />
                  )}
                
                {/* Card Content */}
                <View style={styles.cardContent}>
                  {/* Profile Image Section with Verification Badge */}
                  <View style={styles.profileSection}>
                    <View style={styles.profileImageContainer}>
                      <ProfileImage 
                        user={doc} 
                        size={68} 
                        backgroundColor={active ? appointmentTheme.colors.primary : '#6B7280'}
                        textColor={appointmentTheme.colors.white}
                        showBorder={true}
                        borderColor={active ? appointmentTheme.colors.primary : '#E5E7EB'}
                      />
                      {/* Verification Badge */}
                      <View style={[
                        styles.verificationBadge,
                        { backgroundColor: active ? '#10B981' : '#3B82F6' }
                      ]}>
                        <ShieldCheck size={12} {...({ color: '#FFFFFF', strokeWidth: 3 } as any)} />
                      </View>
                    </View>
                  </View>
                  
                  {/* Doctor Info Section */}
                  <View style={styles.infoSection}>
                    <View style={styles.doctorNameRow}>
                      <Text style={[
                        styles.doctorName,
                        { color: active ? appointmentTheme.colors.primary : '#1F2937' }
                      ]}>
                        Dr. {doc.firstName} {doc.lastName}
                      </Text>
                      {active && (
                        <CheckCircle2 size={18} {...({ color: appointmentTheme.colors.primary, strokeWidth: 2.5 } as any)} />
                      )}
                    </View>
                    
                    {!!doc.specialization && (
                      <View style={styles.specializationContainer}>
                        <Stethoscope 
                          size={14} 
                          {...({ color: active ? '#3B82F6' : '#6B7280', strokeWidth: 2 } as any)}
                        />
                        <Text style={[
                          styles.specialization,
                          { color: active ? '#3B82F6' : '#6B7280' }
                        ]}>
                          {doc.specialization}
                        </Text>
                      </View>
                    )}
                    
              {/* Clinic Info */}
              {doc.clinic && (
                      <View style={styles.contactInfo}>
                        <MapPin 
                          size={12} 
                          {...({ color: active ? '#3B82F6' : '#6B7280', strokeWidth: 2 } as any)}
                        />
                        <Text style={[
                          styles.contactText,
                          { color: active ? '#3B82F6' : '#6B7280' }
                        ]}>
                          {doc.clinic}
                        </Text>
                      </View>
                    )}
                    
                    {/* Additional Info */}
                    <View style={styles.additionalInfo}>
                      {doc.experience && (
                        <View style={[
                          styles.infoBadge,
                          { 
                            backgroundColor: active ? 'rgba(59, 130, 246, 0.15)' : 'rgba(59, 130, 246, 0.1)',
                            borderColor: active ? 'rgba(59, 130, 246, 0.3)' : 'rgba(59, 130, 246, 0.2)'
                          }
                        ]}>
                          <Award size={11} {...({ color: active ? '#1D4ED8' : '#3B82F6', strokeWidth: 2.5 } as any)} />
                          <Text style={[
                            styles.infoBadgeText,
                            { color: active ? '#1D4ED8' : '#3B82F6' }
                          ]}>
                            {doc.experience} years
                          </Text>
                        </View>
                      )}
                      {doc.rating && (
                        <View style={[
                          styles.infoBadge,
                          { 
                            backgroundColor: active ? 'rgba(245, 158, 11, 0.15)' : 'rgba(245, 158, 11, 0.1)',
                            borderColor: active ? 'rgba(245, 158, 11, 0.3)' : 'rgba(245, 158, 11, 0.2)'
                          }
                        ]}>
                          <Star size={11} {...({ color: active ? '#D97706' : '#F59E0B', strokeWidth: 2.5, fill: active ? '#F59E0B' : 'none' } as any)} />
                          <Text style={[
                            styles.infoBadgeText,
                            { color: active ? '#D97706' : '#F59E0B' }
                          ]}>
                            {doc.rating}
                          </Text>
                        </View>
                      )}
                      {doc.consultationFee && (
                        <View style={[
                          styles.infoBadge,
                          { 
                            backgroundColor: active ? 'rgba(16, 185, 129, 0.15)' : 'rgba(16, 185, 129, 0.1)',
                            borderColor: active ? 'rgba(16, 185, 129, 0.3)' : 'rgba(16, 185, 129, 0.2)'
                          }
                        ]}>
                          <DollarSign size={11} {...({ color: active ? '#047857' : '#10B981', strokeWidth: 2.5 } as any)} />
                          <Text style={[
                            styles.infoBadgeText,
                            { color: active ? '#047857' : '#10B981' }
                          ]}>
                            ₱{doc.consultationFee}
                          </Text>
                        </View>
                      )}
                    </View>
                    
                    {/* Availability Status */}
                    <View style={styles.availabilityContainer}>
                      <View style={[
                        styles.availabilityBadge,
                        { 
                          backgroundColor: active ? '#D1FAE5' : '#F0FDF4',
                          borderColor: active ? '#10B981' : '#86EFAC'
                        }
                      ]}>
                        <View style={[
                          styles.availabilityDot,
                          { backgroundColor: active ? '#047857' : '#10B981' }
                        ]} />
                        <Clock size={11} {...({ color: active ? '#047857' : '#10B981', strokeWidth: 2.5 } as any)} />
                        <Text style={[
                          styles.availabilityText,
                          { color: active ? '#047857' : '#10B981' }
                        ]}>
                          Available Today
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
    borderRadius: 24,
    marginBottom: appointmentTheme.spacing.md,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  gradientOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 24,
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 18,
    paddingLeft: appointmentTheme.spacing.md,
    paddingRight: appointmentTheme.spacing.md,
    position: 'relative',
    zIndex: 1,
  },
  profileSection: {
    marginRight: appointmentTheme.spacing.md,
  },
  profileImageContainer: {
    position: 'relative',
  },
  verificationBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  infoSection: {
    flex: 1,
    justifyContent: 'flex-start',
    paddingTop: appointmentTheme.spacing.xs,
    paddingRight: appointmentTheme.spacing.xl,
  },
  doctorNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  doctorName: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.3,
    lineHeight: 22,
  },
  specializationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 6,
  },
  specialization: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  contactInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 6,
  },
  contactText: {
    fontSize: 12,
    fontWeight: '500',
    letterSpacing: 0.1,
  },
  additionalInfo: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 8,
  },
  infoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1.5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  infoBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  availabilityContainer: {
    marginTop: 4,
  },
  availabilityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1.5,
    alignSelf: 'flex-start',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  availabilityDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  availabilityText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});