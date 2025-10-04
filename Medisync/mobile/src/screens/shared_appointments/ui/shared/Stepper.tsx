import React from 'react';
import { View, Text } from 'react-native';
import { appointmentTheme, commonStyles } from '../../theme';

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
    <View style={[commonStyles.row, commonStyles.alignCenter, { marginBottom: appointmentTheme.spacing.lg }]}>
      {steps.map((step, index) => {
        const isActive = index === current;
        const isCompleted = index < current;
        return (
          <View key={step.key} style={[commonStyles.row, commonStyles.alignCenter]}>
            <View
              style={[
                {
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  backgroundColor: isCompleted 
                    ? appointmentTheme.colors.success 
                    : isActive 
                    ? appointmentTheme.colors.primary 
                    : appointmentTheme.colors.border,
                  justifyContent: 'center',
                  alignItems: 'center',
                  ...appointmentTheme.shadows.sm,
                }
              ]}
            >
              <Text style={{ 
                color: isActive || isCompleted ? appointmentTheme.colors.text.inverse : appointmentTheme.colors.text.secondary, 
                fontWeight: '600' 
              }}>
                {index + 1}
              </Text>
            </View>
            <Text style={{ 
              marginLeft: appointmentTheme.spacing.sm, 
              marginRight: appointmentTheme.spacing.md, 
              color: isActive ? appointmentTheme.colors.text.primary : appointmentTheme.colors.text.secondary, 
              fontWeight: isActive ? '700' : '500' 
            }}>
              {step.label}
            </Text>
            {index < steps.length - 1 && (
              <View style={{ 
                height: 1, 
                width: 24, 
                backgroundColor: index < current ? appointmentTheme.colors.success : appointmentTheme.colors.border 
              }} />
            )}
          </View>
        );
      })}
    </View>
  );
};
