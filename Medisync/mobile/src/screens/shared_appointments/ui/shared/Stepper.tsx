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
  
  // Modern compact sizes
  const circleSize = isVerySmallScreen ? 24 : isSmallScreen ? 28 : 30;
  const fontSize = isVerySmallScreen ? 9 : isSmallScreen ? 10 : 11;
  const labelFontSize = isVerySmallScreen ? 8 : isSmallScreen ? 9 : 10;
  const padding = isSmallScreen ? appointmentTheme.spacing.xs : appointmentTheme.spacing.sm;
  const marginHorizontal = isSmallScreen ? appointmentTheme.spacing.xs : appointmentTheme.spacing.sm;

  return (
    <View style={{
      backgroundColor: appointmentTheme.colors.white,
      borderRadius: 12,
      padding: padding,
      marginHorizontal: marginHorizontal,
      marginVertical: appointmentTheme.spacing.xs,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 4,
      elevation: 2,
      borderWidth: 1,
      borderColor: '#E5E7EB',
    }}>
      {/* Modern Progress Bar */}
      <View style={{
        height: 2,
        backgroundColor: '#F3F4F6',
        borderRadius: 1,
        marginBottom: isSmallScreen ? appointmentTheme.spacing.xs : appointmentTheme.spacing.sm,
        overflow: 'hidden',
      }}>
        <View style={{
          height: '100%',
          width: `${((current + 1) / steps.length) * 100}%`,
          backgroundColor: appointmentTheme.colors.primary,
          borderRadius: 1,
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
              {/* Modern Step Circle */}
              <View
                style={[
                  {
                    width: circleSize,
                    height: circleSize,
                    borderRadius: circleSize / 2,
                    backgroundColor: isCompleted 
                      ? '#10B981' 
                      : isActive 
                      ? appointmentTheme.colors.primary 
                      : '#F3F4F6',
                    justifyContent: 'center',
                    alignItems: 'center',
                    borderWidth: isCompleted || isActive ? 2 : 1,
                    borderColor: isCompleted 
                      ? '#10B981' 
                      : isActive 
                      ? appointmentTheme.colors.primary 
                      : '#D1D5DB',
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 1 },
                    shadowOpacity: 0.1,
                    shadowRadius: 2,
                    elevation: 1,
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
              
              {/* Modern Step Label */}
              <Text style={{ 
                marginTop: 3,
                color: isActive 
                  ? appointmentTheme.colors.primary 
                  : isCompleted 
                  ? '#10B981' 
                  : '#6B7280', 
                fontWeight: isActive ? '600' : '500',
                fontSize: labelFontSize,
                textAlign: 'center' as const,
                maxWidth: isVerySmallScreen ? 60 : undefined,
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
