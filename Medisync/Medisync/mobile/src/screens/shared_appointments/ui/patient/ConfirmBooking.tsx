import React, { useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Animated, Keyboard, Easing, ActivityIndicator } from 'react-native';
import { Doctor } from '../../types/appointment.types';
import { appointmentTheme, commonStyles } from '../../theme';
import ProfileImage from '../../../sharedprofile/component/sharedcomponents/ProfileImage';
import { useToast } from '../../../../context/ToastContext';
import { usePatient } from '../../../../context/PatientContext';
import { User, Calendar, Clock, MapPin, FileText, CheckCircle2, ArrowLeft, Sparkles } from 'lucide-react-native';

const isWeb = typeof window !== 'undefined' && typeof document !== 'undefined';

interface ConfirmBookingProps {
  doctor: Doctor | null;
  date: string | null;
  reason: string;
  onReasonChange: (reason: string) => void;
  onConfirm: () => void;
  onBack?: () => void;
  loading?: boolean;
  error?: string;
  selectedPatient?: {
    id: string;
    first_name: string;
    middle_name?: string;
    last_name: string;
    relationship_to_user: string;
    date_of_birth?: string;
    gender?: string;
    address?: string;
    primaryUserFirstName?: string;
    primaryUserLastName?: string;
  };
  appointmentTarget?: 'SELF' | 'DEPENDENT';
  scheduleBlocks?: Array<{ weekday: string; start_time: string; end_time: string; capacity_per_block?: number }>;
}

