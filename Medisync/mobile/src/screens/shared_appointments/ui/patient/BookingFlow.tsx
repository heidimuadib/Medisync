import React, { useMemo, useState, useCallback, useEffect } from 'react';
import { View, TextInput, Text, TouchableOpacity } from 'react-native';
import { Stepper, DoctorPicker, DateTimePicker } from '../shared';
import { ConfirmBooking } from './ConfirmBooking';
import { useBookingStepper, useConfirmBooking, useSelectDoctor } from '../../hooks';
import { useAppointmentContext } from '../../context';
import { appointmentTheme, commonStyles } from '../../theme';
import { useToast } from '../../../../context/ToastContext';

const isWeb = typeof window !== 'undefined' && typeof document !== 'undefined';

type Props = { 
  onViewDoctor?: (doctor: any) => void; 
  onSuccess?: (appointment?: any) => void;
  onBack?: () => void;
  setNativeBackHelper?: (api: { getCurrentStep: () => string, goBackStep: () => void }) => void;
  initialPatientInfo?: { 
    email?: string; 
    firstName?: string; 
    middleName?: string;
    lastName?: string; 
    phone?: string; 
    address?: string; 
    gender?: string;
    dateOfBirth?: string;
  };
  selectedPatient?: {
    id: string;
    first_name: string;
    middle_name?: string;
    last_name: string;
    relationship_to_user: string;
    date_of_birth?: string;
    gender?: string;
  };
  mode?: 'staff' | 'patient';
  appointmentTarget?: 'SELF' | 'DEPENDENT';
  primaryPatientInfo?: {
    firstName?: string;
    middleName?: string;
    lastName?: string;
    phone?: string;
    gender?: string;
    dateOfBirth?: string;
    address?: string;
  };
};

