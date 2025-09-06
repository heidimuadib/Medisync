import React, { useState, useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform, Dimensions, ScrollView } from 'react-native';

type Props = {
  selectedDate: Date;
  onDateSelect: (date: Date) => void;
};

export default function CalendarStep({ selectedDate, onDateSelect }: Props) {
  const { width } = Dimensions.get('window');
  const isDesktop = Platform.OS === 'web' && width > 600;

  const [currentMonth, setCurrentMonth] = useState(new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1));

  const isSameDay = (date1: Date, date2: Date) => {
    return date1.getDate() === date2.getDate() &&
           date1.getMonth() === date2.getMonth() &&
           date1.getFullYear() === date2.getFullYear();
  };

  // Generate calendar data
  const calendarData = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    
    // Get first day of month and number of days
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay(); // 0 = Sunday, 1 = Monday, etc.
    
    // Create array of days
    const days = [];
    
    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }
    
    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      days.push({
        day,
        date,
        isToday: isSameDay(date, new Date()),
        isSelected: isSameDay(date, selectedDate),
        isPast: date < new Date(new Date().setHours(0, 0, 0, 0))
      });
    }
    
    return days;
  }, [currentMonth, selectedDate, isSameDay]);

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentMonth(prev => {
      const newMonth = new Date(prev);
      if (direction === 'prev') {
        newMonth.setMonth(prev.getMonth() - 1);
      } else {
        newMonth.setMonth(prev.getMonth() + 1);
      }
      return newMonth;
    });
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <View style={[styles.container, isDesktop && styles.desktopContainer]}>
      <Text style={[styles.title, isDesktop && styles.desktopTitle]}>
        Select Date
      </Text>
      <Text style={[styles.subtitle, isDesktop && styles.desktopSubtitle]}>
        Choose your preferred appointment date
      </Text>

      {/* Month/Year Navigation */}
      <View style={[styles.monthNavigation, isDesktop && styles.desktopMonthNavigation]}>
        <TouchableOpacity 
          style={[styles.navButton, isDesktop && styles.desktopNavButton]}
          onPress={() => navigateMonth('prev')}
        >
          <Text style={[styles.navButtonText, isDesktop && styles.desktopNavButtonText]}>‹</Text>
        </TouchableOpacity>
        
        <Text style={[styles.monthYear, isDesktop && styles.desktopMonthYear]}>
          {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
        </Text>
        
        <TouchableOpacity 
          style={[styles.navButton, isDesktop && styles.desktopNavButton]}
          onPress={() => navigateMonth('next')}
        >
          <Text style={[styles.navButtonText, isDesktop && styles.desktopNavButtonText]}>›</Text>
        </TouchableOpacity>
      </View>

      {/* Calendar Grid */}
      <View style={[styles.calendarContainer, isDesktop && styles.desktopCalendarContainer]}>
        {/* Day Headers */}
        <View style={[styles.dayHeaders, isDesktop && styles.desktopDayHeaders]}>
          {dayNames.map(day => (
            <Text key={day} style={[styles.dayHeader, isDesktop && styles.desktopDayHeader]}>
              {day}
            </Text>
          ))}
        </View>

        {/* Calendar Days */}
        <View style={[styles.calendarGrid, isDesktop && styles.desktopCalendarGrid]}>
          {calendarData.map((dayData, index) => (
            <View key={index} style={[styles.dayCell, isDesktop && styles.desktopDayCell]}>
              {dayData && (
                <TouchableOpacity
                  style={[
                    styles.dayButton,
                    isDesktop && styles.desktopDayButton,
                    dayData.isSelected && styles.selectedDay,
                    dayData.isToday && styles.todayDay,
                    dayData.isPast && styles.pastDay,
                    isDesktop && dayData.isSelected && styles.desktopSelectedDay,
                    isDesktop && dayData.isToday && styles.desktopTodayDay,
                    isDesktop && dayData.isPast && styles.desktopPastDay,
                  ]}
                  onPress={() => !dayData.isPast && onDateSelect(dayData.date)}
                  disabled={dayData.isPast}
                >
                  <Text style={[
                    styles.dayText,
                    isDesktop && styles.desktopDayText,
                    dayData.isSelected && styles.selectedDayText,
                    dayData.isToday && !dayData.isSelected && styles.todayDayText,
                    dayData.isPast && styles.pastDayText,
                    isDesktop && dayData.isSelected && styles.desktopSelectedDayText,
                    isDesktop && dayData.isToday && !dayData.isSelected && styles.desktopTodayDayText,
                    isDesktop && dayData.isPast && styles.desktopPastDayText,
                  ]}>
                    {dayData.day}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          ))}
        </View>
      </View>

      {/* Legend */}
      <View style={[styles.legend, isDesktop && styles.desktopLegend]}>
        <View style={[styles.legendItem, isDesktop && styles.desktopLegendItem]}>
          <View style={[styles.legendDot, styles.todayDot]} />
          <Text style={[styles.legendText, isDesktop && styles.desktopLegendText]}>Today</Text>
        </View>
        <View style={[styles.legendItem, isDesktop && styles.desktopLegendItem]}>
          <View style={[styles.legendDot, styles.selectedDot]} />
          <Text style={[styles.legendText, isDesktop && styles.desktopLegendText]}>Selected</Text>
        </View>
        <View style={[styles.legendItem, isDesktop && styles.desktopLegendItem]}>
          <View style={[styles.legendDot, styles.pastDot]} />
          <Text style={[styles.legendText, isDesktop && styles.desktopLegendText]}>Unavailable</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Mobile styles
  container: {
    flex: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#7f8c8d',
    marginBottom: 32,
    textAlign: 'center',
    lineHeight: 22,
  },
  monthNavigation: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
    paddingHorizontal: 20,
  },
  navButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#f8f9fa',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e1e8ed',
  },
  navButtonText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#2c3e50',
  },
  monthYear: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
  },
  calendarContainer: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#e1e8ed',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  dayHeaders: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  dayHeader: {
    flex: 1,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '600',
    color: '#7f8c8d',
    paddingVertical: 8,
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%', // 100% / 7 days
    aspectRatio: 1,
    padding: 2,
  },
  dayButton: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: '#f8f9fa',
  },
  dayText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#2c3e50',
  },
  selectedDay: {
    backgroundColor: '#3498db',
  },
  selectedDayText: {
    color: '#fff',
    fontWeight: '600',
  },
  todayDay: {
    backgroundColor: '#e8f4fd',
    borderWidth: 2,
    borderColor: '#3498db',
  },
  todayDayText: {
    color: '#3498db',
    fontWeight: '600',
  },
  pastDay: {
    backgroundColor: '#f5f5f5',
  },
  pastDayText: {
    color: '#bdc3c7',
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
    paddingHorizontal: 20,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  todayDot: {
    backgroundColor: '#e8f4fd',
    borderWidth: 2,
    borderColor: '#3498db',
  },
  selectedDot: {
    backgroundColor: '#3498db',
  },
  pastDot: {
    backgroundColor: '#bdc3c7',
  },
  legendText: {
    fontSize: 12,
    color: '#7f8c8d',
    fontWeight: '500',
  },

  // Desktop styles
  desktopContainer: {
    padding: 0,
  },
  desktopTitle: {
    fontSize: 28,
    textAlign: 'left',
  },
  desktopSubtitle: {
    fontSize: 18,
    textAlign: 'left',
    marginBottom: 40,
  },
  desktopMonthNavigation: {
    marginBottom: 32,
    paddingHorizontal: 0,
  },
  desktopNavButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  desktopNavButtonText: {
    fontSize: 22,
  },
  desktopMonthYear: {
    fontSize: 20,
  },
  desktopCalendarContainer: {
    padding: 24,
    borderRadius: 20,
    marginBottom: 32,
  },
  desktopDayHeaders: {
    marginBottom: 20,
  },
  desktopDayHeader: {
    fontSize: 16,
    paddingVertical: 12,
  },
  desktopCalendarGrid: {
    gap: 4,
  },
  desktopDayCell: {
    padding: 4,
  },
  desktopDayButton: {
    borderRadius: 12,
  },
  desktopDayText: {
    fontSize: 18,
  },
  desktopSelectedDay: {
    backgroundColor: '#3498db',
  },
  desktopSelectedDayText: {
    color: '#fff',
    fontWeight: '700',
  },
  desktopTodayDay: {
    backgroundColor: '#e8f4fd',
    borderWidth: 2,
    borderColor: '#3498db',
  },
  desktopTodayDayText: {
    color: '#3498db',
    fontWeight: '700',
  },
  desktopPastDay: {
    backgroundColor: '#f5f5f5',
  },
  desktopPastDayText: {
    color: '#bdc3c7',
  },
  desktopLegend: {
    gap: 24,
  },
  desktopLegendItem: {
    gap: 12,
  },
  desktopLegendDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  desktopLegendText: {
    fontSize: 14,
  },
});
