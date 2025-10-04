import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Stepper, DoctorPicker, DateTimePicker, BookingSuccessPopup } from '../shared';
import { ConfirmBooking } from './ConfirmBooking';
import { useBookingStepper, useConfirmBooking } from '../../hooks';
import { appointmentTheme } from '../../theme';

type Props = { 
  onViewDoctor?: (doctor: any) => void; 
  onSuccess?: (appointment?: any) => void;
};

export const BookingFlow: React.FC<Props> = ({ onViewDoctor, onSuccess }) => {
  const { 
    state, 
    goTo, 
    next, 
    back, 
    setDoctor, 
    setDate, 
    setReason, 
    canProceed 
  } = useBookingStepper();
  
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);
  const { submitting, submit } = useConfirmBooking(
    () => state,
    () => {
      setShowSuccessPopup(true);
      if (onSuccess) {
        onSuccess();
      }
    }
  );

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
    { key: 'datetime', label: 'Date & Time' },
    { key: 'confirm', label: 'Confirm' }
  ];

  return (
    <View style={{ flex: 1, backgroundColor: appointmentTheme.colors.background.primary }}>
      {/* Modern Stepper Container */}
      <Stepper steps={steps} current={stepIndex} />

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
          />
        )}
      </View>

      <BookingSuccessPopup 
        visible={showSuccessPopup}
        onClose={() => setShowSuccessPopup(false)}
      />
    </View>
  );
};

export default BookingFlow;