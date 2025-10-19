import React, { useState, useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Platform } from 'react-native';
import { BaseAppointment, UserRole, AppointmentStatus } from '../../types/appointment.types';

interface AppointmentCalendarProps {
  appointments: BaseAppointment[];
  onAppointmentPress?: (appointment: BaseAppointment) => void;
  userRole?: UserRole;
  loading?: boolean;
  currentMonth?: number;
  currentYear?: number;
}

interface CalendarDay {
  date: Date;
  isCurrentMonth: boolean;
  isToday: boolean;
  appointments: BaseAppointment[];
}

const AppointmentCalendar: React.FC<AppointmentCalendarProps> = ({
  appointments,
  onAppointmentPress,
  userRole = UserRole.DOCTOR,
  loading = false,
  currentMonth = new Date().getMonth(),
  currentYear = new Date().getFullYear(),
}) => {
  // Use props for current month/year instead of local state
  const currentDate = useMemo(() => new Date(currentYear, currentMonth), [currentMonth, currentYear]);

  // Filter appointments to only show relevant ones for doctors
  const filteredAppointments = useMemo(() => {
    if (userRole === UserRole.DOCTOR) {
      return appointments.filter(appointment => 
        appointment.status === AppointmentStatus.APPROVED || 
        appointment.status === AppointmentStatus.SCHEDULED ||
        appointment.status === AppointmentStatus.IN_PROGRESS ||
        appointment.status === AppointmentStatus.COMPLETED ||
        appointment.status === AppointmentStatus.CANCELLED
      );
    }
    return appointments;
  }, [appointments, userRole]);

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
      case AppointmentStatus.CANCELLED:
        return '#F59E0B'; // Orange - Cancelled
      case AppointmentStatus.COMPLETED:
        return '#3B82F6'; // Blue - Completed
      case AppointmentStatus.IN_PROGRESS:
        return '#3B82F6'; // Blue - In Progress (if any exist)
      default:
        return '#6B7280'; // Gray
    }
  };

  const getAppointmentStatusIcon = (status: AppointmentStatus) => {
    switch (status) {
      case AppointmentStatus.APPROVED:
      case AppointmentStatus.SCHEDULED:
        return '✓'; // Scheduled
      case AppointmentStatus.CANCELLED:
        return '✕'; // Cancelled
      case AppointmentStatus.COMPLETED:
        return '✓'; // Completed
      case AppointmentStatus.IN_PROGRESS:
        return '▶'; // In Progress (if any exist)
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
    <View style={styles.container}>
      {/* Day Names Header */}
      <View style={styles.dayNamesRow}>
        {dayNames.map((dayName) => (
          <Text key={dayName} style={styles.dayName}>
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
              <Text
                style={[
                  styles.dayNumber,
                  !day.isCurrentMonth && styles.dayNumberOtherMonth,
                  day.isToday && styles.dayNumberToday,
                ]}
              >
                {day.date.getDate()}
              </Text>
              
              {/* Appointment Indicators */}
              {day.appointments.length > 0 && (
                <View style={styles.appointmentsContainer}>
                  {day.appointments.slice(0, 3).map((appointment, appIndex) => (
                    <View
                      key={appIndex}
                      style={[
                        styles.appointmentIndicator,
                        { backgroundColor: getAppointmentStatusColor(appointment.status) }
                      ]}
                    >
                      <Text style={styles.appointmentIcon}>
                        {getAppointmentStatusIcon(appointment.status)}
                      </Text>
                    </View>
                  ))}
                  {day.appointments.length > 3 && (
                    <View style={styles.moreIndicator}>
                      <Text style={styles.moreText}>+{day.appointments.length - 3}</Text>
                    </View>
                  )}
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {/* Legend */}
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#10B981' }]} />
          <Text style={styles.legendText}>Scheduled</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#F59E0B' }]} />
          <Text style={styles.legendText}>Cancelled</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#3B82F6' }]} />
          <Text style={styles.legendText}>Completed</Text>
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
    padding: 4,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    justifyContent: 'flex-start',
    alignItems: 'center',
  },
  dayCellOtherMonth: {
    backgroundColor: '#FAFAFA',
  },
  dayCellToday: {
    backgroundColor: '#EFF6FF',
    borderColor: '#3B82F6',
    borderWidth: 2,
  },
  dayNumber: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 2,
  },
  dayNumberOtherMonth: {
    color: '#9CA3AF',
  },
  dayNumberToday: {
    color: '#3B82F6',
    fontWeight: '700',
  },
  appointmentsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 2,
  },
  appointmentIndicator: {
    width: 16,
    height: 16,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  appointmentIcon: {
    fontSize: 8,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  moreIndicator: {
    backgroundColor: '#6B7280',
    borderRadius: 8,
    paddingHorizontal: 4,
    paddingVertical: 1,
    minWidth: 16,
    alignItems: 'center',
  },
  moreText: {
    fontSize: 8,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
});

export default AppointmentCalendar;
