import React from 'react';
import { View, Text, useWindowDimensions } from 'react-native';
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
  const { width } = useWindowDimensions();
  const isSmallScreen = width < 400;
  const isVerySmallScreen = width < 350;
  
  // Adjust sizes based on screen width
  const circleSize = isVerySmallScreen ? 28 : isSmallScreen ? 32 : 36;
  const fontSize = isVerySmallScreen ? 10 : isSmallScreen ? 12 : 14;
  const labelFontSize = isVerySmallScreen ? 9 : isSmallScreen ? 10 : 11;
  const padding = isSmallScreen ? appointmentTheme.spacing.sm : appointmentTheme.spacing.md;
  const marginHorizontal = isSmallScreen ? appointmentTheme.spacing.xs : appointmentTheme.spacing.sm;

  return (
    <View style={{
      backgroundColor: appointmentTheme.colors.white,
      borderRadius: appointmentTheme.borderRadius.xl,
      padding: padding,
      marginHorizontal: marginHorizontal,
      marginVertical: appointmentTheme.spacing.xs,
      ...appointmentTheme.shadows.lg,
      borderWidth: 1,
      borderColor: appointmentTheme.colors.border,
    }}>
      {/* Progress Bar */}
      <View style={{
        height: 3,
        backgroundColor: appointmentTheme.colors.background.secondary,
        borderRadius: 2,
        marginBottom: isSmallScreen ? appointmentTheme.spacing.sm : appointmentTheme.spacing.md,
        overflow: 'hidden',
      }}>
        <View style={{
          height: '100%',
          width: `${((current + 1) / steps.length) * 100}%`,
          backgroundColor: appointmentTheme.colors.primary,
          borderRadius: 2,
        }} />
      </View>

      {/* Steps Row - Responsive Layout */}
      <View style={[
        commonStyles.row, 
        commonStyles.justifyBetween, 
        commonStyles.alignCenter,
        { flexWrap: isVerySmallScreen ? 'wrap' as const : 'nowrap' as const }
      ]}>
        {steps.map((step, index) => {
          const isActive = index === current;
          const isCompleted = index < current;
          
          return (
            <View key={step.key} style={[
              commonStyles.alignCenter,
              { 
                flex: isVerySmallScreen ? 0 : 1,
                minWidth: isVerySmallScreen ? '30%' : 0,
                justifyContent: 'center',
                alignItems: 'center',
                marginBottom: isVerySmallScreen ? appointmentTheme.spacing.sm : 0,
              }
            ]}>
              {/* Step Circle */}
              <View
                style={[
                  {
                    width: circleSize,
                    height: circleSize,
                    borderRadius: circleSize / 2,
                    backgroundColor: isCompleted 
                      ? appointmentTheme.colors.success 
                      : isActive 
                      ? appointmentTheme.colors.primary 
                      : appointmentTheme.colors.background.secondary,
                    justifyContent: 'center',
                    alignItems: 'center',
                    borderWidth: 2,
                    borderColor: isCompleted 
                      ? appointmentTheme.colors.success 
                      : isActive 
                      ? appointmentTheme.colors.primary 
                      : appointmentTheme.colors.border,
                    ...appointmentTheme.shadows.md,
                  }
                ]}
              >
                {isCompleted ? (
                  <Text style={{ 
                    color: appointmentTheme.colors.white, 
                    fontWeight: '700',
                    fontSize: fontSize,
                  }}>
                    ✓
                  </Text>
                ) : (
                  <Text style={{ 
                    color: isActive ? appointmentTheme.colors.white : appointmentTheme.colors.text.secondary, 
                    fontWeight: '700',
                    fontSize: fontSize,
                  }}>
                    {index + 1}
                  </Text>
                )}
              </View>
              
              {/* Step Label */}
              <Text style={{ 
                marginTop: 2,
                color: isActive 
                  ? appointmentTheme.colors.primary 
                  : isCompleted 
                  ? appointmentTheme.colors.success 
                  : appointmentTheme.colors.text.secondary, 
                fontWeight: isActive ? '700' : '500',
                fontSize: labelFontSize,
                textAlign: 'center' as const,
                maxWidth: isVerySmallScreen ? 70 : undefined,
                flexShrink: 1,
              }}>
                {step.label}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
};
