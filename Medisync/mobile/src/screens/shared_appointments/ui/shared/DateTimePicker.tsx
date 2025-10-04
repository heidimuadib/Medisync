import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, ScrollView, ToastAndroid, Platform, Alert, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Doctor } from '../../types/appointment.types';
import { appointmentTheme, commonStyles } from '../../theme';
import { useSelectDateTime } from '../../hooks';

interface DateTimePickerProps {
  doctor: Doctor | null;
  date: string | null;
  onSelectDate: (date: string) => void;
  onContinue?: () => void;
  canContinue?: boolean;
}

// Month labels constant
const MONTH_LABELS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

// Calendar picker hook (simplified version)
const useCalendarPicker = () => {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [showMonthDropdown, setShowMonthDropdown] = useState(false);
  const [showYearDropdown, setShowYearDropdown] = useState(false);

  const monthLabel = MONTH_LABELS[currentMonth.getMonth()];
  const years = Array.from({ length: 5 }, (_, i) => currentMonth.getFullYear() - 2 + i);

  const monthDays = (() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();
    
    const days: (Date | null)[] = [];
    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }
    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(new Date(year, month, day));
    }
    return days;
  })();

  const isPast = (date: Date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date < today;
  };

  const setMonthIndex = (index: number) => {
    setCurrentMonth(prev => new Date(prev.getFullYear(), index, 1));
    setShowMonthDropdown(false);
  };

  const setYearValue = (year: number) => {
    setCurrentMonth(prev => new Date(year, prev.getMonth(), 1));
    setShowYearDropdown(false);
  };

  const toggleMonthDropdown = () => {
    setShowMonthDropdown(!showMonthDropdown);
    setShowYearDropdown(false);
  };

  const toggleYearDropdown = () => {
    setShowYearDropdown(!showYearDropdown);
    setShowMonthDropdown(false);
  };

  return {
    currentMonth,
    monthLabel,
    monthDays,
    showMonthDropdown,
    showYearDropdown,
    years,
    setMonthIndex,
    setYearValue,
    toggleMonthDropdown,
    toggleYearDropdown,
    isPast,
  };
};

function showToast(message: string) {
  if (Platform.OS === 'android' && ToastAndroid) {
    ToastAndroid.show(message, ToastAndroid.LONG);
  } else {
    Alert.alert('Notice', message);
  }
}

