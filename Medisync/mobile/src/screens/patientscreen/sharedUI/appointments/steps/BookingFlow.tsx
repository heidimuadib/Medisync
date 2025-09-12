  import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Stepper } from './Stepper';
import { StepDoctor } from './StepDoctor';
import { StepDateTime } from './StepDateTime';
import { StepConfirm } from './StepConfirm';
import { BookingSuccessPopup } from '../BookingSuccessPopup';
import { useBookingStepper } from '../../../sharedlogic/appointments/steps';
import { useConfirmBooking } from '../../../sharedlogic/appointments/steps';

type Props = { onViewDoctor?: (doctor: any) => void; onSuccess?: (appointment?: any) => void };

export const BookingFlow: React.FC<Props> = ({ onViewDoctor, onSuccess }) => {
  const { state, goTo, next, back, setDoctor, setDate, setTime, setReason, canProceed } = useBookingStepper();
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
    <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        <Stepper steps={steps} current={stepIndex} />
      </View>

      {state.currentStep === 'doctor' && (
        <StepDoctor
          selectedDoctor={state.selectedDoctor}
          onSelect={(d) => { setDoctor(d);
            next();
          }}
          onViewDoctor={onViewDoctor}
        />
      )}

      {state.currentStep === 'datetime' && (
        <StepDateTime
          doctor={state.selectedDoctor}
          date={state.selectedDate}
          onSelectDate={setDate}
          onSelectTime={(t) => { setTime(t); }}
          onContinue={() => next()}
          canContinue={!!state.selectedDate && !!state.selectedTime}
        />
      )}

      {state.currentStep === 'confirm' && (
        <StepConfirm 
          doctor={state.selectedDoctor} 
          date={state.selectedDate} 
          time={state.selectedTime}
          reason={state.reasonForVisit || ''}
          onReasonChange={setReason}
          onConfirm={submit} 
          loading={submitting} 
        />
      )}

      <BookingSuccessPopup 
        visible={showSuccessPopup}
        onClose={() => setShowSuccessPopup(false)}
      />

      {/* Bottom bar removed per request; rely on header back and tap-to-advance interactions */}
    </View>
  );
};


