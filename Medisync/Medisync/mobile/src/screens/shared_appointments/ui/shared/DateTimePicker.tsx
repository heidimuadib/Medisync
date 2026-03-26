import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, ScrollView, ToastAndroid, Platform, Alert, StyleSheet, Modal } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Doctor } from '../../types/appointment.types';
import { appointmentTheme, commonStyles } from '../../theme';
import { useSelectDateTime } from '../../hooks';

interface DateTimePickerProps {
  doctor: Doctor | null;
  date: string | null;
  onSelectDate: (date: string) => void;
  onContinue?: () => void;
  onBack?: () => void;
  canContinue?: boolean;
  exceptions?: Array<{ exception_date: string; is_closed?: boolean; is_available?: boolean }>;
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

const isWeb = typeof window !== 'undefined' && typeof document !== 'undefined';

export const DateTimePicker: React.FC<DateTimePickerProps> = ({ 
  doctor, 
  date, 
  onSelectDate, 
  onContinue, 
  onBack,
  canContinue,
  exceptions,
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

  const [exceptionModal, setExceptionModal] = useState<{ date: string; reason: string } | null>(null);

  // Track if initial mount has already set the date
  const hasInitialized = useRef(false);

  useEffect(() => {
    if (!hasInitialized.current) {
      const today = new Date();
      const yyyy = today.getFullYear();
      const mm = String(today.getMonth() + 1).padStart(2, '0');
      const dd = String(today.getDate()).padStart(2, '0');
      const isoToday = `${yyyy}-${mm}-${dd}`;
      if (date) {
        setDate(date);
        hasInitialized.current = true;
      } else if (!hookDate) {
        setDate(isoToday);
        onSelectDate(isoToday);
        hasInitialized.current = true;
      }
    }
    // Only run on first mount (not on hookDate changes)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (doctor && hookDate) {
      const docId = doctor.id;
      if (docId) {
        checkAvailability(docId, hookDate);
      }
    }
  }, [doctor, hookDate, checkAvailability]);

  const renderDateSelectors = () => {
    // Build lookup of disabled (exception) dates as ISO yyyy-mm-dd -> reason
    const exceptionReasonMap = new Map<string, string>();
    if (Array.isArray(exceptions)) {
      for (const ex of exceptions) {
        const exDate = ex?.exception_date;
        const isClosed = ex?.is_closed === true || (ex as any)?.is_available === false;
        if (exDate && isClosed) {
          const dt = new Date(exDate);
          const yyyy = dt.getFullYear();
          const mm = String(dt.getMonth() + 1).padStart(2, '0');
          const dd = String(dt.getDate()).padStart(2, '0');
          exceptionReasonMap.set(`${yyyy}-${mm}-${dd}`, (ex as any)?.reason || 'Closed');
        }
      }
    }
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
            <ScrollView style={styles.dropdownScroll} nestedScrollEnabled={true} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={true}>
              {MONTH_LABELS.map((m, idx) => (
                <TouchableOpacity 
                  key={m} 
                  onPress={() => setMonthIndex(idx)} 
                  style={[
                    styles.dropdownItem,
                    { backgroundColor: currentMonth.getMonth() === idx ? appointmentTheme.colors.primaryLight : appointmentTheme.colors.white }
                  ]}
                >
                  <View style={styles.dropdownRow}>
                    {/* Removed leading icon */}
                    <Text style={[
                      styles.dropdownItemText,
                      { color: currentMonth.getMonth() === idx ? appointmentTheme.colors.primary : appointmentTheme.colors.text.primary }
                    ]}>
                      {m}
                    </Text>
                    {currentMonth.getMonth() === idx && (
                      <Text style={styles.dropdownRightCheck}>✓</Text>
                    )}
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}
        
        {showYearDropdown && (
          <View style={[styles.dropdownContainer, styles.yearDropdown]}>
            <ScrollView style={styles.dropdownScroll} nestedScrollEnabled={true} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={true}>
              {years.map((y) => (
                <TouchableOpacity 
                  key={y} 
                  onPress={() => setYearValue(y)} 
                  style={[
                    styles.dropdownItem,
                    { backgroundColor: currentMonth.getFullYear() === y ? appointmentTheme.colors.primaryLight : appointmentTheme.colors.white }
                  ]}
                >
                  <View style={styles.dropdownRow}>
                    {/* Removed leading icon */}
                    <Text style={[
                      styles.dropdownItemText,
                      { color: currentMonth.getFullYear() === y ? appointmentTheme.colors.primary : appointmentTheme.colors.text.primary }
                    ]}>
                      {y}
                    </Text>
                    {currentMonth.getFullYear() === y && (
                      <Text style={styles.dropdownRightCheck}>✓</Text>
                    )}
                  </View>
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
            const isException = exceptionReasonMap.has(iso);
            const disabled = isPastDate || isException;
            
            const handlePressDate = () => {
              if (isPastDate) return;
              if (isException) {
                const reason = exceptionReasonMap.get(iso) || 'Closed';
                setExceptionModal({ date: iso, reason });
                return;
              }
              setDate(iso);
              onSelectDate(iso);
            };

            return (
              <TouchableOpacity
                key={iso}
                onPress={handlePressDate}
                style={styles.dayContainer}
                activeOpacity={disabled ? 1 : 0.7}
              >
                <View style={[
                  styles.dayButton,
                  {
                    backgroundColor: active 
                      ? appointmentTheme.colors.primary 
                      : disabled 
                      ? (isException ? '#FEE2E2' : appointmentTheme.colors.background.secondary)
                      : 'transparent',
                    borderColor: active 
                      ? appointmentTheme.colors.primary 
                      : disabled 
                      ? (isException ? '#FCA5A5' : appointmentTheme.colors.border)
                      : 'transparent',
                  }
                ]}>
                  <Text style={[
                    styles.dayText,
                    {
                      color: disabled 
                        ? (isException ? '#EF4444' : appointmentTheme.colors.text.secondary)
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
        {/* Modal for exception (unavailable) date tap */}
        <Modal
          visible={!!exceptionModal}
          transparent
          animationType="fade"
          onRequestClose={() => setExceptionModal(null)}
        >
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.34)' }}>
            <View style={{
              backgroundColor: '#FFF',
              borderRadius: 18,
              padding: 24,
              minWidth: 295,
              maxWidth: 330,
              alignItems: 'center',
              borderTopWidth: 5,
              borderColor: '#EF4444',
              shadowColor: '#000',
              shadowOpacity: 0.15,
              shadowRadius: 10,
              elevation: 7,
            }}>
              <Text style={{ fontSize: 32, marginBottom: 10 }}>⛔</Text>
              <Text style={{ fontSize: 19, fontWeight: '700', color: '#B91C1C', marginBottom: 8, textAlign: 'center' }}>
                This date is unavailable
              </Text>
              <Text style={{ fontSize: 15, color: '#374151', marginBottom: 23, textAlign: 'center' }}>
                {exceptionModal?.reason ?? 'Closed'}
              </Text>
              <TouchableOpacity
                onPress={() => setExceptionModal(null)}
                style={{
                  paddingHorizontal: 28,
                  paddingVertical: 9,
                  backgroundColor: '#B91C1C',
                  borderRadius: 8,
                }}>
                <Text style={{ color: '#FFF', fontWeight: '600', fontSize: 16 }}>Okay</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </View>
    );
  };


  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <View 
        style={[
          styles.calendarContainer,
          isWeb && {
            maxWidth: 1510,
            width: '100%',
            alignSelf: 'center',
            marginTop: 0,
            marginBottom: 0,
          },
        ]}
      >
        <View style={styles.calendarHeader}>
          <Text style={styles.calendarTitle}>Select Date</Text>
          <Text style={styles.calendarSubtitle}>Choose your preferred appointment date</Text>
        </View>
        
        <View style={styles.calendarContent}>
          {renderDateSelectors()}
          
          {error && (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>❌ {error}</Text>
            </View>
          )}

          {loading && (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color={appointmentTheme.colors.primary} />
              <Text style={styles.loadingText}>Checking doctor availability...</Text>
            </View>
          )}
        </View>

        {/* Action Buttons - Inside Calendar Container */}
        <View style={[
          styles.actionButtonsContainer,
          isWeb && { justifyContent: onBack ? 'space-between' : 'center' }
        ]}>
          {onBack && isWeb && (
            <TouchableOpacity
              onPress={onBack}
              style={styles.backButton}
            >
              <Text style={styles.backButtonText}>← Back</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            onPress={onContinue}
            disabled={!canContinue || loading || !!error}
            style={[
              styles.continueButton,
              {
                backgroundColor: (!canContinue || loading || !!error) ? appointmentTheme.colors.background.secondary : appointmentTheme.colors.primary,
                opacity: (!canContinue || loading || !!error) ? 0.5 : 1,
              }
            ]}
          >
            <Text style={[
              styles.continueButtonText,
              { color: (!canContinue || loading || !!error) ? appointmentTheme.colors.text.secondary : appointmentTheme.colors.white }
            ]}>
              {loading ? 'Checking...' : 'Continue'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: appointmentTheme.colors.background.primary,
    paddingHorizontal: 16,
    paddingTop: appointmentTheme.spacing.xs,
  },
  contentContainer: {
    paddingBottom: appointmentTheme.spacing.sm,
  },
  calendarContainer: {
    backgroundColor: appointmentTheme.colors.white,
    borderRadius: 20,
    paddingTop: appointmentTheme.spacing.xs,
    paddingHorizontal: appointmentTheme.spacing.xs,
    paddingBottom: appointmentTheme.spacing.md,
    ...appointmentTheme.shadows.lg,
    borderWidth: 1,
    borderColor: appointmentTheme.colors.border,
    marginBottom: 0,
  },
  calendarHeader: {
    alignItems: 'center',
    marginBottom: appointmentTheme.spacing.xs,
  },
  calendarTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: appointmentTheme.colors.text.primary,
    marginBottom: 2,
  },
  calendarSubtitle: {
    fontSize: 14,
    color: appointmentTheme.colors.text.secondary,
    textAlign: 'center',
  },
  calendarContent: {
    width: '100%',
  },
  dateSelectorsContainer: {
    marginBottom: appointmentTheme.spacing.xs,
  },
  monthYearContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: appointmentTheme.spacing.sm,
    gap: appointmentTheme.spacing.md,
  },
  monthYearButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: appointmentTheme.colors.background.secondary,
    paddingHorizontal: appointmentTheme.spacing.lg,
    paddingVertical: appointmentTheme.spacing.sm,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: appointmentTheme.colors.border,
    minWidth: 120,
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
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
    borderRadius: 14,
    borderWidth: 1,
    borderColor: appointmentTheme.colors.border,
    ...appointmentTheme.shadows.lg,
    maxHeight: 240,
  },
  yearDropdown: {
    left: 140,
    right: 0,
    width: 140,
  },
  dropdownScroll: {
    maxHeight: 240,
  },
  dropdownItem: {
    paddingHorizontal: appointmentTheme.spacing.md,
    paddingVertical: appointmentTheme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: appointmentTheme.colors.border,
  },
  dropdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dropdownLeftIcon: {
    fontSize: 14,
    marginRight: 8,
  },
  dropdownRightCheck: {
    fontSize: 14,
    marginLeft: 'auto',
    color: appointmentTheme.colors.primary,
    fontWeight: '700',
  },
  dropdownItemText: {
    fontSize: 14,
    fontWeight: '600',
  },
  calendarHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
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
  errorContainer: {
    backgroundColor: '#FEF2F2',
    padding: 12,
    borderRadius: 12,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    marginHorizontal: 8,
  },
  errorText: {
    fontSize: 14,
    color: '#B91C1C',
    textAlign: 'center',
    fontWeight: '600',
  },
  actionButtonsContainer: {
    marginTop: appointmentTheme.spacing.sm,
    marginBottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: appointmentTheme.spacing.sm,
    paddingHorizontal: 0,
    width: '100%',
  },
  backButton: {
    backgroundColor: appointmentTheme.colors.background.secondary,
    paddingVertical: appointmentTheme.spacing.md,
    paddingHorizontal: appointmentTheme.spacing.lg,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: appointmentTheme.colors.border,
    minHeight: 48,
    flex: 1,
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: appointmentTheme.colors.text.primary,
  },
  continueButton: {
    backgroundColor: appointmentTheme.colors.primary,
    paddingVertical: appointmentTheme.spacing.md,
    paddingHorizontal: appointmentTheme.spacing.xl,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    ...appointmentTheme.shadows.md,
    minHeight: 48,
    width: '80%',
  },
  continueButtonText: {
    fontSize: 16,
    fontWeight: '700',
  },
});