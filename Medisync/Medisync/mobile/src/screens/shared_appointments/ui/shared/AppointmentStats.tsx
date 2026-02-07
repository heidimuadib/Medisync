import React from 'react';
import { View, Text, StyleSheet, Platform, useWindowDimensions, TouchableOpacity } from 'react-native';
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

interface AppointmentStatsProps {
  stats: AppointmentStatsType;
  loading?: boolean;
  variant?: 'default' | 'compact' | 'detailed';
  userRole?: UserRole;
  doctorName?: string;
  onStatPress?: (key: 'total' | 'today' | 'upcoming' | 'completed' | 'cancelled' | 'pending' | 'approved' | 'rejected') => void;
}

const AppointmentStats: React.FC<AppointmentStatsProps> = ({
  stats,
  loading = false,
  variant = 'default',
  userRole = UserRole.PATIENT,
  doctorName = 'Dr. Smith',
  onStatPress,
}) => {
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

  // Show different stats based on user role
  const getStatItems = () => {
    if (userRole === UserRole.PATIENT) {
      return [
        { key: 'upcoming' as const, label: 'Upcoming', value: upcoming, color: '#3B82F6', bgColor: '#EFF6FF', icon: Calendar },
        { key: 'today' as const, label: 'Today', value: today, color: '#1D4ED8', bgColor: '#DBEAFE', icon: Clock },
        { key: 'completed' as const, label: 'Completed', value: completed, color: '#10B981', bgColor: '#ECFDF5', icon: CheckCircle2 },
      ];
    } else if (userRole === UserRole.STAFF) {
      return [
        { key: 'total' as const, label: 'Total', value: total, color: '#6B7280', bgColor: '#F3F4F6', icon: Activity },
        { key: 'pending' as const, label: 'Pending', value: pending, color: '#F59E0B', bgColor: '#FFFBEB', icon: Clock },
        { key: 'approved' as const, label: 'Approved', value: approved, color: '#10B981', bgColor: '#ECFDF5', icon: CheckCircle2 },
        { key: 'completed' as const, label: 'Completed', value: completed, color: '#3B82F6', bgColor: '#EFF6FF', icon: FileText },
        { key: 'rejected' as const, label: 'Rejected', value: rejected, color: '#EF4444', bgColor: '#FEF2F2', icon: XCircle },
        { key: 'today' as const, label: 'Today', value: today, color: '#1D4ED8', bgColor: '#DBEAFE', icon: Calendar },
      ];
    } else {
      // Doctor stats - 6 stats in 2 rows (3 per row)
      return [
        { key: 'total' as const, label: 'Total', value: total, color: '#6B7280', bgColor: '#F3F4F6', icon: Activity },
        { key: 'today' as const, label: 'Today', value: today, color: '#3B82F6', bgColor: '#EFF6FF', icon: Calendar },
        { key: 'upcoming' as const, label: 'Upcoming', value: upcoming, color: '#F59E0B', bgColor: '#FFFBEB', icon: TrendingUp },
        { key: 'completed' as const, label: 'Completed', value: completed, color: '#10B981', bgColor: '#ECFDF5', icon: CheckCircle2 },
        { key: 'cancelled' as const, label: 'Cancelled', value: cancelled, color: '#EF4444', bgColor: '#FEF2F2', icon: XCircle },
        { key: 'pending' as const, label: 'Pending', value: pending, color: '#8B5CF6', bgColor: '#F3E8FF', icon: Clock },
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
        marginHorizontal: isLargeScreen ? 0 : 12,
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
  
  // Only dim stats on loading for staff/doctor views.
  // For patients, keep the stats visually stable (no opacity blink) while numbers update.
  const shouldDimOnLoading = loading && userRole !== UserRole.PATIENT;
  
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
          <View style={[styles.greetingRow, variant === 'compact' && { marginBottom: 2 }] }>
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

       {/* Enhanced Header Section for Patient Stats */}
       {userRole === UserRole.PATIENT && (
         <View style={styles.patientHeaderSection}>
           <View style={styles.patientHeaderContent}>
             <Text style={styles.patientHeaderTitle}>Your Appointments</Text>
             <Text style={styles.patientHeaderSubtitle}>Stay on top of your healthcare schedule</Text>
           </View>
         </View>
       )}

      {/* Modern Stats Grid */}
      {(isStaffCompact || isDoctorCompact) ? (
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
          {/* Header with loading indicator - for staff */}
          {userRole === UserRole.STAFF && (
            <View style={styles.header}>
              <Text style={styles.subtitle}>
                Today's appointment statistics
              </Text>
            </View>
          )}
          <View style={[
            styles.statsGrid,
            shouldDimOnLoading && styles.loadingStats,
            styles.staffStatsGridCompact,
            isDoctorCompact && styles.doctorStatsGridCompact
          ]}>
            {statItems.map((item, index) => {
              // For doctors: 2 rows of 3 stats each (horizontal layout)
              if (isDoctorCompact) {
                const rowIndex = Math.floor(index / 3);
                const colIndex = index % 3;
                const isLastInRow = colIndex === 2;
                const isFirstRow = rowIndex === 0;
                
                const IconComponent = (item as any).icon || Activity;

                return (
                  <View
                    key={index}
                    style={[
                      styles.statItem,
                      styles.staffStatItemCompact,
                      {
                        width: '31%',
                        marginBottom: isFirstRow ? 12 : 0,
                        marginRight: isLastInRow ? 0 : '2%',
                      }
                    ]}
                  >
                <TouchableOpacity
                  activeOpacity={onStatPress ? 0.7 : 1}
                  onPress={() => onStatPress && onStatPress(item.key)}
                  style={[
                    styles.statCard,
                    styles.staffStatCardCompact,
                    { 
                      backgroundColor: '#FFFFFF', 
                      borderRadius: 12, 
                      padding: 12, 
                      borderWidth: 1, 
                      borderColor: '#f1f5f9',
                      minHeight: 80,
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      shadowColor: '#64748b',
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: 0.05,
                      shadowRadius: 8,
                      elevation: 2,
                    }
                  ]}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', width: '100%', marginBottom: 8 }}>
                    <View style={{ 
                      backgroundColor: item.bgColor, 
                      padding: 6, 
                      borderRadius: 8 
                    }}>
                      <IconComponent size={16} color={item.color} />
                    </View>
                    <Text style={[
                      styles.statValue,
                      {
                        color: '#0f172a',
                        fontSize: 20,
                        fontWeight: '700',
                        marginBottom: 0,
                      }
                    ]}>
                      {item.value}
                    </Text>
                  </View>
                  
                  <Text style={[
                    styles.statLabel,
                    {
                      color: '#64748b',
                      fontSize: 11,
                      fontWeight: '600',
                      textTransform: 'none',
                      marginTop: 0
                    }
                  ]}>
                    {item.label}
                  </Text>
                  </TouchableOpacity>
                </View>
                );
              }
              
              // For staff compact (single row)
              const staffRowIndex = Math.floor(index / 3); // 0 or 1
              const staffColIndex = index % 3; // 0, 1, or 2
              const isStaffLastInRow = staffColIndex === 2;
              const isStaffFirstRow = staffRowIndex === 0;

              const IconComponent = (item as any).icon || Activity;

              return (
                <View
                  key={index}
                  style={[
                    styles.statItem,
                    styles.staffStatItemCompact,
                    {
                      width: '31%',
                      marginBottom: isStaffFirstRow ? 10 : 0,
                      marginRight: isStaffLastInRow ? 0 : '2%',
                    }
                  ]}
                >
                  <TouchableOpacity
                    activeOpacity={onStatPress ? 0.7 : 1}
                    onPress={() => onStatPress && onStatPress(item.key)}
                    style={[
                      styles.statCard,
                      styles.staffStatCardCompact,
                      { 
                        backgroundColor: '#ffffff', 
                        borderRadius: 14, 
                        padding: 10, 
                        borderWidth: 0, 
                        borderColor: 'transparent',
                        minHeight: 72,
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        overflow: 'hidden',
                        shadowColor: '#000',
                        shadowOffset: { width: 0, height: 4 },
                        shadowOpacity: 0.12,
                        shadowRadius: 8,
                        elevation: 3,
                      }
                    ]}
                  >
                    <View style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      width: '100%',
                      marginBottom: 8,
                    }}>
                      <View style={{ 
                        backgroundColor: item.bgColor, 
                        padding: 6, 
                        borderRadius: 8,
                        width: 28,
                        height: 28,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                        <IconComponent size={14} color={item.color} strokeWidth={2.5} />
                      </View>
                      <Text style={[
                        styles.statValue,
                        styles.staffStatValueCompact,
                        {
                          color: item.color,
                          fontSize: 24,
                          lineHeight: 28,
                          letterSpacing: -0.5,
                          marginBottom: 0,
                          fontWeight: '800',
                          textShadowColor: 'transparent',
                          textShadowOffset: {width:0, height:0},
                          textShadowRadius: 0
                        }
                      ]}>
                        {item.value}
                      </Text>
                    </View>

                    <Text style={[
                      styles.statLabel,
                      styles.staffStatLabelCompact,
                      {
                        color: item.color,
                        fontSize: 10,
                        textAlign: 'left',
                        textTransform: 'uppercase',
                        fontWeight: '700',
                        opacity: 0.8,
                        marginBottom: 0,
                        marginTop: 0
                      }
                    ]}>
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        </View>
      ) : (
        <>
          {/* Header with loading indicator - only for non-doctors */}
          {userRole !== UserRole.DOCTOR && userRole !== UserRole.PATIENT && (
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
                    ? (index < 3 ? '32%' : '48%')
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
                  userRole === UserRole.PATIENT && styles.patientStatCard,
                  // subtle glass border
                  { borderBottomWidth: 3, borderBottomColor: `${item.color}80` }
                ]}
              >
                {userRole === UserRole.PATIENT && (
                  <View style={styles.statIconContainer}>
                    {/* Optionally replace emoji with animated Lottie or SVG icon in future */}
                    <Text style={[styles.statIcon, { fontSize: 30, marginBottom: 2 }]}>
                      {item.key === 'upcoming' ? '🗓️' : 
                       item.key === 'today' ? '⏰' : 
                       item.key === 'completed' ? '✅' : '📊'}
                    </Text>
                  </View>
                )}
                <Text style={[
                  styles.statValue,
                  {
                    color: item.color,
                    fontSize: variant === 'compact' ? 28 : variant === 'detailed' ? 56 : 48,
                    lineHeight: variant === 'compact' ? 32 : 56,
                    letterSpacing: -1,
                    marginBottom: 2,
                    fontWeight: '900',
                    textShadowColor: `${item.color}99`,
                    textShadowOffset: {width:0, height:2},
                    textShadowRadius: 6
                  },
                  userRole === UserRole.PATIENT && styles.patientStatValue,
                ]}>
                  {item.value}
                </Text>
                <Text style={[
                  styles.statLabel,
                  {
                    color: item.color,
                    fontSize: variant === 'compact' ? 12 : 16,
                    textAlign: 'center',
                    textTransform: 'uppercase',
                    fontWeight: '900',
                    marginTop: 2
                  },
                  userRole === UserRole.PATIENT && styles.patientStatLabel,
                ]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
        </>
      )}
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
    padding: 4,
    marginHorizontal: 8,
    marginVertical: 6,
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
    gap: 0,
    paddingHorizontal: 0,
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
    marginHorizontal: 20,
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
  // Enhanced patient-specific styles
  patientHeaderSection: {
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  patientHeaderContent: {
    alignItems: 'center',
  },
  patientHeaderTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 2,
    textAlign: 'center',
  },
  patientHeaderSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
    fontWeight: '500',
  },
  patientStatCard: {
    borderRadius: 8,
    padding: 8,
    minHeight: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  statIconContainer: {
    alignItems: 'center',
    marginBottom: 2,
  },
  statIcon: {
    fontSize: 16,
  },
  patientStatValue: {
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 1,
  },
  patientStatLabel: {
    fontSize: 9,
    fontWeight: '600',
    textAlign: 'center',
    textTransform: 'uppercase',
    letterSpacing: 0.10,
  },
});

export default AppointmentStats;
