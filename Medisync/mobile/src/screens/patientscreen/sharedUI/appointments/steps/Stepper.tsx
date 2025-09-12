import React from 'react';
import { View, Text } from 'react-native';

type Step = {
  key: string;
  label: string;
};

interface StepperProps {
  steps: Step[];
  current: number;
}

export const Stepper: React.FC<StepperProps> = ({ steps, current }) => {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
      {steps.map((step, index) => {
        const isActive = index === current;
        const isCompleted = index < current;
        return (
          <View key={step.key} style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: isCompleted ? '#22c55e' : isActive ? '#3b82f6' : '#e5e7eb',
                justifyContent: 'center',
                alignItems: 'center',
                shadowColor: '#000',
                shadowOpacity: 0.05,
                shadowRadius: 8,
                shadowOffset: { width: 0, height: 2 },
              }}
            >
              <Text style={{ color: isActive || isCompleted ? '#fff' : '#6b7280', fontWeight: '600' }}>{index + 1}</Text>
            </View>
            <Text style={{ marginLeft: 8, marginRight: 12, color: isActive ? '#111827' : '#6b7280', fontWeight: isActive ? '700' : '500' }}>
              {step.label}
            </Text>
            {index < steps.length - 1 && (
              <View style={{ height: 1, width: 24, backgroundColor: index < current ? '#22c55e' : '#e5e7eb' }} />
            )}
          </View>
        );
      })}
    </View>
  );
};


