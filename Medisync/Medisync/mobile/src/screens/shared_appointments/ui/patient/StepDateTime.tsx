import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, ScrollView, StyleSheet, Alert, Platform } from 'react-native';
import { useSelectDateTime } from '../../hooks/useSelectDateTime';
import { Doctor } from '../../types/appointment.types';
import { appointmentTheme } from '../../theme';

interface StepDateTimeProps {
  doctor: Doctor | null;
  date: string | null;
  onSelectDate: (date: string) => void;
  onSelectTime: (time: string) => void;
  onContinue?: () => void;
  canContinue?: boolean;
}

const StepDateTime: React.FC<StepDateTimeProps> = ({
  doctor,
  date,
  onSelectDate,
  onSelectTime,
  onContinue,
  canContinue
}) => {
  const { date: hookDate, setDate, loading, error, checkAvailability } = useSelectDateTime();
  const [selectedTime, setSelectedTime] = useState<string | null>(null);

  useEffect(() => {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    const isoToday = `${yyyy}-${mm}-${dd}`;

    if (doctor?.id) {
      checkAvailability(doctor.id, isoToday);
    }
  }, [doctor?.id, checkAvailability]);

  const handleDateSelect = (selectedDate: string) => {
    onSelectDate(selectedDate);
    setDate(selectedDate);
    setSelectedTime(null);
    if (doctor?.id) {
      checkAvailability(doctor.id, selectedDate);
    }
  };

  const handleTimeSelect = (time: string) => {
    setSelectedTime(time);
    onSelectTime(time);
  };

  const renderTimeSlots = () => {
    if (loading) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color={appointmentTheme.colors.primary} />
          <Text style={styles.loadingText}>Loading available times...</Text>
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      );
    }

    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>Date selected. You can proceed to confirmation.</Text>
      </View>
    );
  };

  const renderDatePicker = () => {
    const today = new Date();
    const dates = [];

    // Generate next 30 days
    for (let i = 0; i < 30; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      const dateStr = date.toISOString().split('T')[0];
      const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
      const dayNum = date.getDate();
      const monthName = date.toLocaleDateString('en-US', { month: 'short' });

      dates.push({
        date: dateStr,
        dayName,
        dayNum,
        monthName,
        isToday: i === 0,
      });
    }

    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.dateScroll}>
        {dates.map((dateInfo) => (
          <TouchableOpacity
            key={dateInfo.date}
            style={[
              styles.dateOption,
              date === dateInfo.date && styles.dateOptionSelected
            ]}
            onPress={() => handleDateSelect(dateInfo.date)}
          >
            <Text style={[
              styles.dateDayName,
              date === dateInfo.date && styles.dateDayNameSelected
            ]}>
              {dateInfo.dayName}
            </Text>
            <Text style={[
              styles.dateDayNum,
              date === dateInfo.date && styles.dateDayNumSelected
            ]}>
              {dateInfo.dayNum}
            </Text>
            <Text style={[
              styles.dateMonthName,
              date === dateInfo.date && styles.dateMonthNameSelected
            ]}>
              {dateInfo.monthName}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Select Date</Text>
        {renderDatePicker()}
      </View>

      {date && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Select Time</Text>
          {renderTimeSlots()}
        </View>
      )}

      {onContinue && canContinue && !error && !loading && (
        <TouchableOpacity
          style={styles.continueButton}
          onPress={onContinue}
        >
          <Text style={styles.continueButtonText}>Continue</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: appointmentTheme.colors.background.primary,
  },
  contentContainer: {
    padding: appointmentTheme.spacing.lg,
  },
  section: {
    marginBottom: appointmentTheme.spacing.xl,
  },
  sectionTitle: {
    fontSize: appointmentTheme.typography.h3.fontSize,
    fontWeight: appointmentTheme.typography.h3.fontWeight,
    color: appointmentTheme.colors.text.primary,
    marginBottom: appointmentTheme.spacing.md,
  },
  dateScroll: {
    marginBottom: appointmentTheme.spacing.md,
  },
  dateOption: {
    width: 80,
    height: 80,
    borderRadius: appointmentTheme.borderRadius.lg,
    backgroundColor: appointmentTheme.colors.background.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: appointmentTheme.spacing.md,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  dateOptionSelected: {
    backgroundColor: appointmentTheme.colors.primary,
    borderColor: appointmentTheme.colors.primary,
  },
  dateDayName: {
    fontSize: appointmentTheme.typography.caption.fontSize,
    color: appointmentTheme.colors.text.muted,
    marginBottom: appointmentTheme.spacing.xs,
  },
  dateDayNameSelected: {
    color: '#fff',
  },
  dateDayNum: {
    fontSize: appointmentTheme.typography.h2.fontSize,
    fontWeight: appointmentTheme.typography.h2.fontWeight,
    color: appointmentTheme.colors.text.primary,
    marginBottom: appointmentTheme.spacing.xs,
  },
  dateDayNumSelected: {
    color: '#fff',
  },
  dateMonthName: {
    fontSize: appointmentTheme.typography.caption.fontSize,
    color: appointmentTheme.colors.text.muted,
  },
  dateMonthNameSelected: {
    color: '#fff',
  },
  timeSlotsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  timeSlot: {
    backgroundColor: appointmentTheme.colors.background.secondary,
    borderRadius: appointmentTheme.borderRadius.md,
    paddingVertical: appointmentTheme.spacing.md,
    paddingHorizontal: appointmentTheme.spacing.lg,
    marginRight: appointmentTheme.spacing.md,
    marginBottom: appointmentTheme.spacing.md,
    borderWidth: 1,
    borderColor: appointmentTheme.colors.border,
  },
  timeSlotSelected: {
    backgroundColor: appointmentTheme.colors.primary,
    borderColor: appointmentTheme.colors.primary,
  },
  timeSlotText: {
    fontSize: appointmentTheme.typography.body.fontSize,
    color: appointmentTheme.colors.text.primary,
  },
  timeSlotTextSelected: {
    color: '#fff',
    fontWeight: appointmentTheme.typography.body.fontWeight,
  },
  loadingContainer: {
    alignItems: 'center',
    padding: appointmentTheme.spacing.lg,
  },
  loadingText: {
    marginTop: appointmentTheme.spacing.sm,
    fontSize: appointmentTheme.typography.body.fontSize,
    color: appointmentTheme.colors.text.muted,
  },
  errorContainer: {
    alignItems: 'center',
    padding: appointmentTheme.spacing.lg,
  },
  errorText: {
    fontSize: appointmentTheme.typography.body.fontSize,
    color: appointmentTheme.colors.status.error,
    textAlign: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    padding: appointmentTheme.spacing.lg,
  },
  emptyText: {
    fontSize: appointmentTheme.typography.body.fontSize,
    color: appointmentTheme.colors.text.muted,
    textAlign: 'center',
  },
  continueButton: {
    backgroundColor: appointmentTheme.colors.primary,
    paddingVertical: appointmentTheme.spacing.md,
    paddingHorizontal: appointmentTheme.spacing.lg,
    borderRadius: appointmentTheme.borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: appointmentTheme.spacing.lg,
  },
  continueButtonText: {
    color: '#fff',
    fontSize: appointmentTheme.typography.button.fontSize,
    fontWeight: appointmentTheme.typography.button.fontWeight,
  },
});

export default StepDateTime;
