import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Platform, Dimensions, KeyboardAvoidingView } from 'react-native';
import DoctorSelectionStep from './steps/DoctorSelectionStep';
import DateTimeStep from './steps/DateTimeStep';
import ConfirmationStep from './steps/ConfirmationStep';
import MultiStepStepper from './MultiStepStepper';
import { useBookingLogic } from '../../../sharedlogic/appointments/useBookingLogic';
// Backend availability endpoint for patients is not available yet.
// We'll use local slot generation until the API is provided.

type Doctor = { id: string; name: string; specialization: string };

type Props = {
  doctors: Doctor[];
  onBack: () => void;
  onConfirm: () => void;
};

export default function BookingScreen({
  doctors,
  onBack,
  onConfirm
}: Props) {
  const { width } = Dimensions.get('window');
  const isDesktop = Platform.OS === 'web' && width > 600;

  const {
    bookingStep,
    selectedDoctor,
    selectedDate,
    selectedTime,
    reason,
    isLoading,
    handleDoctorSelect,
    handleDateSelect,
    handleTimeSelect,
    handleNext,
    handleBack,
    handleConfirmBooking,
    resetBooking,
    canProceedToNext,
    getCompletedSteps,
    setReason
  } = useBookingLogic({
    onBookingComplete: onConfirm,
    onBookingError: (error: string) => console.error('Booking error:', error)
  });

  // Dynamic availability for selected doctor/date
  const [availableTimes, setAvailableTimes] = useState<string[]>([]);
  const generateDefaultSlots = useMemo(() => {
    const slots: string[] = [];
    for (let h = 9; h < 12; h++) slots.push(`${h.toString().padStart(2, '0')}:00`, `${h.toString().padStart(2, '0')}:30`);
    for (let h = 13; h < 17; h++) slots.push(`${h.toString().padStart(2, '0')}:00`, `${h.toString().padStart(2, '0')}:30`);
    return slots;
  }, []);

  useEffect(() => {
    if (!selectedDoctor?.id || !selectedDate) {
      setAvailableTimes([]);
      return;
    }
    // Until server availability is implemented, rely on locally generated slots
    setAvailableTimes(generateDefaultSlots);
  }, [selectedDoctor?.id, selectedDate, generateDefaultSlots]);

  return (
    <KeyboardAvoidingView
      style={[styles.container, isDesktop && styles.desktopContainer]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Header with Back Button */}
      <View style={[styles.header, isDesktop && styles.desktopHeader]}>
        <TouchableOpacity 
          style={[styles.backButton, isDesktop && styles.desktopBackButton]}
          onPress={() => {
            if (bookingStep === 'doctor') onBack();
            else handleBack();
          }}
        >
          <Text style={[styles.backButtonText, isDesktop && styles.desktopBackButtonText]}>←</Text>
        </TouchableOpacity>
        <Text style={[styles.title, isDesktop && styles.desktopTitle]}>
          Book New Appointment
        </Text>
        <View style={styles.placeholder} />
      </View>

      {/* Multi-Step Stepper */}
      <MultiStepStepper
        currentStep={bookingStep}
        onStepPress={(step: 'doctor' | 'datetime' | 'confirm') => {
          const stepOrder: Record<'doctor' | 'datetime' | 'confirm', number> = { doctor: 1, datetime: 2, confirm: 3 };
          const currentStepOrder = stepOrder[bookingStep];
          const targetStepOrder = stepOrder[step];
          
          if (targetStepOrder <= currentStepOrder) {
            if (step === 'doctor') handleBack();
            else if (step === 'datetime' && selectedDoctor) handleNext();
            else if (step === 'confirm' && canProceedToNext()) handleNext();
          }
        }}
        completedSteps={getCompletedSteps()}
        selectedDoctor={selectedDoctor}
        selectedDate={selectedDate ? selectedDate.toISOString().split('T')[0] : ''}
        selectedTime={selectedTime || ''}
      />

      {/* Content */}
      <ScrollView 
        style={[styles.content, isDesktop && styles.desktopContent]}
        showsVerticalScrollIndicator={false}
      >
        {bookingStep === 'doctor' && (
          <DoctorSelectionStep
            doctors={doctors}
            onSelectDoctor={handleDoctorSelect}
          />
        )}
        {bookingStep === 'datetime' && (
          <DateTimeStep
            selectedDate={selectedDate}
            selectedTime={selectedTime}
            onDateSelect={handleDateSelect}
            onTimeSelect={handleTimeSelect}
            onNext={handleNext}
            availableTimes={() => availableTimes}
          />
        )}
        {bookingStep === 'confirm' && selectedDoctor && selectedDate && selectedTime && (
          <ConfirmationStep
            selectedDoctor={selectedDoctor}
            selectedDate={selectedDate}
            selectedTime={new Date(`${selectedDate.toISOString().split('T')[0]}T${selectedTime}:00`)}
            reason={reason}
            onReasonChange={setReason}
          />
        )}
      </ScrollView>


      {/* Bottom Actions */}
      <View style={[styles.actions, isDesktop && styles.desktopActions]}>
        {/* Only show confirm button on confirm step */}
        {bookingStep === 'confirm' && (
          <TouchableOpacity 
            style={[
              styles.actionButton, 
              styles.primaryButton, 
              styles.fullWidthButton, 
              isDesktop && styles.desktopActionButton,
              isLoading && styles.loadingButton
            ]} 
            onPress={handleConfirmBooking}
            disabled={isLoading}
          >
            <Text style={[styles.primaryButtonText, isDesktop && styles.desktopButtonText]}>
              {isLoading ? '⏳ Booking...' : '✅ Confirm Booking'}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  // Mobile styles
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e1e8ed',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f8f9fa',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  backButtonText: {
    fontSize: 20,
    color: '#2c3e50',
    fontWeight: '600',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2c3e50',
    flex: 1,
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 20,
    gap: 16,
    borderTopWidth: 1,
    borderTopColor: '#e1e8ed',
    backgroundColor: '#fff',
  },
  actionButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
  },
  fullWidthButton: {
    flex: 1,
  },
  primaryButton: {
    backgroundColor: '#3498db',
  },
  secondaryButton: {
    backgroundColor: '#95a5a6',
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  loadingButton: {
    opacity: 0.7,
  },

  // Desktop styles
  desktopContainer: {
    padding: 0,
  },
  desktopHeader: {
    padding: 24,
  },
  desktopBackButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginRight: 20,
  },
  desktopBackButtonText: {
    fontSize: 22,
  },
  desktopTitle: {
    fontSize: 24,
  },
  desktopContent: {
    padding: 24,
  },
  desktopActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 32,
    gap: 20,
    borderTopWidth: 0,
    padding: 24,
  },
  desktopActionButton: {
    flex: 1,
    paddingVertical: 18,
    borderRadius: 12,
  },
  desktopButtonText: {
    fontSize: 16,
  },
});