export const BookingFlow: React.FC<Props> = ({
  onViewDoctor,
  onSuccess,
  onBack,
  initialPatientInfo,
  selectedPatient,
  mode = 'patient',
  appointmentTarget,
  primaryPatientInfo,
  setNativeBackHelper,
}) => {
  const initialState = initialPatientInfo
    ? { initialPatientInfo }
    : undefined;
  const { 
    state, 
    goTo, 
    next, 
    back, 
    setDoctor, 
    setDate, 
    setReason, 
    setSelectedPatientId,
    canProceed 
  } = useBookingStepper(initialState);

  // Set the selected patient ID when component mounts
  React.useEffect(() => {
    if (selectedPatient?.id) {
      setSelectedPatientId(selectedPatient.id);
    }
  }, [selectedPatient, setSelectedPatientId]);
  
  const { addAppointment } = useAppointmentContext();
  const { showToast } = useToast();
  
  // Booking logic
  const { submitting, error: bookingError, submit } = useConfirmBooking(
    () => ({ ...state, ...initialPatientInfo }),
    () => {
      showToast('Appointment booked successfully!', 'success');
      if (onSuccess) {
        onSuccess();
      }
    },
    (optimisticAppointment) => {
      addAppointment(optimisticAppointment);
    },
    appointmentTarget,
    primaryPatientInfo,
    (errorMessage) => {
      showToast(errorMessage, 'error');
    }
  );

  // Doctor search functionality
  const { doctors, loading, error, refresh, searchDoctors, searchQuery, setSearchQuery } = useSelectDoctor();

  const handleBack = useCallback(() => {
    
    if (state.currentStep === 'doctor') {
      // If we're on the first step, call the onBack prop to close the modal
      if (onBack) {
        onBack();
      }
    } else {
      // Otherwise, navigate to the previous step
      back();
    }
  }, [state.currentStep, onBack, back]);

  React.useEffect(() => {
    if (typeof setNativeBackHelper === 'function') {
      setNativeBackHelper({
        getCurrentStep: () => state.currentStep,
        goBackStep: () => {
          if (state.currentStep !== 'doctor') back();
        },
      });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.currentStep, back]);

  const stepIndex = useMemo(() => {
    switch (state.currentStep) {
      case 'doctor': return 0;
      case 'datetime': return 1;
      case 'confirm': return 2;
      default: return 0;
    }
  }, [state.currentStep]);

  const steps = [
    { key: 'doctor', label: 'Doctor' },
    { key: 'datetime', label: 'Select Date' },
    { key: 'confirm', label: 'Confirm' }
  ];

  const handleConfirmBooking = async () => {
    try {
      await submit(); // Or your actual async booking
    } catch (err) {
      let msg = '';
      if (err && typeof err === 'object' && 'message' in err) {
        msg = (err as any).message;
      } else {
        msg = (typeof err === 'string' ? err : 'Booking failed');
      }
      showToast(msg, 'error');
      // Optionally: setError(msg)
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: appointmentTheme.colors.background.primary }}>
      {/* BookingFlow.tsx, inside return, immediately before Stepper: */}
      {state.currentStep === 'doctor' && onBack && isWeb && (
        <View style={{
          backgroundColor: '#fff',
          flexDirection: 'row',
          alignItems: 'center',
          paddingTop: 8,
          paddingBottom: 0,
          borderBottomWidth: 1,
          borderBottomColor: '#e5e7eb',
          zIndex: 101,
        }}>
          <TouchableOpacity
            onPress={onBack}
            style={{ paddingVertical: 10, paddingHorizontal: 12 }}
          >
            <Text style={{ fontSize: 18, fontWeight: '600', color: '#2563EB' }}>← Back</Text>
          </TouchableOpacity>
        </View>
      )}
      {/* Modern Stepper Container */}
      <Stepper steps={steps} current={stepIndex} />

      {/* Modern Doctor Search Bar */}
      {state.currentStep === 'doctor' && (
        <View style={{
          backgroundColor: appointmentTheme.colors.white,
          borderRadius: 16,
          padding: appointmentTheme.spacing.md,
          marginHorizontal: appointmentTheme.spacing.sm,
          marginVertical: appointmentTheme.spacing.xs,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.08,
          shadowRadius: 4,
          elevation: 2,
          borderWidth: 1,
          borderColor: '#E5E7EB',
        }}>
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: '#F8FAFC',
            borderRadius: 12,
            paddingHorizontal: appointmentTheme.spacing.md,
            paddingVertical: appointmentTheme.spacing.sm,
            borderWidth: 1,
            borderColor: '#E2E8F0',
          }}>
            <Text style={{ fontSize: 16, marginRight: appointmentTheme.spacing.sm }}>🔍</Text>
            <TextInput
              value={searchQuery}
              onChangeText={(text) => {
                setSearchQuery(text);
                searchDoctors(text);
              }}
              placeholder="Search doctors by name or specialization..."
              style={{
                flex: 1,
                fontSize: 14,
                fontWeight: '500',
                color: '#1F2937',
                paddingVertical: 0,
              }}
              placeholderTextColor="#9CA3AF"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                onPress={() => {
                  setSearchQuery('');
                  searchDoctors('');
                }}
                style={{
                  padding: 4,
                  borderRadius: 6,
                  backgroundColor: '#E5E7EB',
                }}
              >
                <Text style={{ fontSize: 12, color: '#6B7280' }}>✕</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {/* Content Area */}
      <View style={{ flex: 1 }}>
        {state.currentStep === 'doctor' && (
          <DoctorPicker
            selectedDoctor={state.selectedDoctor}
            onSelect={(d) => { 
              setDoctor(d);
              next();
            }}
            onViewDoctor={onViewDoctor}
            doctors={doctors}
            loading={loading}
            error={error}
            refresh={refresh}
          />
        )}

        {state.currentStep === 'datetime' && (
          <DateTimePicker
            doctor={state.selectedDoctor}
            date={state.selectedDate}
            onSelectDate={setDate}
            onContinue={() => next()}
            onBack={handleBack}
            canContinue={!!state.selectedDate}
          />
        )}

        {state.currentStep === 'confirm' && (
          <ConfirmBooking 
            doctor={state.selectedDoctor} 
            date={state.selectedDate} 
            reason={state.reasonForVisit || ''}
            onReasonChange={setReason}
            onConfirm={handleConfirmBooking} 
            onBack={handleBack}
            loading={submitting}
            error={bookingError}
            selectedPatient={selectedPatient}
            appointmentTarget={appointmentTarget}
          />
        )}
      </View>
    </View>
  );
};

export default BookingFlow;