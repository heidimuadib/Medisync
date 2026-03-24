import React, { useMemo, useCallback } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, FlatList, StyleSheet, ListRenderItem, Platform } from 'react-native';
import { Doctor } from '../../types/appointment.types';
import { appointmentTheme, commonStyles } from '../../theme';
import ProfileImage from '../../../sharedprofile/component/sharedcomponents/ProfileImage';
import { Stethoscope, Award, Star, Clock, MapPin, CheckCircle2, ShieldCheck, Users, CalendarPlus } from 'lucide-react-native';

interface DoctorPickerProps {
  selectedDoctor: Doctor | null;
  onSelect: (doctor: Doctor) => void;
  onViewDoctor?: (doctor: Doctor) => void;
  onBookAppointment?: (doctor: Doctor) => void;
  doctors: Doctor[];
  loading: boolean;
  error: string | undefined;
  refresh: () => void;
  cardSpacing?: number;
  horizontalPadding?: number;
}


export const DoctorPicker: React.FC<DoctorPickerProps> = ({ 
  selectedDoctor, 
  onSelect, 
  onViewDoctor, 
  onBookAppointment,
  doctors, 
  loading, 
  error, 
  refresh,
  cardSpacing = appointmentTheme.spacing.md,
  horizontalPadding = appointmentTheme.spacing.lg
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
        {/* Appointment doctor selection card */}
        <TouchableOpacity
            onPress={() => onSelect(doc)}
            activeOpacity={0.95}
            style={[
              styles.doctorCard,
              {
                backgroundColor: active ? '#F0F9FF' : '#FFFFFF',
                borderWidth: 0,
              }
            ]}
          >
                  {/* Simple overlay instead of LinearGradient to avoid IllegalViewOperationException with FlatList removeClippedSubviews on Android */}
                  {active && (
                    <View
                      style={[styles.gradientOverlay, { backgroundColor: 'rgba(100, 116, 139, 0.04)' }]}
                    />
                  )}
                
                {/* Card Content */}
                <View style={styles.cardContent}>
                  {/* Profile Image Section with Verification Badge */}
                  <View style={styles.profileSection}>
                    <View style={styles.profileImageContainer}>
                      <ProfileImage 
                        user={doc} 
                        size={76} 
                        backgroundColor={active ? '#3B82F6' : '#94A3B8'}
                        textColor={appointmentTheme.colors.white}
                        showBorder={true}
                        borderColor={active ? '#3B82F6' : '#FFFFFF'}
                      />
                      {/* Verification Badge */}
                      <View style={[
                        styles.verificationBadge,
                        { backgroundColor: active ? '#10B981' : '#64748B' }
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
                        { color: active ? '#0F172A' : '#1F2937' }
                      ]}>
                        Dr. {doc.firstName} {doc.lastName}
                      </Text>
                      {active && (
                        <CheckCircle2 size={18} {...({ color: '#3B82F6', strokeWidth: 2.5 } as any)} />
                      )}
                    </View>
                    
                    {!!doc.specialization && (
                      <View style={styles.specializationContainer}>
                        <Stethoscope 
                          size={14} 
                          {...({ color: active ? '#475569' : '#64748B', strokeWidth: 2 } as any)}
                        />
                        <Text style={[
                          styles.specialization,
                          { color: active ? '#475569' : '#64748B' }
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
                          {...({ color: active ? '#475569' : '#6B7280', strokeWidth: 2 } as any)}
                        />
                        <Text style={[
                          styles.contactText,
                          { color: active ? '#475569' : '#6B7280' }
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
                            backgroundColor: active ? 'rgba(71, 85, 105, 0.1)' : 'rgba(100, 116, 139, 0.05)',
                            borderColor: active ? 'rgba(71, 85, 105, 0.2)' : 'rgba(100, 116, 139, 0.1)'
                          }
                        ]}>
                          <Award size={11} {...({ color: active ? '#334155' : '#64748B', strokeWidth: 2.5 } as any)} />
                          <Text style={[
                            styles.infoBadgeText,
                            { color: active ? '#334155' : '#64748B' }
                          ]}>
                            {doc.experience} years exp.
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
                            {doc.rating} Rating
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

                    {/* Action Buttons Row */}
                    <View style={styles.actionRow}>
                      {onViewDoctor && (
                        <TouchableOpacity
                          onPress={() => onViewDoctor(doc)}
                          activeOpacity={0.7}
                          style={[
                            styles.viewProfileButton,
                            { 
                              backgroundColor: active ? '#FFFFFF' : '#F8FAFC'
                            }
                          ]}
                        >
                          <Users size={14} {...({ color: active ? '#3B82F6' : '#64748B' } as any)} />
                          <Text 
                            style={[
                              styles.viewProfileText,
                              { color: active ? '#3B82F6' : '#64748B' }
                            ]}
                            numberOfLines={1}
                            ellipsizeMode="tail"
                          >
                            Profile
                          </Text>
                        </TouchableOpacity>
                      )}
                      {onBookAppointment && (
                        <TouchableOpacity
                          onPress={() => onBookAppointment(doc)}
                          activeOpacity={0.7}
                          style={[
                            styles.bookButton,
                            { 
                              backgroundColor: active ? '#2563EB' : '#3B82F6',
                            }
                          ]}
                        >
                          <CalendarPlus size={14} {...({ color: '#FFFFFF' } as any)} />
                          <Text 
                            style={styles.bookButtonText}
                            numberOfLines={1}
                            ellipsizeMode="tail"
                          >
                            Book Now
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            </View>
          );
  }, [selectedDoctor, onSelect, onViewDoctor, onBookAppointment, horizontalPadding, cardSpacing]);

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
    backgroundColor: '#FFFFFF',
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 15,
    elevation: 6,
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
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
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
    alignSelf: 'flex-start',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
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
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  viewProfileButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
  },
  viewProfileText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  bookButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  bookButtonText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
    color: '#FFFFFF',
  },
});