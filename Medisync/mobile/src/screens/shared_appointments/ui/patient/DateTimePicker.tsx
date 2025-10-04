import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, ScrollView, ToastAndroid, Platform, Alert } from 'react-native';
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
    
    const days = [];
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
      <View style={{ marginBottom: appointmentTheme.spacing.md }}>
        <View style={[commonStyles.row, commonStyles.alignCenter, commonStyles.justifyCenter, { marginBottom: appointmentTheme.spacing.sm }]}>
          <TouchableOpacity 
            onPress={toggleMonthDropdown} 
            style={[
              commonStyles.buttonSecondary,
              { marginRight: appointmentTheme.spacing.sm, paddingHorizontal: appointmentTheme.spacing.md }
            ]}
          >
            <Text style={[commonStyles.textPrimary, { fontWeight: '600' }]}>{monthLabel} ▼</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            onPress={toggleYearDropdown} 
            style={[commonStyles.buttonSecondary, { paddingHorizontal: appointmentTheme.spacing.md }]}
          >
            <Text style={[commonStyles.textPrimary, { fontWeight: '600' }]}>{currentMonth.getFullYear()} ▼</Text>
          </TouchableOpacity>
        </View>
        
        {showMonthDropdown && (
          <View style={{
            position: 'absolute',
            zIndex: 20,
            top: 46,
            left: appointmentTheme.spacing.lg,
            right: appointmentTheme.spacing.lg,
            borderWidth: 1,
            borderColor: appointmentTheme.colors.border,
            borderRadius: appointmentTheme.borderRadius.md,
            backgroundColor: appointmentTheme.colors.white,
            ...appointmentTheme.shadows.lg,
          }}>
            <ScrollView style={{ maxHeight: 220 }}>
              {MONTH_LABELS.map((m, idx) => (
                <TouchableOpacity 
                  key={m} 
                  onPress={() => setMonthIndex(idx)} 
                  style={[
                    { paddingHorizontal: appointmentTheme.spacing.md, paddingVertical: appointmentTheme.spacing.sm },
                    { backgroundColor: currentMonth.getMonth() === idx ? appointmentTheme.colors.primaryLight : appointmentTheme.colors.white }
                  ]}
                >
                  <Text style={commonStyles.textPrimary}>{m}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}
        
        {showYearDropdown && (
          <View style={{
            position: 'absolute',
            zIndex: 20,
            top: 46,
            left: 160,
            width: 140,
            borderWidth: 1,
            borderColor: appointmentTheme.colors.border,
            borderRadius: appointmentTheme.borderRadius.md,
            backgroundColor: appointmentTheme.colors.white,
            ...appointmentTheme.shadows.lg,
          }}>
            <ScrollView style={{ maxHeight: 180 }}>
              {years.map((y) => (
                <TouchableOpacity 
                  key={y} 
                  onPress={() => setYearValue(y)} 
                  style={[
                    { paddingHorizontal: appointmentTheme.spacing.md, paddingVertical: appointmentTheme.spacing.sm },
                    { backgroundColor: currentMonth.getFullYear() === y ? appointmentTheme.colors.primaryLight : appointmentTheme.colors.white }
                  ]}
                >
                  <Text style={commonStyles.textPrimary}>{y}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}
        
        <View style={[commonStyles.row, commonStyles.justifyBetween, { marginBottom: 6 }]}>
          {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(w => (
            <Text key={w} style={{ width: `${100/7}%`, textAlign: 'center', color: appointmentTheme.colors.text.secondary, fontSize: 12 }}>
              {w}
            </Text>
          ))}
        </View>
        
        <View style={[commonStyles.row, { flexWrap: 'wrap' }]}>
          {monthDays.map((d, idx) => {
            if (!d) return <View key={`sp-${idx}`} style={{ width: `${100/7}%`, height: 44 }} />;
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
                style={{ width: `${100/7}%`, height: 44, alignItems: 'center', justifyContent: 'center' }}
              >
                <View style={{ 
                  width: 36, 
                  height: 36, 
                  borderRadius: 18, 
                  backgroundColor: active ? appointmentTheme.colors.primary : (disabled ? appointmentTheme.colors.background.secondary : 'transparent'),
                  alignItems: 'center', 
                  justifyContent: 'center',
                }}>
                  <Text style={{ 
                    color: disabled ? appointmentTheme.colors.text.secondary : (active ? appointmentTheme.colors.white : appointmentTheme.colors.text.primary), 
                    fontWeight: '600',
                  }}>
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
    <View style={{ padding: appointmentTheme.spacing.lg }}>
      {renderDateSelectors()}

      {loading && (
        <View style={{ paddingVertical: appointmentTheme.spacing.lg }}>
          <ActivityIndicator color={appointmentTheme.colors.primary} />
        </View>
      )}

      {onContinue && (
        <View style={{ marginTop: appointmentTheme.spacing.lg }}>
          <TouchableOpacity
            onPress={onContinue}
            disabled={!canContinue}
            style={[
              commonStyles.buttonPrimary,
              { 
                backgroundColor: !canContinue ? appointmentTheme.colors.primaryLight : appointmentTheme.colors.primary,
                paddingVertical: appointmentTheme.spacing.md,
              }
            ]}
          >
            <Text style={commonStyles.buttonTextPrimary}>Continue</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

export default DateTimePicker;