export const DateTimePicker: React.FC<DateTimePickerProps> = ({ 
  doctor, 
  date, 
  onSelectDate, 
  onContinue, 
  canContinue 
}) => {
  const insets = useSafeAreaInsets();
  const { date: hookDate, setDate, loading, error, checkAvailability } = useSelectDateTime();
  const {
    currentMonth,
    monthLabel,
    monthDays,
    showMonthDropdown,
    showYearDropdown,
    years,
    setMonthIndex,
    setYearValue,
    toggleMonthDropdown,
    toggleYearDropdown,
    isPast,
  } = useCalendarPicker();

  useEffect(() => {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    const isoToday = `${yyyy}-${mm}-${dd}`;
    if (date) {
      setDate(date);
    } else if (!hookDate) {
      setDate(isoToday);
      onSelectDate(isoToday);
    }
  }, [date, hookDate, setDate, onSelectDate]);

  useEffect(() => {
    if (doctor && hookDate) {
      const docId = doctor.id;
      if (docId) {
        checkAvailability(docId, hookDate);
      }
    }
  }, [doctor, hookDate, checkAvailability]);

  const renderDateSelectors = () => {
    return (
      <View style={styles.dateSelectorsContainer}>
        {/* Modern Month/Year Selectors */}
        <View style={styles.monthYearContainer}>
          <TouchableOpacity 
            onPress={toggleMonthDropdown} 
            style={styles.monthYearButton}
          >
            <Text style={styles.monthYearText}>{monthLabel}</Text>
            <Text style={styles.dropdownArrow}>▼</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            onPress={toggleYearDropdown} 
            style={styles.monthYearButton}
          >
            <Text style={styles.monthYearText}>{currentMonth.getFullYear()}</Text>
            <Text style={styles.dropdownArrow}>▼</Text>
          </TouchableOpacity>
        </View>
        
        {showMonthDropdown && (
          <View style={styles.dropdownContainer}>
            <ScrollView style={styles.dropdownScroll}>
              {MONTH_LABELS.map((m, idx) => (
                <TouchableOpacity 
                  key={m} 
                  onPress={() => setMonthIndex(idx)} 
                  style={[
                    styles.dropdownItem,
                    { backgroundColor: currentMonth.getMonth() === idx ? appointmentTheme.colors.primaryLight : appointmentTheme.colors.white }
                  ]}
                >
                  <Text style={[
                    styles.dropdownItemText,
                    { color: currentMonth.getMonth() === idx ? appointmentTheme.colors.primary : appointmentTheme.colors.text.primary }
                  ]}>
                    {m}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}
        
        {showYearDropdown && (
          <View style={[styles.dropdownContainer, styles.yearDropdown]}>
            <ScrollView style={styles.dropdownScroll}>
              {years.map((y) => (
                <TouchableOpacity 
                  key={y} 
                  onPress={() => setYearValue(y)} 
                  style={[
                    styles.dropdownItem,
                    { backgroundColor: currentMonth.getFullYear() === y ? appointmentTheme.colors.primaryLight : appointmentTheme.colors.white }
                  ]}
                >
                  <Text style={[
                    styles.dropdownItemText,
                    { color: currentMonth.getFullYear() === y ? appointmentTheme.colors.primary : appointmentTheme.colors.text.primary }
                  ]}>
                    {y}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}
        
        {/* Calendar Header */}
        <View style={styles.calendarHeaderRow}>
          {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(w => (
            <Text key={w} style={styles.dayHeaderText}>
              {w}
            </Text>
          ))}
        </View>
        
        {/* Calendar Grid */}
        <View style={styles.calendarGrid}>
          {monthDays.map((d, idx) => {
            if (!d) return <View key={`sp-${idx}`} style={styles.emptyDay} />;
            const yyyy = d.getFullYear();
            const mm = String(d.getMonth() + 1).padStart(2, '0');
            const dd = String(d.getDate()).padStart(2, '0');
            const iso = `${yyyy}-${mm}-${dd}`;
            const isPastDate = isPast(d);
            const active = (hookDate || '') === iso;
            const disabled = isPastDate;
            
            const handlePressDate = () => {
              if (disabled) return;
              setDate(iso);
              onSelectDate(iso);
            };

            return (
              <TouchableOpacity
                key={iso}
                disabled={disabled}
                onPress={handlePressDate}
                style={styles.dayContainer}
              >
                <View style={[
                  styles.dayButton,
                  {
                    backgroundColor: active 
                      ? appointmentTheme.colors.primary 
                      : disabled 
                      ? appointmentTheme.colors.background.secondary 
                      : 'transparent',
                    borderColor: active 
                      ? appointmentTheme.colors.primary 
                      : disabled 
                      ? appointmentTheme.colors.border 
                      : 'transparent',
                  }
                ]}>
                  <Text style={[
                    styles.dayText,
                    {
                      color: disabled 
                        ? appointmentTheme.colors.text.secondary 
                        : active 
                        ? appointmentTheme.colors.white 
                        : appointmentTheme.colors.text.primary,
                      fontWeight: active ? '700' : '500',
                    }
                  ]}>
                    {d.getDate()}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    );
  };


  return (
    <View style={[styles.container, { paddingBottom: insets.bottom + 20 }]}>
      {/* Modern Calendar Container */}
      <View style={styles.calendarContainer}>
        <View style={styles.calendarHeader}>
          <Text style={styles.calendarTitle}>Select Date</Text>
          <Text style={styles.calendarSubtitle}>Choose your preferred appointment date</Text>
        </View>
        
        <View style={styles.calendarContent}>
          {renderDateSelectors()}
          
          {/* Loading State - Inside Calendar Content */}
          {loading && (
            <View style={styles.loadingContainer}>
              <ActivityIndicator color={appointmentTheme.colors.primary} size="small" />
              <Text style={styles.loadingText}>Checking availability...</Text>
            </View>
          )}
        </View>

        {/* Continue Button inside Calendar Container - Always Visible */}
        <View style={styles.continueContainer}>
          <TouchableOpacity
            onPress={onContinue}
            disabled={!canContinue}
            style={[
              styles.continueButton,
              { 
                backgroundColor: !canContinue ? appointmentTheme.colors.background.secondary : appointmentTheme.colors.primary,
                opacity: !canContinue ? 0.5 : 1,
              }
            ]}
          >
            <Text style={[
              styles.continueButtonText,
              { color: !canContinue ? appointmentTheme.colors.text.secondary : appointmentTheme.colors.white }
            ]}>
              Continue
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: appointmentTheme.colors.background.primary,
    paddingHorizontal: appointmentTheme.spacing.lg,
    paddingTop: appointmentTheme.spacing.lg,
  },
  calendarContainer: {
    flex: 1,
    backgroundColor: appointmentTheme.colors.white,
    borderRadius: 20,
    padding: appointmentTheme.spacing.lg,
    ...appointmentTheme.shadows.lg,
    borderWidth: 1,
    borderColor: appointmentTheme.colors.border,
    justifyContent: 'space-between',
  },
  calendarHeader: {
    alignItems: 'center',
    marginBottom: appointmentTheme.spacing.md,
  },
  calendarTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: appointmentTheme.colors.text.primary,
    marginBottom: 4,
  },
  calendarSubtitle: {
    fontSize: 14,
    color: appointmentTheme.colors.text.secondary,
    textAlign: 'center',
  },
  calendarContent: {
    flex: 1,
    justifyContent: 'space-between',
  },
  dateSelectorsContainer: {
    marginBottom: appointmentTheme.spacing.md,
  },
  monthYearContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: appointmentTheme.spacing.md,
    gap: appointmentTheme.spacing.md,
  },
  monthYearButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: appointmentTheme.colors.background.secondary,
    paddingHorizontal: appointmentTheme.spacing.lg,
    paddingVertical: appointmentTheme.spacing.sm,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: appointmentTheme.colors.border,
    minWidth: 120,
    justifyContent: 'center',
  },
  monthYearText: {
    fontSize: 16,
    fontWeight: '600',
    color: appointmentTheme.colors.text.primary,
    marginRight: 4,
  },
  dropdownArrow: {
    fontSize: 12,
    color: appointmentTheme.colors.text.secondary,
  },
  dropdownContainer: {
    position: 'absolute',
    zIndex: 20,
    top: 50,
    left: 0,
    right: 0,
    backgroundColor: appointmentTheme.colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: appointmentTheme.colors.border,
    ...appointmentTheme.shadows.lg,
    maxHeight: 200,
  },
  yearDropdown: {
    left: 140,
    right: 0,
    width: 120,
  },
  dropdownScroll: {
    maxHeight: 200,
  },
  dropdownItem: {
    paddingHorizontal: appointmentTheme.spacing.lg,
    paddingVertical: appointmentTheme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: appointmentTheme.colors.border,
  },
  dropdownItemText: {
    fontSize: 14,
    fontWeight: '500',
  },
  calendarHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
    paddingHorizontal: 4,
  },
  dayHeaderText: {
    width: `${100/7}%`,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
    color: appointmentTheme.colors.text.secondary,
    textTransform: 'uppercase',
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  emptyDay: {
    width: `${100/7}%`,
    height: 42,
  },
  dayContainer: {
    width: `${100/7}%`,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  dayText: {
    fontSize: 16,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: appointmentTheme.spacing.md,
    marginTop: appointmentTheme.spacing.sm,
  },
  loadingText: {
    marginTop: appointmentTheme.spacing.xs,
    fontSize: 12,
    color: appointmentTheme.colors.text.secondary,
  },
  continueContainer: {
    marginTop: 'auto',
    paddingTop: appointmentTheme.spacing.sm,
    borderTopWidth: 0.5,
    borderTopColor: 'rgba(229, 231, 235, 0.5)',
  },
  continueButton: {
    backgroundColor: appointmentTheme.colors.primary,
    paddingVertical: appointmentTheme.spacing.md,
    paddingHorizontal: appointmentTheme.spacing.lg,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    ...appointmentTheme.shadows.md,
    minHeight: 48,
  },
  continueButtonText: {
    fontSize: 16,
    fontWeight: '700',
  },
});