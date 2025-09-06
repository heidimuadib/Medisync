import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Platform, Dimensions, KeyboardAvoidingView } from 'react-native';
import DoctorSelectionStep from './steps/DoctorSelectionStep';
import CalendarStep from './steps/CalendarStep';
import TimeSelectionStep from './steps/TimeSelectionStep';
import ConfirmationStep from './steps/ConfirmationStep';

type Doctor = { id: string; name: string; specialization: string };

type Props = {
  doctors: Doctor[];
  onBack: () => void;
  onConfirm: (data: { selectedDoctor: Doctor; date: Date; time: Date; reason: string }) => void;
};

export default function BookingScreen({ doctors, onBack, onConfirm }: Props) {
  const { width } = Dimensions.get('window');
  const isDesktop = Platform.OS === 'web' && width > 600;
  const isMobile = Platform.OS !== 'web' || width <= 600;  

  const [step, setStep] = useState<'doctor' | 'calendar' | 'time' | 'confirm'>('doctor');
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [date, setDate] = useState<Date>(new Date());
  const [time, setTime] = useState<Date>(new Date());
  const [reason, setReason] = useState('');

  const handleConfirmBooking = () => {
    if (selectedDoctor) {
      onConfirm({ selectedDoctor, date, time, reason });
    }
  };

  const handleDoctorSelect = (doctor: Doctor) => {
    setSelectedDoctor(doctor);
    setStep('calendar');
  };


  return (
    <KeyboardAvoidingView
      style={[styles.container, isDesktop && styles.desktopContainer]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Header with Back Button */}
      <View style={[styles.header, isDesktop && styles.desktopHeader]}>
        <TouchableOpacity 
          style={[styles.backButton, isDesktop && styles.desktopBackButton]}
          onPress={onBack}
        >
          <Text style={[styles.backButtonText, isDesktop && styles.desktopBackButtonText]}>←</Text>
        </TouchableOpacity>
        <Text style={[styles.title, isDesktop && styles.desktopTitle]}>
          Book New Appointment
        </Text>
        <View style={styles.placeholder} />
      </View>

      {/* Content */}
      <ScrollView 
        style={[styles.content, isDesktop && styles.desktopContent]}
        showsVerticalScrollIndicator={false}
      >
        {step === 'doctor' && (
          <DoctorSelectionStep
            doctors={doctors}
            onSelectDoctor={handleDoctorSelect}
          />
        )}
        {step === 'calendar' && (
          <CalendarStep
            selectedDate={date}
            onDateSelect={setDate}
          />
        )}
        {step === 'time' && (
          <TimeSelectionStep
            selectedTime={time}
            onTimeSelect={setTime}
          />
        )}
        {step === 'confirm' && selectedDoctor && (
          <ConfirmationStep
            selectedDoctor={selectedDoctor}
            selectedDate={date}
            selectedTime={time}
            reason={reason}
            onReasonChange={setReason}
          />
        )}
      </ScrollView>

      {/* Bottom Actions */}
      <View style={[styles.actions, isDesktop && styles.desktopActions]}>
        {step !== 'doctor' && (
          <TouchableOpacity 
            style={[styles.actionButton, styles.secondaryButton, isDesktop && styles.desktopActionButton]} 
            onPress={() => {
              if (step === 'calendar') setStep('doctor');
              else if (step === 'time') setStep('calendar');
              else if (step === 'confirm') setStep('time');
            }}
          >
            <Text style={[styles.secondaryButtonText, isDesktop && styles.desktopButtonText]}>← Back</Text>
          </TouchableOpacity>
        )}
        
        {step === 'calendar' && (
          <TouchableOpacity 
            style={[styles.actionButton, styles.primaryButton, styles.fullWidthButton, isDesktop && styles.desktopActionButton]} 
            onPress={() => setStep('time')}
          >
            <Text style={[styles.primaryButtonText, isDesktop && styles.desktopButtonText]}>Continue →</Text>
          </TouchableOpacity>
        )}
        
        {step === 'time' && (
          <TouchableOpacity 
            style={[styles.actionButton, styles.primaryButton, styles.fullWidthButton, isDesktop && styles.desktopActionButton]} 
            onPress={() => setStep('confirm')}
          >
            <Text style={[styles.primaryButtonText, isDesktop && styles.desktopButtonText]}>Continue →</Text>
          </TouchableOpacity>
        )}
        
        {step === 'confirm' && (
          <TouchableOpacity 
            style={[styles.actionButton, styles.primaryButton, styles.fullWidthButton, isDesktop && styles.desktopActionButton]} 
            onPress={handleConfirmBooking}
          >
            <Text style={[styles.primaryButtonText, isDesktop && styles.desktopButtonText]}>✅ Confirm Booking</Text>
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
