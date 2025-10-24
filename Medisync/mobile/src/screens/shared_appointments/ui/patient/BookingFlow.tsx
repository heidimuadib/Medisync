import React, { useMemo, useState } from 'react';
import { View, TextInput, Text } from 'react-native';
import { Stepper, DoctorPicker, DateTimePicker } from '../shared';
import { ConfirmBooking } from './ConfirmBooking';
import { useBookingStepper, useConfirmBooking, useSelectDoctor } from '../../hooks';
import { useAppointmentContext } from '../../context';
import { appointmentTheme, commonStyles } from '../../theme';
import { useToast } from '../../../../context/ToastContext';

type Props = { 
  onViewDoctor?: (doctor: any) => void; 
  onSuccess?: (appointment?: any) => void;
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
  initialPatientInfo,
  selectedPatient,
  mode = 'patient',
  appointmentTarget,
  primaryPatientInfo,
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
    primaryPatientInfo
  );

  // Doctor search functionality
  const { doctors, loading, error, refresh, searchDoctors, searchQuery, setSearchQuery } = useSelectDoctor();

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

  return (
    <View style={{ flex: 1, backgroundColor: appointmentTheme.colors.background.primary }}>
      {/* Modern Stepper Container */}
      <Stepper steps={steps} current={stepIndex} />

      {/* Doctor Search Bar - Fixed below stepper */}
      {state.currentStep === 'doctor' && (
        <View style={{
          backgroundColor: appointmentTheme.colors.white,
          borderRadius: appointmentTheme.borderRadius.xl,
          padding: appointmentTheme.spacing.md,
          marginHorizontal: appointmentTheme.spacing.sm,
          marginVertical: appointmentTheme.spacing.xs,
          borderWidth: 1,
          borderColor: appointmentTheme.colors.border,
        }}>
          <TextInput
            value={searchQuery}
            onChangeText={(text) => {
              setSearchQuery(text);
              searchDoctors(text);
            }}
            placeholder="🔍 Search doctors by name or specialization..."
            style={[
              commonStyles.input,
              {
                backgroundColor: appointmentTheme.colors.background.primary,
                borderColor: appointmentTheme.colors.border,
                paddingHorizontal: appointmentTheme.spacing.md,
                paddingVertical: appointmentTheme.spacing.sm,
                borderRadius: appointmentTheme.borderRadius.md,
                fontSize: 14,
                fontWeight: '500',
              }
            ]}
            placeholderTextColor={appointmentTheme.colors.text.secondary}
          />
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
            canContinue={!!state.selectedDate}
          />
        )}

        {state.currentStep === 'confirm' && (
          <ConfirmBooking 
            doctor={state.selectedDoctor} 
            date={state.selectedDate} 
            reason={state.reasonForVisit || ''}
            onReasonChange={setReason}
            onConfirm={submit} 
            loading={submitting}
            error={bookingError}
          />
        )}
      </View>
    </View>
  );
};

export default BookingFlow;