import React from 'react';
import { View, Text, StyleSheet, Platform, useWindowDimensions, TouchableOpacity, Modal } from 'react-native';
import { AppointmentStats as AppointmentStatsType, UserRole } from '../../types/appointment.types';
import { appointmentTheme, getRoleTheme } from '../../theme';
import {
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  FileText,
  Users,
  TrendingUp,
  Activity
} from 'lucide-react-native';

// Safe gradient wrapper
let LinearGradientComponent: React.ComponentType<any> | null = null;
try {
  LinearGradientComponent = require('expo-linear-gradient').LinearGradient;
} catch (e) {
  LinearGradientComponent = null;
}

const SafeGradient = ({ colors, style, children, start, end, ...props }: any) => {
  if (Platform.OS === 'web' && LinearGradientComponent) {
    return (
      <LinearGradientComponent colors={colors} start={start} end={end} style={style} {...props}>
        {children}
      </LinearGradientComponent>
    );
  }
  // Fallback to solid color on native if gradient fails
  return (
    <View style={[style, { backgroundColor: colors[0] || '#1e40af' }]}>
      {children}
    </View>
  );
};

interface AppointmentStatsProps {
  stats: AppointmentStatsType;
  loading?: boolean;
  variant?: 'default' | 'compact' | 'detailed';
  userRole?: UserRole;
  doctorName?: string;
  onStatPress?: (key: 'total' | 'today' | 'upcoming' | 'completed' | 'cancelled' | 'pending' | 'approved' | 'rejected' | 'noshow' | 'expired' | 'rejected,cancelled') => void;
  month?: number;
  year?: number;
  onMonthYearChange?: (month: number, year: number) => void;
  activeTab?: string;
}

