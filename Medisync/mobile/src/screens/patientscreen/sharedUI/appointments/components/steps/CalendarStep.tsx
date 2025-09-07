import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform, Dimensions, ScrollView, Modal, TouchableWithoutFeedback } from 'react-native';
import { useMonthYearPicker } from '../../../../sharedlogic/appointments/useMonthYearPicker';
import { useCalendarLogic } from '../../../../sharedlogic/appointments/useCalendarLogic';

type Props = {
  selectedDate: Date;
  onDateSelect: (date: Date) => void;
};

export default function CalendarStep({ selectedDate, onDateSelect }: Props) {
  const { width } = Dimensions.get('window');
  const isDesktop = Platform.OS === 'web' && width > 600;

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
    formatMonthYear,
  } = useMonthYearPicker(selectedDate);

  const { calendarData, isSameDay } = useCalendarLogic({
    selectedDate,
    currentMonthYear
  });

  const navigateMonth = (direction: 'prev' | 'next') => {
    const prev = currentMonthYear;
    if (direction === 'prev') {
      if (prev.month === 0) {
        setCurrentMonthYear({ month: 11, year: prev.year - 1 });
      } else {
        setCurrentMonthYear({ month: prev.month - 1, year: prev.year });
      }
    } else {
      if (prev.month === 11) {
        setCurrentMonthYear({ month: 0, year: prev.year + 1 });
      } else {
        setCurrentMonthYear({ month: prev.month + 1, year: prev.year });
      }
    }
  };


  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <TouchableWithoutFeedback onPress={() => {
      setShowMonthPicker(false);
      setShowYearPicker(false);
    }}>
      <View style={[styles.container, isDesktop && styles.desktopContainer]}>
        {/* Calendar Card */}
        <View style={[styles.calendarContainer, isDesktop && styles.desktopCalendarContainer]}>
          {/* Compact Select Date Header with Dropdowns */}
          <View style={[styles.compactHeaderRow, isDesktop && styles.desktopCompactHeaderRow]}>
            <Text style={[styles.compactSelectDateLabel, isDesktop && styles.desktopCompactSelectDateLabel]}>Select Date</Text>
            <View style={[styles.compactDropdownsContainer, isDesktop && styles.desktopCompactDropdownsContainer]}>
              {/* Month Dropdown */}
              <View style={[styles.compactDropdownContainer, isDesktop && styles.desktopCompactDropdownContainer]}>
                <TouchableOpacity 
                  style={[styles.compactDropdownButton, isDesktop && styles.desktopCompactDropdownButton]}
                  onPress={() => {
                    setShowMonthPicker(!showMonthPicker);
                    setShowYearPicker(false);
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.compactDropdownText, isDesktop && styles.desktopCompactDropdownText]}>
                    {monthNames[currentMonthYear.month]}
                  </Text>
                  <Text style={[styles.compactDropdownArrow, isDesktop && styles.desktopCompactDropdownArrow]}>
                    {showMonthPicker ? '▲' : '▼'}
                  </Text>
                </TouchableOpacity>
                {showMonthPicker && (
                  <Modal
                    visible={showMonthPicker}
                    transparent={true}
                    animationType="fade"
                    onRequestClose={() => setShowMonthPicker(false)}
                  >
                    <TouchableWithoutFeedback onPress={() => setShowMonthPicker(false)}>
                      <View style={styles.modalOverlay}>
                        <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
                          <View style={[styles.modalDropdown, isDesktop && styles.desktopModalDropdown]}>
                            <ScrollView 
                              style={styles.modalScroll} 
                              showsVerticalScrollIndicator={true}
                            >
                              {monthNames.map((month: string, index: number) => (
                                <TouchableOpacity
                                  key={index}
                                  style={[
                                    styles.modalOptionItem,
                                    isDesktop && styles.desktopModalOptionItem,
                                    currentMonthYear.month === index && styles.selectedOption,
                                    isDesktop && currentMonthYear.month === index && styles.desktopSelectedOption,
                                  ]}
                                  onPress={() => handleMonthYearSelect(index, currentMonthYear.year)}
                                  activeOpacity={0.7}
                                >
                                  <Text style={[
                                    styles.modalOptionText,
                                    isDesktop && styles.desktopModalOptionText,
                                    currentMonthYear.month === index && styles.selectedOptionText,
                                    isDesktop && currentMonthYear.month === index && styles.desktopSelectedOptionText,
                                  ]}>
                                    {month}
                                  </Text>
                                </TouchableOpacity>
                              ))}
                            </ScrollView>
                          </View>
                        </TouchableWithoutFeedback>
                      </View>
                    </TouchableWithoutFeedback>
                  </Modal>
                )}
              </View>
              {/* Year Dropdown */}
              <View style={[styles.compactDropdownContainer, isDesktop && styles.desktopCompactDropdownContainer]}>
                <TouchableOpacity 
                  style={[styles.compactDropdownButton, isDesktop && styles.desktopCompactDropdownButton]}
                  onPress={() => {
                    setShowYearPicker(!showYearPicker);
                    setShowMonthPicker(false);
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.compactDropdownText, isDesktop && styles.desktopCompactDropdownText]}>
                    {currentMonthYear.year}
                  </Text>
                  <Text style={[styles.compactDropdownArrow, isDesktop && styles.desktopCompactDropdownArrow]}>
                    {showYearPicker ? '▲' : '▼'}
                  </Text>
                </TouchableOpacity>
                {showYearPicker && (
                  <Modal
                    visible={showYearPicker}
                    transparent={true}
                    animationType="fade"
                    onRequestClose={() => setShowYearPicker(false)}
                  >
                    <TouchableWithoutFeedback onPress={() => setShowYearPicker(false)}>
                      <View style={styles.modalOverlay}>
                        <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
                          <View style={[styles.modalDropdown, isDesktop && styles.desktopModalDropdown]}>
                            <ScrollView 
                              style={styles.modalScroll} 
                              showsVerticalScrollIndicator={true}
                            >
                              {years.map((year: number) => (
                                <TouchableOpacity
                                  key={year}
                                  style={[
                                    styles.modalOptionItem,
                                    isDesktop && styles.desktopModalOptionItem,
                                    currentMonthYear.year === year && styles.selectedOption,
                                    isDesktop && currentMonthYear.year === year && styles.desktopSelectedOption,
                                  ]}
                                  onPress={() => handleMonthYearSelect(currentMonthYear.month, year)}
                                  activeOpacity={0.7}
                                >
                                  <Text style={[
                                    styles.modalOptionText,
                                    isDesktop && styles.desktopModalOptionText,
                                    currentMonthYear.year === year && styles.selectedOptionText,
                                    isDesktop && currentMonthYear.year === year && styles.desktopSelectedOptionText,
                                  ]}>
                                    {year}
                                  </Text>
                                </TouchableOpacity>
                              ))}
                            </ScrollView>
                          </View>
                        </TouchableWithoutFeedback>
                      </View>
                    </TouchableWithoutFeedback>
                  </Modal>
                )}
              </View>
            </View>
          </View>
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
      </View>
    </TouchableWithoutFeedback>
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
  selectDateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingHorizontal: 20,
  },
  selectDateLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
  },
  dropdownsContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  dropdownContainer: {
    position: 'relative',
    zIndex: 1000,
  },
  dropdownButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#d1d5db',
    minWidth: 140,
  },
  dropdownText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
  },
  dropdownArrow: {
    fontSize: 12,
    color: '#6b7280',
    marginLeft: 8,
  },
  dropdownMenu: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#d1d5db',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    marginTop: 4,
    maxHeight: 300,
    zIndex: 1001,
  },
  dropdownScroll: {
    maxHeight: 300,
  },
  optionItem: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  optionText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
  },
  selectedOption: {
    backgroundColor: '#f3f4f6',
  },
  selectedOptionText: {
    color: '#3b82f6',
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalDropdown: {
    backgroundColor: '#fff',
    borderRadius: 12,
    width: '80%',
    maxHeight: '60%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  modalScroll: {
    maxHeight: 300,
  },
  modalOptionItem: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  modalOptionText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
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
  desktopSelectDateHeader: {
    marginBottom: 24,
    paddingHorizontal: 0,
  },
  desktopSelectDateLabel: {
    fontSize: 20,
  },
  desktopDropdownsContainer: {
    gap: 16,
  },
  desktopDropdownContainer: {
    minWidth: 140,
  },
  desktopDropdownButton: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 10,
    minWidth: 140,
  },
  desktopDropdownText: {
    fontSize: 16,
  },
  desktopDropdownArrow: {
    fontSize: 12,
  },
  desktopDropdownMenu: {
    maxHeight: 300,
    borderRadius: 10,
  },
  desktopOptionItem: {
    paddingVertical: 14,
    paddingHorizontal: 18,
  },
  desktopOptionText: {
    fontSize: 16,
  },
  desktopSelectedOption: {
    backgroundColor: '#f3f4f6',
  },
  desktopSelectedOptionText: {
    color: '#3b82f6',
    fontWeight: '600',
  },
  desktopModalDropdown: {
    width: '50%',
    maxHeight: '50%',
    borderRadius: 16,
  },
  desktopModalOptionItem: {
    paddingVertical: 18,
    paddingHorizontal: 24,
  },
  desktopModalOptionText: {
    fontSize: 18,
  },
  compactHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingHorizontal: 0,
    paddingTop: 0,
  },
  compactSelectDateLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: '#2c3e50',
    marginRight: 8,
    paddingVertical: 0,
    paddingHorizontal: 0,
  },
  compactDropdownsContainer: {
    flexDirection: 'row',
    gap: 4,
  },
  compactDropdownContainer: {
    position: 'relative',
    zIndex: 1000,
    marginLeft: 0,
  },
  compactDropdownButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#d1d5db',
    minWidth: 60,
    height: 28,
  },
  compactDropdownText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#374151',
  },
  compactDropdownArrow: {
    fontSize: 10,
    color: '#6b7280',
    marginLeft: 4,
  },
  // Desktop compact styles
  desktopCompactHeaderRow: {
    marginBottom: 10,
  },
  desktopCompactSelectDateLabel: {
    fontSize: 15,
  },
  desktopCompactDropdownsContainer: {
    gap: 8,
  },
  desktopCompactDropdownContainer: {
    minWidth: 70,
  },
  desktopCompactDropdownButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    minWidth: 70,
    height: 32,
  },
  desktopCompactDropdownText: {
    fontSize: 14,
  },
  desktopCompactDropdownArrow: {
    fontSize: 11,
  },
});