export const ConfirmBooking: React.FC<ConfirmBookingProps> = ({
  doctor,
  date,
  reason,
  onReasonChange,
  onConfirm,
  onBack,
  loading,
  error,
  selectedPatient,
  appointmentTarget = 'SELF',
  scheduleBlocks,
}) => {
  const { showToast } = useToast();
  const { selectedPatient: contextPatient } = usePatient();
  
  // Use selectedPatient prop or fallback to context patient
  const currentPatient = selectedPatient || contextPatient;

  // Get weekday from selected date (MON, TUE, WED, etc.)
  const getWeekdayFromDate = (dateString: string | null): string | null => {
    if (!dateString) return null;
    const dateObj = new Date(dateString);
    const dayIndex = dateObj.getDay();
    const weekdayMap = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
    return weekdayMap[dayIndex];
  };

  // Format time from 24h to 12h
  const formatTime24to12 = (time: string): string => {
    if (!time) return '';
    const [hour, min] = time.split(':');
    let h = Number(hour) % 12;
    if (h === 0) h = 12;
    const ampm = Number(hour) < 12 ? 'AM' : 'PM';
    return `${h}:${min} ${ampm}`;
  };

  // Get schedule for the selected date
  const getScheduleForDate = () => {
    if (!date || !scheduleBlocks || scheduleBlocks.length === 0) return null;
    const weekday = getWeekdayFromDate(date);
    if (!weekday) return null;
    
    const schedule = scheduleBlocks.find(block => block.weekday === weekday);
    if (!schedule) return null;

    const weekdayLabels: Record<string, string> = {
      'MON': 'Monday', 'TUE': 'Tuesday', 'WED': 'Wednesday', 'THU': 'Thursday',
      'FRI': 'Friday', 'SAT': 'Saturday', 'SUN': 'Sunday'
    };

    return {
      dayLabel: weekdayLabels[weekday] || weekday,
      startTime: formatTime24to12(schedule.start_time),
      endTime: formatTime24to12(schedule.end_time),
    };
  };

  const selectedDateSchedule = getScheduleForDate();

  // Animated value for keyboard animation
  const translateY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (e) => {
        Animated.timing(translateY, {
          toValue: -e.endCoordinates.height + 70,
          duration: 250,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }).start();
      }
    );

    const hideSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        Animated.timing(translateY, {
          toValue: 0,
          duration: 200,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }).start();
      }
    );

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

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

  const getPatientDisplayName = () => {
    if (!currentPatient) return 'Not Selected';
    const fullName = `${currentPatient.first_name} ${currentPatient.middle_name || ''} ${currentPatient.last_name}`.trim();
    return fullName;
  };

  const getPatientType = () => {
    if (!currentPatient) return '';
    return currentPatient.relationship_to_user === 'SELF' ? 'Primary Patient' : 'Dependent Patient';
  };

  const getPatientAge = () => {
    if (!currentPatient?.date_of_birth) return '';
    const today = new Date();
    const birthDate = new Date(currentPatient.date_of_birth);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return `${age} years old`;
  };

  const getPatientGender = () => {
    if (!currentPatient?.gender) return '';
    return currentPatient.gender;
  };

  const getPatientAddress = () => {
    if (!currentPatient?.address) return '';
    return currentPatient.address;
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
          {/* Modern Header Section with Gradient */}
          <View style={styles.headerSection}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <Sparkles size={20} {...({ color: appointmentTheme.colors.primary, strokeWidth: 2.5 } as any)} />
              <Text style={styles.headerTitle}>Confirm Appointment</Text>
            </View>
            <Text style={styles.headerSubtitle}>Review your booking details before confirming</Text>
          </View>

          {/* Error Display - Removed inline error card, now uses Toast system */}

          {/* Doctor Information Card */}
          <View style={styles.doctorCard}>
            <View
              style={[styles.cardGradient, { backgroundColor: 'rgba(59, 130, 246, 0.02)' }]}
            />
            <View style={styles.doctorHeader}>
              <Text style={styles.cardTitle}>Doctor Information</Text>
            </View>
            
            <View style={styles.doctorInfo}>
              <ProfileImage 
                user={doctor} 
                size={48} 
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

          {/* Patient Information Card */}
          <View style={styles.detailsCard}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: appointmentTheme.spacing.sm }}>
            <Text style={styles.cardTitle}>Patient Details</Text>
              {!!currentPatient && (
                <View style={styles.primaryPatientBadge}>
                  <Text style={styles.primaryPatientText}>Primary Patient</Text>
                </View>
              )}
            </View>
            {/* Full Name */}
            <View style={styles.detailRow}>
              <View style={[styles.detailIcon, { backgroundColor: '#F3E8FF' }]}>
                <User size={16} {...({ color: '#9333EA', strokeWidth: 2.5 } as any)} />
              </View>
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Full Name</Text>
                  <Text style={styles.detailValue}>{getPatientDisplayName()}</Text>
              </View>
            </View>
            {/* Age/Gender */}
            {(getPatientAge() || getPatientGender()) && (
              <View style={styles.detailRow}>
                <View style={[styles.detailIcon, { backgroundColor: '#FCE7F3' }]}>
                  <User size={16} {...({ color: '#DB2777', strokeWidth: 2.5 } as any)} />
                </View>
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Age & Gender</Text>
                  <Text style={styles.detailValue}>{[getPatientAge(), getPatientGender()].filter(Boolean).join(' • ')}</Text>
                </View>
              </View>
            )}
            {/* Address */}
            {getPatientAddress() && (
              <View style={styles.detailRow}>
                <View style={[styles.detailIcon, { backgroundColor: '#CCFBF1' }]}>
                  <MapPin size={16} {...({ color: '#0D9488', strokeWidth: 2.5 } as any)} />
                </View>
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Address</Text>
                  <Text style={styles.detailValue}>{getPatientAddress()}</Text>
                </View>
              </View>
            )}
          </View>

          {/* Appointment Details Card */}
          <View style={styles.detailsCard}>
            <Text style={styles.cardTitle}>Appointment Details</Text>
            
            <View style={styles.detailRow}>
              <View style={[styles.detailIcon, { backgroundColor: '#E0E7FF' }]}>
                <Calendar size={16} {...({ color: '#4F46E5', strokeWidth: 2.5 } as any)} />
              </View>
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Date</Text>
                <Text style={styles.detailValue}>{formatDate(date)}</Text>
              </View>
            </View>

            {selectedDateSchedule && (
              <View style={styles.detailRow}>
                <View style={[styles.detailIcon, { backgroundColor: '#FEF3C7' }]}>
                  <Clock size={16} {...({ color: '#D97706', strokeWidth: 2.5 } as any)} />
                </View>
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Available Time</Text>
                  <Text style={styles.detailValue}>
                    {selectedDateSchedule.dayLabel}: {selectedDateSchedule.startTime} – {selectedDateSchedule.endTime}
                  </Text>
                </View>
              </View>
            )}
          </View>

          {/* Reason for Visit Card */}
          <Animated.View style={[styles.reasonCard, { transform: [{ translateY }] }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <View style={{ backgroundColor: '#D1FAE5', padding: 6, borderRadius: 8 }}>
                <FileText size={18} {...({ color: '#059669', strokeWidth: 2.5 } as any)} />
              </View>
              <Text style={styles.cardTitle}>Reason for Visit</Text>
            </View>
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
          </Animated.View>

          {/* Action Buttons */}
          <View style={{ flexDirection: 'row', justifyContent: onBack && isWeb ? 'space-between' : 'center', alignItems: 'center', width: '100%' }}>
            {onBack && isWeb && (
              <TouchableOpacity
                onPress={() => {
                  onBack();
                }}
                style={[
                  styles.backButton,
                  {
                    minWidth: 110,
                    maxWidth: 160,
                    paddingHorizontal: 22,
                    borderRadius: 12,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }
                ]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <ArrowLeft size={16} {...({ color: appointmentTheme.colors.text.primary } as any)} />
                  <Text style={styles.backButtonText}>Back</Text>
                </View>
              </TouchableOpacity>
            )}
            
            <View style={{ flex: onBack && isWeb ? 1 : 0 }} />
            
            <TouchableOpacity
              onPress={onConfirm}
              disabled={loading}
              activeOpacity={0.8}
              style={[
                styles.confirmButton,
                { 
                  backgroundColor: loading 
                    ? '#94A3B8' // Medium gray that contrasts well with white
                    : appointmentTheme.colors.success,
                  opacity: loading ? 0.9 : 1, // Keep it solid enough to see the text
                  minWidth: isWeb ? 110 : 110,
                  maxWidth: isWeb ? 160 : 160,
                  paddingHorizontal: isWeb ? 12 : 22,
                }
              ]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                {loading ? (
                  <ActivityIndicator size="small" color={appointmentTheme.colors.white} />
                ) : (
                  <CheckCircle2 size={16} {...({ color: appointmentTheme.colors.white } as any)} />
                )}
                <Text style={styles.confirmButtonText} numberOfLines={1}>
                  {loading ? 'Booking...' : 'Confirm Booking'}
                </Text>
              </View>
            </TouchableOpacity>
          </View>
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
    padding: appointmentTheme.spacing.md,
    paddingBottom: appointmentTheme.spacing.md,
  },
  confirmationContainer: {
    backgroundColor: appointmentTheme.colors.white,
    borderRadius: 16,
    marginTop: -10,
    marginBottom: -15,
    padding: appointmentTheme.spacing.md,
    paddingHorizontal: isWeb ? appointmentTheme.spacing.lg : appointmentTheme.spacing.lg,
    maxWidth: isWeb ? 1500 : '100%',
    width: '100%',
    alignSelf: 'center',
    ...appointmentTheme.shadows.lg,
    borderWidth: 1,
    borderColor: appointmentTheme.colors.border,
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: appointmentTheme.spacing.lg,
    paddingBottom: appointmentTheme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: appointmentTheme.colors.border,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: appointmentTheme.colors.text.primary,
    marginBottom: 2,
  },
  headerSubtitle: {
    fontSize: 12,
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
    marginBottom: appointmentTheme.spacing.md,
    padding: appointmentTheme.spacing.md,
    backgroundColor: appointmentTheme.colors.background.primary,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: appointmentTheme.colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  doctorHeader: {
    marginBottom: appointmentTheme.spacing.sm,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: appointmentTheme.colors.text.primary,
  },
  doctorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  doctorDetails: {
    flex: 1,
    marginLeft: appointmentTheme.spacing.sm,
  },
  doctorName: {
    fontSize: 16,
    fontWeight: '600',
    color: appointmentTheme.colors.text.primary,
    marginBottom: 2,
  },
  doctorSpecialization: {
    fontSize: 12,
    fontWeight: '500',
    color: appointmentTheme.colors.primary,
    fontStyle: 'italic',
    marginBottom: 1,
  },
  doctorExperience: {
    fontSize: 10,
    color: appointmentTheme.colors.text.secondary,
  },
  detailsCard: {
    marginBottom: appointmentTheme.spacing.md,
    padding: appointmentTheme.spacing.md,
    backgroundColor: appointmentTheme.colors.background.primary,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: appointmentTheme.colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: appointmentTheme.spacing.sm,
  },
  detailIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: appointmentTheme.colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: appointmentTheme.spacing.sm,
  },
  detailContent: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: appointmentTheme.colors.text.secondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 1,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: appointmentTheme.colors.text.primary,
  },
  primaryPatientBadge: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    flexShrink: 0,
  },
  primaryPatientText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1E40AF',
    letterSpacing: 0.3,
  },
  reasonCard: {
    marginBottom: appointmentTheme.spacing.lg,
    padding: appointmentTheme.spacing.md,
    backgroundColor: appointmentTheme.colors.background.primary,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: appointmentTheme.colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 6,
  },
  reasonSubtitle: {
    fontSize: 12,
    color: appointmentTheme.colors.text.secondary,
    marginBottom: appointmentTheme.spacing.sm,
    lineHeight: 16,
  },
  reasonInput: {
    backgroundColor: appointmentTheme.colors.white,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: appointmentTheme.colors.border,
    padding: appointmentTheme.spacing.md,
    fontSize: 14,
    color: appointmentTheme.colors.text.primary,
    textAlignVertical: 'top',
    minHeight: 90,
    ...appointmentTheme.shadows.sm,
  },
  actionButtonsContainer: {
    flexDirection: 'row',
    gap: appointmentTheme.spacing.md,
  },
  backButton: {
    backgroundColor: appointmentTheme.colors.background.secondary,
    paddingVertical: appointmentTheme.spacing.md,
    paddingHorizontal: appointmentTheme.spacing.lg,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: appointmentTheme.colors.border,
    minWidth: 100,
  },
  backButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: appointmentTheme.colors.text.primary,
  },
  confirmButton: {
    backgroundColor: appointmentTheme.colors.success,
    paddingVertical: appointmentTheme.spacing.md + 2,
    paddingHorizontal: appointmentTheme.spacing.lg,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    ...appointmentTheme.shadows.lg,
    flex: 1,
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
  cardGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 16,
  },
  confirmButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: appointmentTheme.colors.white,
    textAlign: 'center',
  },
});

export default ConfirmBooking;