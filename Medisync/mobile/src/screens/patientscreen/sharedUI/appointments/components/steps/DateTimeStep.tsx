import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform, Dimensions, ScrollView } from 'react-native';
import { useMonthYearPicker } from '../../../../sharedlogic/appointments/useMonthYearPicker';
import { useCalendarLogic } from '../../../../sharedlogic/appointments/useCalendarLogic';
import { useTimeSelectionLogic } from '../../../../sharedlogic/appointments/useTimeSelectionLogic';

interface Props {
  selectedDate: Date | null;
  selectedTime: string | null;
  onDateSelect: (date: Date) => void;
  onTimeSelect: (time: string) => void;
  onNext: () => void;
  availableTimes: (date: Date) => string[];
}

export default function DateTimeStep({
  selectedDate,
  selectedTime,
  onDateSelect,
  onTimeSelect,
  onNext,
  availableTimes,
}: Props) {
  const { width } = Dimensions.get('window');
  const isDesktop = Platform.OS === 'web' && width > 600;
  const today = new Date();
  
  const {
    currentMonthYear,
    setCurrentMonthYear,
    showMonthPicker,
    setShowMonthPicker,
    showYearPicker,
    setShowYearPicker,
    monthNames,
    years,
    handleMonthYearSelect,
  } = useMonthYearPicker(selectedDate || today);

  const { calendarData, isSameDay } = useCalendarLogic({
    selectedDate,
    currentMonthYear
  });

  const { timeSlots, displayTimes } = useTimeSelectionLogic({
    selectedDate,
    selectedTime,
    availableTimes
  });

  return (
    <View>
      {/* Header */}
      <Text style={[styles.title, isDesktop && styles.desktopTitle]}>Select Date & Time</Text>
      {/* Calendar Card */}
      <View style={[styles.calendarCard, isDesktop && styles.desktopCalendarCard]}>
        {/* Month/Year Dropdowns */}
        <View style={styles.headerRow}>
          <TouchableOpacity
            style={styles.dropdown}
            onPress={() => {
              setShowMonthPicker(!showMonthPicker);
              setShowYearPicker(false);
            }}
            activeOpacity={0.7}
          >
            <Text style={styles.dropdownText}>{monthNames[currentMonthYear.month]}</Text>
            <Text style={styles.dropdownArrow}>{showMonthPicker ? '▲' : '▼'}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.dropdown}
            onPress={() => {
              setShowYearPicker(!showYearPicker);
              setShowMonthPicker(false);
            }}
            activeOpacity={0.7}
          >
            <Text style={styles.dropdownText}>{currentMonthYear.year}</Text>
            <Text style={styles.dropdownArrow}>{showYearPicker ? '▲' : '▼'}</Text>
          </TouchableOpacity>
        </View>
        {/* Calendar Grid */}
        <View style={styles.calendarGrid}>
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, index) => (
            <Text key={`day-header-${index}`} style={styles.dayHeader}>{d}</Text>
          ))}
          {calendarData.map((dayData, idx) => {
            if (!dayData) {
              return (
                <View key={idx} style={[styles.dayCell, styles.emptyDayCell]}>
                  <Text style={styles.emptyDayText}></Text>
                </View>
              );
            }

            const { day, date, isToday, isSelected, isPast } = dayData;
            
            return (
              <TouchableOpacity
                key={idx}
                style={[
                  styles.dayCell,
                  isSelected && styles.selectedDayCell,
                  isToday && !isSelected && styles.todayDayCell,
                  isPast && styles.pastDayCell,
                ]}
                disabled={isPast}
                onPress={() => !isPast && onDateSelect(date)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.dayText,
                    isSelected && styles.selectedDayText,
                    isToday && !isSelected && styles.todayDayText,
                    isPast && styles.pastDayText,
                  ]}
                >
                  {day}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
      {/* Time Card */}
      {selectedDate && (
        <View style={[styles.timeCard, isDesktop && styles.desktopTimeCard]}>
          <Text style={[styles.subtitle, isDesktop && styles.desktopSubtitle]}>
            Available Times for {selectedDate.toLocaleDateString('en-US', { 
              weekday: 'short', 
              month: 'short', 
              day: 'numeric' 
            })}
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.timeRow}
            style={styles.timeRowScroll}
          >
            {displayTimes.length === 0 && (
              <Text style={styles.noTimesText}>No times available for this date</Text>
            )}
            {timeSlots.map((timeSlot) => (
              <TouchableOpacity
                key={timeSlot.time}
                style={[
                  styles.timeSlot,
                  timeSlot.isSelected && styles.selectedTimeSlot,
                ]}
                onPress={() => onTimeSelect(timeSlot.time)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.timeSlotText,
                    timeSlot.isSelected && styles.selectedTimeSlotText,
                  ]}
                >
                  {timeSlot.time}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}
      {/* Next Button */}
      <TouchableOpacity
        style={[
          styles.nextButton,
          !(selectedDate && selectedTime) && styles.nextButtonDisabled,
        ]}
        onPress={() => {
          console.log('Next button pressed in DateTimeStep:', {
            selectedDate: selectedDate?.toISOString(),
            selectedTime,
            hasBoth: !!(selectedDate && selectedTime)
          });
          onNext();
        }}
        disabled={!(selectedDate && selectedTime)}
        activeOpacity={0.8}
      >
        <Text style={styles.nextButtonText}>Next</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 18,
    margin: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  desktopCard: {
    maxWidth: 420,
    marginHorizontal: 'auto',
    padding: 28,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 8,
    textAlign: 'center',
  },
  desktopTitle: {
    fontSize: 22,
    marginBottom: 12,
  },
  calendarCard: {
    backgroundColor: '#f8fafc',
    borderRadius: 14,
    padding: 12,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  desktopCalendarCard: {
    padding: 18,
    marginBottom: 18,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginBottom: 6,
    gap: 8,
  },
  dropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#d1d5db',
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginLeft: 6,
    minWidth: 60,
    height: 28,
  },
  dropdownText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#374151',
  },
  dropdownArrow: {
    fontSize: 10,
    color: '#6b7280',
    marginLeft: 4,
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 2,
    marginBottom: 2,
  },
  dayHeader: {
    width: '14.28%',
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '600',
    color: '#7f8c8d',
    marginBottom: 2,
  },
  dayCell: {
    width: '14.28%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 1,
    borderRadius: 7,
  },
  selectedDayCell: {
    backgroundColor: '#3498db',
  },
  todayDayCell: {
    borderWidth: 1.5,
    borderColor: '#3498db',
  },
  pastDayCell: {
    backgroundColor: '#f5f5f5',
    opacity: 0.5,
  },
  emptyDayCell: {
    backgroundColor: 'transparent',
  },
  dayText: {
    fontSize: 13,
    color: '#2c3e50',
  },
  selectedDayText: {
    color: '#fff',
    fontWeight: '700',
  },
  todayDayText: {
    color: '#3498db',
    fontWeight: '700',
  },
  pastDayText: {
    color: '#bdc3c7',
  },
  emptyDayText: {
    color: 'transparent',
  },
  subtitle: {
    fontSize: 13,
    fontWeight: '500',
    color: '#2c3e50',
    marginBottom: 6,
    marginTop: 2,
    textAlign: 'left',
  },
  desktopSubtitle: {
    fontSize: 15,
    marginBottom: 8,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
    minHeight: 44,
  },
  timeRowScroll: {
    marginBottom: 12,
  },
  timeSlot: {
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginRight: 8,
    minWidth: 70,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  selectedTimeSlot: {
    backgroundColor: '#3498db',
    borderColor: '#3498db',
  },
  timeSlotText: {
    fontSize: 14,
    color: '#2c3e50',
    fontWeight: '500',
  },
  selectedTimeSlotText: {
    color: '#fff',
    fontWeight: '700',
  },
  noTimesText: {
    color: '#bdc3c7',
    fontSize: 13,
    fontStyle: 'italic',
    paddingHorizontal: 12,
  },
  nextButton: {
    backgroundColor: '#3498db',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 10,
    opacity: 1,
  },
  nextButtonDisabled: {
    backgroundColor: '#b6c6d7',
    opacity: 0.7,
  },
  nextButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  timeCard: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 18,
    margin: 12,
    marginTop: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  desktopTimeCard: {
    maxWidth: 420,
    marginHorizontal: 'auto',
    padding: 28,
  },
});