const AppointmentStats: React.FC<AppointmentStatsProps> = ({
  stats,
  loading = false,
  variant = 'default',
  userRole = UserRole.PATIENT,
  doctorName = 'Dr. Smith',
  onStatPress,
  month = new Date().getMonth(),
  year = new Date().getFullYear(),
  onMonthYearChange,
  activeTab = 'pending',
}) => {
  const [showMonthPicker, setShowMonthPicker] = React.useState(false);
  const [showYearPicker, setShowYearPicker] = React.useState(false);
  const { width: screenWidth } = useWindowDimensions();
  const isLargeScreen = screenWidth >= 1024;
  const isWeb = Platform.OS === 'web';

  // Safe number accessor and derived counts
  const num = (v: any) => (typeof v === 'number' && isFinite(v) ? v : 0);
  const total = num(stats.total);
  const today = num(stats.todayCount);
  const scheduled = num(stats.scheduled);
  const approved = num(stats.approved);
  const completed = num(stats.completed);
  const cancelled = num(stats.cancelled);
  const rejected = num(stats.rejected);
  const pending = num(stats.pending);
  const noShow = num(stats.noShow);
  // Upcoming should include approved ones as they are future/ready
  const upcoming = scheduled + approved;

  // Get motivational greeting based on time and appointments
  const getMotivationalGreeting = () => {
    const now = new Date();
    const hour = now.getHours();

    // Determine time of day
    let timeGreeting = '';
    if (hour < 12) {
      timeGreeting = 'Good morning';
    } else if (hour < 17) {
      timeGreeting = 'Good afternoon';
    } else {
      timeGreeting = 'Good evening';
    }

    // Determine appointment message
    let appointmentMessage = '';
    if (today > 0) {
      appointmentMessage = `Ready for today's appointments?`;
    } else {
      appointmentMessage = 'You have no appointments today.';
    }

    return {
      greeting: `${timeGreeting}, ${doctorName}`,
      message: appointmentMessage
    };
  };

  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
  ];

  const [currentYear] = React.useState(new Date().getFullYear());
  const years = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i);

  // Get current date and time for display
  const getCurrentDateTime = () => {
    const now = new Date();
    const dateStr = now.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });
    const timeStr = now.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
    return { date: dateStr, time: timeStr };
  };

  // Helper to render individual stat card
  const renderStatCard = (item: any, isTall: boolean = false) => {
    const IconComponent = (item as any).icon || Activity;
    const isActive = (activeTab?.toLowerCase() === item.key.toLowerCase()) || 
                     (item.key === 'total' && (!activeTab || activeTab === '' || activeTab.toLowerCase() === 'all'));

    return (
      <View style={[
        styles.statCard,
        styles.staffStatCardCompact,
        {
          backgroundColor: (isActive && !!onStatPress) ? item.bgColor : '#F3F4F6', // Dynamic if clickable, else unified
          borderRadius: 12,
          paddingVertical: isTall ? 12 : 5,
          paddingHorizontal: 6,
          alignItems: 'center',
          justifyContent: 'center',
          gap: isTall ? 4 : 0,
          borderWidth: !!onStatPress && isActive ? 1.5 : 0,
          borderColor: !!onStatPress && isActive ? item.color : 'transparent',
          minHeight: isTall ? (62 * 2 + 6) : 62, // Double height + gap
          flex: 1,
          width: '100%',
          // Subtle glow for active item
          shadowColor: !!onStatPress && isActive ? item.color : 'transparent',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: !!onStatPress && isActive ? 0.2 : 0,
          shadowRadius: 4,
          elevation: !!onStatPress && isActive ? 3 : 0,
        }
      ]}>
        <View style={{
          width: isTall ? 32 : 22,
          height: isTall ? 32 : 22,
          borderRadius: isTall ? 10 : 6,
          backgroundColor: (isActive && !!onStatPress) ? '#FFFFFF' : item.bgColor,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: isTall ? 8 : 2,
        }}>
          <IconComponent size={isTall ? 18 : 12} color={item.color} strokeWidth={(isActive && !!onStatPress) ? 3 : 2.5} />
        </View>
        <Text style={{
          color: (isActive && !!onStatPress) ? item.color : '#000000',
          fontSize: isTall ? 24 : 14,
          fontWeight: '900',
          letterSpacing: -0.2,
          lineHeight: isTall ? 28 : 16,
          marginBottom: isTall ? 4 : 1,
        }}>
          {item.value || '0'}
        </Text>
        <Text style={{
          fontSize: isTall ? 9 : 7.2,
          fontWeight: '900',
          color: isActive ? item.color : '#000000',
          textTransform: 'uppercase',
          letterSpacing: 0.2,
          textAlign: 'center',
          lineHeight: isTall ? 11 : 8.5,
        }}>
          {item.label}
        </Text>
      </View>
    );
  };

  // Show different stats based on user role
  const getStatItems = () => {
    if (userRole === UserRole.PATIENT) {
      return [
        { key: 'pending' as const, label: 'Pending', value: pending, color: '#F59E0B', bgColor: '#FFFBEB', icon: Clock },
        { key: 'approved' as const, label: 'Approved', value: scheduled + approved, color: '#3B82F6', bgColor: '#EFF6FF', icon: Calendar },
        { key: 'completed' as const, label: 'Completed', value: completed, color: '#10B981', bgColor: '#ECFDF5', icon: CheckCircle2 },
        { key: 'cancelled' as const, label: 'Cancelled', value: cancelled + rejected + noShow, color: '#EF4444', bgColor: '#FEF2F2', icon: XCircle },
      ];
    } else if (userRole === UserRole.STAFF) {
      return [
        { key: 'total' as const, label: 'Total', value: total, color: '#6B7280', bgColor: '#F3F4F6', icon: Activity },
        { key: 'pending' as const, label: 'Pending', value: pending, color: '#F59E0B', bgColor: '#FFFBEB', icon: Clock },
        { key: 'approved' as const, label: 'Approved', value: approved, color: '#10B981', bgColor: '#ECFDF5', icon: CheckCircle2 },
        { key: 'completed' as const, label: 'Completed', value: completed, color: '#3B82F6', bgColor: '#EFF6FF', icon: FileText },
        { key: 'noshow' as const, label: 'No Show', value: noShow, color: '#DC2626', bgColor: '#FEF2F2', icon: AlertCircle },
        { key: 'rejected,cancelled' as const, label: 'Rejected/Cancelled', value: rejected + cancelled, color: '#EF4444', bgColor: '#FEF2F2', icon: XCircle },
      ];
    } else {
      // Doctor stats - 6 stats in 2 rows (3 per row)
      return [
        { key: 'total' as const, label: 'Total', value: total, color: '#6B7280', bgColor: '#F3F4F6', icon: Activity },
        { key: 'upcoming' as const, label: 'Upcoming', value: upcoming, color: '#F59E0B', bgColor: '#FFFBEB', icon: TrendingUp },
        { key: 'completed' as const, label: 'Completed', value: completed, color: '#10B981', bgColor: '#ECFDF5', icon: CheckCircle2 },
        { key: 'noshow' as const, label: 'No Show', value: noShow, color: '#F97316', bgColor: '#FFF7ED', icon: AlertCircle },
        { key: 'cancelled' as const, label: 'Cancelled', value: cancelled, color: '#EF4444', bgColor: '#FEF2F2', icon: XCircle },
      ];
    }
  };

  const statItems = getStatItems();
  const greeting = getMotivationalGreeting();
  const currentDateTime = getCurrentDateTime();

  // Always render the UI, but show loading indicator when refreshing
  const containerStyle = variant === 'compact' ? styles.compactContainer :
    variant === 'detailed' ? styles.detailedContainer :
      styles.defaultContainer;

  // Enhanced platform-specific styles for patient stats
  const getPlatformStyles = () => {
    const baseStyles = {
      container: {
        backgroundColor: '#FAFBFC',
        borderRadius: 12,
        padding: isWeb ? 12 : 10,
        marginHorizontal: isLargeScreen ? 0 : 2,
        marginVertical: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 4,
        elevation: 2,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        width: '100%',
      },
      compactContainer: {
        backgroundColor: 'transparent',
        borderRadius: 0,
        padding: isWeb ? 8 : 6,
        marginHorizontal: isLargeScreen ? 0 : 0,
        marginVertical: 0,
        shadowColor: 'transparent',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0,
        shadowRadius: 0,
        elevation: 0,
        borderWidth: 0,
        borderColor: 'transparent',
      },
      detailedContainer: {
        backgroundColor: '#FAFBFC',
        borderRadius: 16,
        padding: isWeb ? 20 : 16,
        marginHorizontal: isLargeScreen ? 0 : 2,
        marginVertical: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.12,
        shadowRadius: 8,
        elevation: 4,
        borderWidth: 1,
        borderColor: '#E5E7EB',
      }
    };

    return baseStyles;
  };

  const platformStyles = getPlatformStyles();

  // For patient role, keep the main container even with compact variant
  // For staff compact, use transparent container
  // For doctor compact, use transparent container like staff
  const isStaffCompact = variant === 'compact' && userRole === UserRole.STAFF;
  const isDoctorCompact = variant === 'compact' && userRole === UserRole.DOCTOR;
  const isPatientCompact = variant === 'compact' && userRole === UserRole.PATIENT;

  // Subtly dim stats on loading to indicate that numbers are being updated
  // especially when switching between different months or years.
  const shouldDimOnLoading = loading;

  const finalContainerStyle = isStaffCompact || isDoctorCompact ? platformStyles.compactContainer :
    isPatientCompact ? platformStyles.container : // Patient keeps container
      variant === 'compact' ? platformStyles.compactContainer :
        variant === 'detailed' ? platformStyles.detailedContainer :
          platformStyles.container;

  return (
    <View style={[
      !isStaffCompact && !isDoctorCompact && styles.container,
      finalContainerStyle,
      (isStaffCompact || isDoctorCompact) && styles.staffContainerCompact
    ]}>
      {/* Regular Greeting for Doctors (non-compact) */}
      {userRole === UserRole.DOCTOR && !isDoctorCompact && (
        <View style={styles.greetingSection}>
          <View style={[styles.greetingRow, variant === 'compact' && { marginBottom: 2 }]}>
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text style={[styles.greetingText, variant === 'compact' && { fontSize: 14 }]}>
                {greeting.greeting}
                <Text style={{ color: '#64748B', fontWeight: '500' }}> — {greeting.message}</Text>
              </Text>
            </View>
            <View style={styles.greetingRight}>
              <Text style={[styles.dateText, variant === 'compact' && { fontSize: 11 }]}>{currentDateTime.date}</Text>
              <Text style={[styles.timeText, variant === 'compact' && { fontSize: 12 }]}>{currentDateTime.time}</Text>
            </View>
          </View>
        </View>
      )}

      {/* Entire Premium Redesign for Patient */}
      {userRole === UserRole.PATIENT && (
        <View style={styles.patientPremiumWrapper}>
          <View style={styles.patientPremiumHeader}>
            <Text style={styles.patientPremiumTitle}>Appointment Overview</Text>
            
            <TouchableOpacity 
              style={styles.filterPillCombined} 
              onPress={() => setShowMonthPicker(true)}
              activeOpacity={0.7}
            >
              <Calendar size={12} {...({ color: "#3b82f6" } as any)} style={{ marginRight: 6 }} />
              <Text style={styles.filterPillCombinedText}>{months[month]} {year}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.patientPremiumGrid}>
            {statItems.map((item, index) => {
              const IconComponent = (item as any).icon || Activity;
              const isActive = activeTab === item.key;
              return (
                <TouchableOpacity
                  key={index}
                  activeOpacity={0.85}
                  onPress={() => onStatPress && onStatPress(item.key)}
                  style={[{ width: '23.5%' }]}
                >
                  <SafeGradient
                    colors={isActive ? [item.color, item.color + 'E6'] : ['#ffffff', '#f8fafc']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={[
                      styles.patientModernCard,
                      {
                        borderColor: isActive ? 'transparent' : '#f1f5f9',
                        borderWidth: isActive ? 0 : 1.5,
                        shadowColor: isActive ? item.color : '#94a3b8',
                        shadowOpacity: isActive ? 0.35 : 0.08,
                        elevation: isActive ? 8 : 2,
                      }
                    ]}
                  >
                    <View style={[
                      styles.patientModernIconWrap,
                      { backgroundColor: isActive ? 'rgba(255,255,255,0.25)' : item.bgColor }
                    ]}>
                      <IconComponent size={16} color={isActive ? '#ffffff' : item.color} strokeWidth={isActive ? 2.5 : 2} />
                    </View>
                    <Text style={[
                      styles.patientModernValue,
                      { color: isActive ? '#ffffff' : '#000000' }
                    ]}>
                      {item.value}
                    </Text>
                    <Text 
                      style={[
                        styles.patientModernLabel,
                        { color: isActive ? 'rgba(255,255,255,0.9)' : '#000000' }
                      ]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                    >
                      {item.label}
                    </Text>
                  </SafeGradient>
                </TouchableOpacity>
              )
            })}
          </View>

          {/* Combined Picker Modal for a more premium experience */}
          <Modal visible={showMonthPicker || showYearPicker} transparent animationType="slide">
            <TouchableOpacity 
              style={styles.modalOverlay} 
              activeOpacity={1} 
              onPress={() => { setShowMonthPicker(false); setShowYearPicker(false); }}
            >
              <View style={styles.modalContent}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Select Month & Year</Text>
                  <TouchableOpacity onPress={() => { setShowMonthPicker(false); setShowYearPicker(false); }}>
                    <Text style={{ color: '#3b82f6', fontWeight: '700' }}>Done</Text>
                  </TouchableOpacity>
                </View>

                {/* Years Row */}
                <View style={[styles.pickerGrid, { marginBottom: 16, borderBottomWidth: 1, borderBottomColor: '#f1f5f9', paddingBottom: 16 }]}>
                  {years.map((y) => (
                    <TouchableOpacity 
                      key={y} 
                      style={[styles.yearPill, year === y && styles.yearPillActive]}
                      onPress={() => onMonthYearChange?.(month, y)}
                    >
                      <Text style={[styles.yearPillText, year === y && styles.yearPillTextActive]}>{y}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Months Grid */}
                <View style={styles.pickerGrid}>
                  {months.map((m, i) => (
                    <TouchableOpacity 
                      key={m} 
                      style={[styles.monthItem, month === i && styles.monthItemActive]}
                      onPress={() => onMonthYearChange?.(i, year)}
                    >
                      <Text style={[styles.monthItemText, month === i && styles.monthItemTextActive]}>{m}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </TouchableOpacity>
          </Modal>
        </View>
      )}

      {/* Modern Stats Grid for Staff/Doctor */}
      {(userRole !== UserRole.PATIENT) && ((isStaffCompact || isDoctorCompact) ? (
        <View style={[
          styles.staffStatsMainContainer,
          isDoctorCompact && styles.doctorStatsMainContainer
        ]}>
          {/* Compact Greeting for Doctors - inside container */}
          {isDoctorCompact && (
            <View style={styles.doctorGreetingCompact}>
              <View style={{ flex: 1 }}>
                <Text style={styles.doctorGreetingTextCompact}>
                  {greeting.greeting}
                  <Text style={{ color: '#64748B', fontWeight: '500', fontSize: 12 }}> • {greeting.message}</Text>
                </Text>
              </View>
              <View style={styles.doctorDateTimeCompact}>
                <Text style={styles.doctorDateCompact}>{currentDateTime.date}</Text>
                <Text style={styles.doctorTimeCompact}>{currentDateTime.time}</Text>
              </View>
            </View>
          )}

          <View style={[
            styles.statsGrid,
            shouldDimOnLoading && styles.loadingStats,
            styles.staffStatsGridCompact,
            isDoctorCompact && styles.doctorStatsGridCompact
          ]}>
            {isDoctorCompact ? (
              <View style={{ flexDirection: 'row', width: '100%', gap: 6 }}>
                {/* Column 1: Left */}
                <View style={{ flex: 1, gap: 6 }}>
                  {[statItems[0], statItems[2]].map((item) => (
                    <TouchableOpacity
                      key={item.key}
                      activeOpacity={onStatPress ? 0.7 : 1}
                      onPress={() => onStatPress && onStatPress(item.key as any)}
                      style={{ width: '100%' }}
                    >
                      {renderStatCard(item, false)}
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Column 2: Featured (Upcoming) */}
                <View style={{ flex: 1.2 }}>
                  <TouchableOpacity
                    key={statItems[1].key}
                    activeOpacity={onStatPress ? 0.7 : 1}
                    onPress={() => onStatPress && onStatPress(statItems[1].key as any)}
                    style={{ width: '100%', height: '100%' }}
                  >
                    {renderStatCard(statItems[1], true)}
                  </TouchableOpacity>
                </View>

                {/* Column 3: Right */}
                <View style={{ flex: 1, gap: 6 }}>
                  {[statItems[3], statItems[4]].map((item) => (
                    <TouchableOpacity
                      key={item.key}
                      activeOpacity={onStatPress ? 0.7 : 1}
                      onPress={() => onStatPress && onStatPress(item.key as any)}
                      style={{ width: '100%' }}
                    >
                      {renderStatCard(item, false)}
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ) : (
              statItems.map((item, index) => {
                // Unified mini vertical style for both Staff and Doctor
                const IconComponent = (item as any).icon || Activity;
                const isActive = (activeTab?.toLowerCase() === item.key.toLowerCase()) || 
                                 (item.key === 'total' && (!activeTab || activeTab === '' || activeTab.toLowerCase() === 'all'));

                return (
                  <TouchableOpacity
                    key={index}
                    activeOpacity={onStatPress ? 0.7 : 1}
                    onPress={() => onStatPress && onStatPress(item.key as any)}
                      style={[
                        styles.statItem,
                        styles.staffStatItemCompact,
                        {
                          width: '32.3%',
                          marginBottom: 6,
                        }
                      ]}
                  >
                    <View style={[
                      styles.statCard,
                      styles.staffStatCardCompact,
                      {
                        backgroundColor: (isActive && !!onStatPress) ? item.bgColor : '#F3F4F6', // Dynamic if clickable, else unified
                        borderRadius: 10,
                        paddingVertical: 5,
                        paddingHorizontal: 2,
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 0,
                        borderWidth: (isActive && !!onStatPress) ? 1.5 : 0,
                        borderColor: (isActive && !!onStatPress) ? item.color : 'transparent',
                        minHeight: 62,
                        // Subtle glow for active item
                        shadowColor: (isActive && !!onStatPress) ? item.color : 'transparent',
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: (isActive && !!onStatPress) ? 0.2 : 0,
                        shadowRadius: 4,
                        elevation: (isActive && !!onStatPress) ? 3 : 0,
                      }
                    ]}>
                      <View style={{
                        width: 22,
                        height: 22,
                        borderRadius: 6,
                        backgroundColor: (isActive && !!onStatPress) ? '#FFFFFF' : item.bgColor,
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: 2,
                      }}>
                        <IconComponent size={12} color={item.color} strokeWidth={(isActive && !!onStatPress) ? 3 : 2.5} />
                      </View>
                      <Text style={{
                        color: (isActive && !!onStatPress) ? item.color : '#000000',
                        fontSize: 14,
                        fontWeight: '900',
                        letterSpacing: -0.2,
                        lineHeight: 16,
                        marginBottom: 1,
                      }}>
                        {item.value || '0'}
                      </Text>
                      <Text style={{
                        fontSize: 7.2,
                        fontWeight: '900',
                        color: isActive ? item.color : '#000000',
                        textTransform: 'uppercase',
                        letterSpacing: 0,
                        textAlign: 'center',
                        lineHeight: 8.5,
                      }}>
                        {item.label}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        </View>
      ) : (
        <>
          {/* Header with loading indicator - only for non-doctors */}
          {userRole !== UserRole.DOCTOR && (
            <View style={styles.header}>
              <Text style={styles.subtitle}>
                Today's appointment statistics
              </Text>
            </View>
          )}
          <View style={[
            styles.statsGrid,
            shouldDimOnLoading && styles.loadingStats,
            variant === 'compact' && { marginTop: 2 }
          ]}>
            {statItems.map((item, index) => (
              <View
                key={index}
                style={[
                  styles.statItem,
                  {
                    shadowColor: item.color,
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.16,
                    shadowRadius: 14,
                    elevation: 8,
                    borderRadius: 18,
                    backgroundColor: 'rgba(255,255,255,0.60)',
                    overflow: 'hidden',
                    marginBottom: 18,
                  },
                  {
                    width: userRole === UserRole.DOCTOR
                      ? '32%'
                      : (variant === 'compact' ? (statItems.length === 3 ? '31%' : '31%') : (statItems.length === 3 ? '32%' : '48%')),
                    marginBottom: variant === 'compact' ? 2 : 18
                  }
                ]}
              >
                <TouchableOpacity
                  activeOpacity={onStatPress ? 0.7 : 1}
                  onPress={() => onStatPress && onStatPress(item.key)}
                  style={[
                    styles.statCard,
                    { backgroundColor: 'rgba(255,255,255,0.80)', borderRadius: 18, padding: 18, borderWidth: 1.5, borderColor: item.color },
                    variant === 'compact' && { padding: 12, minHeight: 24, borderRadius: 10 },
                    { borderBottomWidth: 3, borderBottomColor: `${item.color}80` }
                  ]}
                >
                    <Text style={[
                      styles.statValue,
                      {
                        color: '#000000',
                        fontSize: variant === 'compact' ? 28 : variant === 'detailed' ? 56 : 48,
                        lineHeight: variant === 'compact' ? 32 : 56,
                        letterSpacing: -1,
                        marginBottom: 2,
                        fontWeight: '900',
                        textShadowColor: `${item.color}99`,
                        textShadowOffset: { width: 0, height: 2 },
                        textShadowRadius: 6
                      }
                    ]}>
                      {item.value}
                    </Text>
                    <Text style={[
                      styles.statLabel,
                      {
                        color: '#000000',
                        fontSize: variant === 'compact' ? 12 : 16,
                        textAlign: 'center',
                        textTransform: 'uppercase',
                        fontWeight: '900',
                        marginTop: 2
                      }
                    ]}>
                      {item.label}
                    </Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        </>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  staffStatsMainContainer: {
    backgroundColor: 'transparent',
    borderRadius: 0,
    padding: 0,
    marginHorizontal: 0,
    marginVertical: 0,
    width: '100%',
    alignSelf: 'center',
    borderWidth: 0,
    borderColor: 'transparent',
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  staffStatsGridCompact: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
  },
  doctorStatsGridCompact: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 0,
    justifyContent: 'space-between',
  },
  staffStatItemCompact: {
    marginBottom: 0,
  },
  staffStatCardCompact: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
    paddingVertical: 6,
    paddingHorizontal: 2,
    borderRadius: 10,
    minHeight: 0,
  },
  staffStatValueCompact: {
    textAlign: 'center',
  },
  staffStatLabelCompact: {
    textAlign: 'center',
    letterSpacing: 0.2,
  },
  staffContainerCompact: {
    backgroundColor: 'transparent',
    borderRadius: 0,
    padding: 0,
    marginVertical: 0,
    marginHorizontal: 0,
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
    borderWidth: 0,
    borderColor: 'transparent',
  },
  defaultContainer: {
    padding: 12,
  },
  compactContainer: {
    padding: 8,
    borderRadius: 10,
  },
  detailedContainer: {
    padding: 20,
    borderRadius: 16,
  },
  loadingContainer: {
    padding: 20,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
  },
  greetingSection: {
    marginBottom: 8,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  greetingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  greetingRight: {
    alignItems: 'flex-end',
  },
  greetingText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  // Compact Doctor Greeting Styles
  doctorGreetingCompact: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  doctorGreetingTextCompact: {
    fontSize: 12,
    fontWeight: '600',
    color: '#111827',
    lineHeight: 16,
  },
  doctorDateTimeCompact: {
    alignItems: 'flex-end',
    marginLeft: 12,
  },
  doctorDateCompact: {
    fontSize: 10,
    fontWeight: '500',
    color: '#6B7280',
    marginBottom: 2,
  },
  doctorTimeCompact: {
    fontSize: 11,
    fontWeight: '600',
    color: '#3B82F6',
  },
  doctorStatCardCompact: {
    padding: 6,
    minHeight: 50,
  },
  doctorStatsMainContainer: {
    marginHorizontal: 8,
    padding: 10,
  },
  motivationalText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
    lineHeight: 18,
  },
  dateText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 1,
  },
  timeText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#3B82F6',
  },
  header: {
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
  },
  loadingStats: {
    opacity: 0.7,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 0,
  },
  statItem: {
    paddingHorizontal: 0,
  },
  statCard: {
    padding: 8,
    borderRadius: 10,
    alignItems: 'center',
    minHeight: 20,
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
  },
  statValue: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 3,
    letterSpacing: -0.5,
  },
  statLabel: {
    fontSize: 9,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  // Premium Dashboard-like patient styles
  patientPremiumWrapper: {
    marginVertical: 4,
  },
  patientPremiumHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    paddingHorizontal: 0,
  },
  patientPremiumTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#0f172a',
    letterSpacing: -0.5,
  },
  filterPillCombined: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  filterPillCombinedText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0f172a',
  },
  patientPremiumGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 0,
  },
  patientModernCard: {
    paddingVertical: 12,
    paddingHorizontal: 6,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
    minHeight: 88,
  },
  patientModernIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  patientModernValue: {
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: -0.5,
    marginBottom: 2,
  },
  patientModernLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.1,
    textAlign: 'center',
  },
  // Unified Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.4)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    padding: 24,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
  },
  pickerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'flex-start',
  },
  yearPill: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
  },
  yearPillActive: {
    backgroundColor: '#3b82f6',
  },
  yearPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748b',
  },
  yearPillTextActive: {
    color: '#ffffff',
  },
  monthItem: {
    width: '23%',
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 12,
    backgroundColor: '#f8fafc',
  },
  monthItemActive: {
    backgroundColor: '#3b82f6',
  },
  monthItemText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748b',
  },
  monthItemTextActive: {
    color: '#ffffff',
  },
});

export default AppointmentStats;
