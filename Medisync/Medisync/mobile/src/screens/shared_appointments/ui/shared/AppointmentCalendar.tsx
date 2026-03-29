import React, { useState, useMemo, memo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Platform, useWindowDimensions } from 'react-native';
import { BaseAppointment, UserRole, AppointmentStatus } from '../../types/appointment.types';

interface AppointmentCalendarProps {
  appointments: BaseAppointment[];
  onAppointmentPress?: (appointment: BaseAppointment) => void;
  userRole?: UserRole;
  loading?: boolean;
  currentMonth?: number;
  currentYear?: number;
  noContainer?: boolean;
}

interface CalendarDay {
  date: Date;
  isCurrentMonth: boolean;
  isToday: boolean;
  appointments: BaseAppointment[];
}

const AppointmentCalendarComponent: React.FC<AppointmentCalendarProps> = ({
  appointments,
  onAppointmentPress,
  userRole = UserRole.DOCTOR,
  loading = false,
  currentMonth = new Date().getMonth(),
  currentYear = new Date().getFullYear(),
  noContainer = false,
}) => {
  const { width: screenWidth } = useWindowDimensions();
  const isLargeScreen = screenWidth >= 1024;

  // Use props for current month/year instead of local state
  const currentDate = useMemo(() => new Date(currentYear, currentMonth), [currentMonth, currentYear]);

  // Filter appointments to only show relevant ones for doctors
  // Also filter by current month/year for calendar display
  const filteredAppointments = useMemo(() => {
    let filtered = appointments;

    // Filter by role if doctor
    if (userRole === UserRole.DOCTOR || userRole === UserRole.STAFF) {
      filtered = appointments.filter(appointment =>
        [
          AppointmentStatus.APPROVED,
          AppointmentStatus.SCHEDULED,
          AppointmentStatus.IN_PROGRESS,
          AppointmentStatus.COMPLETED,
          AppointmentStatus.CANCELLED,
          AppointmentStatus.PENDING,
          AppointmentStatus.REJECTED,
          AppointmentStatus.NO_SHOW,
          AppointmentStatus.EXPIRED,
        ].includes(appointment.status)
      );
    }

    // Filter by current month/year for calendar view
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    return filtered.filter(appointment => {
      const appointmentDate = new Date(appointment.appointmentDate);
      return appointmentDate >= firstDay && appointmentDate <= lastDay;
    });
  }, [appointments, userRole, currentDate]);

  // Generate calendar days for current month
  const calendarDays = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    // First day of month and last day of month
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    // Start from Sunday of the week containing first day
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - firstDay.getDay());

    const days: CalendarDay[] = [];
    const currentDateObj = new Date(startDate);
    const today = new Date();

    // Generate 42 days (6 weeks)
    for (let i = 0; i < 42; i++) {
      const dayAppointments = filteredAppointments.filter(appointment => {
        const appointmentDate = new Date(appointment.appointmentDate);
        return appointmentDate.toDateString() === currentDateObj.toDateString();
      });

      days.push({
        date: new Date(currentDateObj),
        isCurrentMonth: currentDateObj.getMonth() === month,
        isToday: currentDateObj.toDateString() === today.toDateString(),
        appointments: dayAppointments,
      });

      currentDateObj.setDate(currentDateObj.getDate() + 1);
    }

    return days;
  }, [currentDate, filteredAppointments]);

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const getAppointmentStatusColor = (status: AppointmentStatus) => {
    switch (status) {
      case AppointmentStatus.APPROVED:
      case AppointmentStatus.SCHEDULED:
        return '#10B981'; // Green - Scheduled
      case AppointmentStatus.PENDING:
        return '#F59E0B'; // Amber - Pending
      case AppointmentStatus.CANCELLED:
      case AppointmentStatus.REJECTED:
        return '#EF4444'; // Red - Cancelled/Rejected
      case AppointmentStatus.COMPLETED:
        return '#3B82F6'; // Blue - Completed
      case AppointmentStatus.NO_SHOW:
        return '#DC2626'; // Dark Red - No Show
      case AppointmentStatus.EXPIRED:
        return '#6B7280'; // Gray - Expired
      case AppointmentStatus.IN_PROGRESS:
        return '#8B5CF6'; // Purple - In Progress
      default:
        return '#6B7280'; // Gray
    }
  };

  const getAppointmentStatusIcon = (status: AppointmentStatus) => {
    switch (status) {
      case AppointmentStatus.APPROVED:
      case AppointmentStatus.SCHEDULED:
        return '✓'; // Scheduled/Approved
      case AppointmentStatus.PENDING:
        return '⏳'; // Pending
      case AppointmentStatus.CANCELLED:
      case AppointmentStatus.REJECTED:
        return '✕'; // Cancelled/Rejected
      case AppointmentStatus.COMPLETED:
        return '✓'; // Completed
      case AppointmentStatus.NO_SHOW:
        return '❗'; // No Show
      case AppointmentStatus.EXPIRED:
        return '⟳'; // Expired
      case AppointmentStatus.IN_PROGRESS:
        return '▶'; // In Progress
      default:
        return '●';
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading calendar...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, noContainer && styles.noContainer, isLargeScreen && { marginVertical: 0 }]}>
      {/* Day Names Header */}
      <View style={[styles.dayNamesRow, isLargeScreen && { paddingVertical: 6 }]}>
        {dayNames.map((dayName) => (
          <Text key={dayName} style={[styles.dayName, isLargeScreen && { fontSize: 11 }]}>
            {dayName}
          </Text>
        ))}
      </View>

      {/* Calendar Grid */}
      <ScrollView style={styles.calendarGrid} showsVerticalScrollIndicator={false}>
        <View style={styles.daysContainer}>
          {calendarDays.map((day, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.dayCell,
                isLargeScreen && { aspectRatio: 2.2, maxHeight: 80 },
                (screenWidth >= 768 && screenWidth < 1024) && { aspectRatio: 1.5, maxHeight: 100 },
                !day.isCurrentMonth && styles.dayCellOtherMonth,
                day.isToday && styles.dayCellToday,
              ]}
              onPress={() => {
                if (day.appointments.length > 0 && onAppointmentPress) {
                  // Pass all appointments for this day as a special object
                  onAppointmentPress({
                    ...day.appointments[0],
                    _isMultipleAppointments: true,
                    _allAppointments: day.appointments
                  } as any);
                }
              }}
            >
              <View style={styles.dayNumberContainer}>
                {/* + Badge above date */}
                {day.appointments.length > 1 && (
                  <View style={styles.moreIndicatorTop}>
                    <Text style={styles.moreText}>+{day.appointments.length - 1}</Text>
                  </View>
                )}

                {/* Green check on left side */}
                {day.appointments.length > 0 && (
                  <View
                    style={[
                      styles.appointmentIndicatorLeft,
                      { backgroundColor: getAppointmentStatusColor(day.appointments[0].status) }
                    ]}
                  >
                    <Text style={styles.appointmentIcon}>
                      {getAppointmentStatusIcon(day.appointments[0].status)}
                    </Text>
                  </View>
                )}

                {/* Date number */}
                <Text
                  style={[
                    styles.dayNumber,
                    !day.isCurrentMonth && styles.dayNumberOtherMonth,
                    day.isToday && styles.dayNumberToday,
                  ]}
                >
                  {day.date.getDate()}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {/* Legend */}
      <View style={[styles.legend, isLargeScreen && { paddingVertical: 6 }]}>
        <View style={[styles.legendRow, isLargeScreen && styles.legendRowLarge]}>
          <View style={[styles.legendItem, isLargeScreen && styles.legendItemLarge]}>
            <View style={[styles.legendDot, { backgroundColor: '#10B981' }]} />
            <Text style={styles.legendText}>Sched</Text>
          </View>
          <View style={[styles.legendItem, isLargeScreen && styles.legendItemLarge]}>
            <View style={[styles.legendDot, { backgroundColor: '#F59E0B' }]} />
            <Text style={styles.legendText}>Pend</Text>
          </View>
          <View style={[styles.legendItem, isLargeScreen && styles.legendItemLarge]}>
            <View style={[styles.legendDot, { backgroundColor: '#3B82F6' }]} />
            <Text style={styles.legendText}>Done</Text>
          </View>
          <View style={[styles.legendItem, isLargeScreen && styles.legendItemLarge]}>
            <View style={[styles.legendDot, { backgroundColor: '#EF4444' }]} />
            <Text style={styles.legendText}>Rej/Can</Text>
          </View>
          <View style={[styles.legendItem, isLargeScreen && styles.legendItemLarge]}>
            <View style={[styles.legendDot, { backgroundColor: '#DC2626' }]} />
            <Text style={styles.legendText}>NoShow</Text>
          </View>
          <View style={[styles.legendItem, isLargeScreen && styles.legendItemLarge]}>
            <View style={[styles.legendDot, { backgroundColor: '#6B7280' }]} />
            <Text style={styles.legendText}>Exp</Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    marginHorizontal: 16,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  noContainer: {
    marginHorizontal: 0,
    marginVertical: 0,
    borderRadius: 0,
    borderWidth: 0,
    shadowOpacity: 0,
    elevation: 0,
    backgroundColor: 'transparent',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
    fontWeight: '500',
  },
  dayNamesRow: {
    flexDirection: 'row',
    paddingHorizontal: 8,
    paddingVertical: 12,
    backgroundColor: '#F9FAFB',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  dayName: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  calendarGrid: {
    flex: 1,
  },
  daysContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 8,
  },
  dayCell: {
    width: '14.28%', // 100% / 7 days
    aspectRatio: 1,
    padding: 6,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    justifyContent: 'flex-start',
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
  },
  dayCellOtherMonth: {
    backgroundColor: '#FAFAFA',
    opacity: 0.5,
  },
  dayCellToday: {
    backgroundColor: '#EFF6FF',
    borderColor: '#3B82F6',
    borderWidth: 2,
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  dayNumberContainer: {
    width: '100%',
    height: '100%',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    paddingHorizontal: 4,
  },
  dayNumber: {
    fontSize: 15,
    fontWeight: '600',
    color: '#374151',
  },
  dayNumberOtherMonth: {
    color: '#9CA3AF',
  },
  dayNumberToday: {
    color: '#3B82F6',
    fontWeight: '700',
  },
  appointmentIndicatorLeft: {
    position: 'absolute',
    left: -4,
    top: -6,
    width: 14,
    height: 14,
    borderRadius: 7,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
    elevation: 3,
    zIndex: 2,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  appointmentIcon: {
    fontSize: 8,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  moreIndicatorTop: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#6B7280',
    borderRadius: 8,
    paddingHorizontal: 4,
    paddingVertical: 2,
    minWidth: 18,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
    elevation: 3,
    zIndex: 3,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  moreText: {
    fontSize: 8,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  legend: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginHorizontal: -4,
  },
  legendRowLarge: {
    flexWrap: 'nowrap',
    justifyContent: 'center',
    gap: 16,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    width: '32%',
    paddingHorizontal: 4,
    marginBottom: 8,
  },
  legendItemLarge: {
    width: 'auto',
    marginBottom: 0,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    fontSize: 11,
    color: '#475569',
    fontWeight: '600',
  },
});

// Memoize calendar component to prevent unnecessary re-renders
const AppointmentCalendar = memo(AppointmentCalendarComponent, (prevProps, nextProps) => {
  // Only re-render if these props change
  return (
    prevProps.appointments === nextProps.appointments &&
    prevProps.currentMonth === nextProps.currentMonth &&
    prevProps.currentYear === nextProps.currentYear &&
    prevProps.loading === nextProps.loading &&
    prevProps.userRole === nextProps.userRole &&
    prevProps.onAppointmentPress === nextProps.onAppointmentPress
  );
});

AppointmentCalendar.displayName = 'AppointmentCalendar';

export default AppointmentCalendar;
