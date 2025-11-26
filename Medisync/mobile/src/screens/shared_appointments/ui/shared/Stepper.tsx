import React, { useEffect, useRef } from 'react';
import { View, Text, useWindowDimensions, Animated, Platform } from 'react-native';
import { appointmentTheme, commonStyles } from '../../theme';
import { CheckCircle2 } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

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
  
  // Animated progress bar
  const progressAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  
  useEffect(() => {
    // Animate progress bar
    Animated.spring(progressAnim, {
      toValue: ((current + 1) / steps.length) * 100,
      useNativeDriver: false,
      tension: 40,
      friction: 8,
    }).start();
    
    // Pulse animation for active step
    const pulseAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    );
    
    pulseAnimation.start();
    
    // Cleanup animation on unmount
    return () => {
      pulseAnimation.stop();
    };
  }, [current, progressAnim, pulseAnim]);
  
  // Modern compact sizes
  const circleSize = isVerySmallScreen ? 24 : isSmallScreen ? 28 : 30;
  const fontSize = isVerySmallScreen ? 9 : isSmallScreen ? 10 : 11;
  const labelFontSize = isVerySmallScreen ? 8 : isSmallScreen ? 9 : 10;
  const padding = isSmallScreen ? appointmentTheme.spacing.xs : appointmentTheme.spacing.sm;
  const marginHorizontal = isSmallScreen ? appointmentTheme.spacing.xs : appointmentTheme.spacing.sm;

  return (
    <View style={{
      backgroundColor: appointmentTheme.colors.white,
      borderRadius: 16,
      padding: padding + 4,
      marginHorizontal: marginHorizontal,
      marginVertical: appointmentTheme.spacing.sm,
      shadowColor: '#3B82F6',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.12,
      shadowRadius: 8,
      elevation: 4,
      borderWidth: 1,
      borderColor: '#E0E7FF',
      overflow: 'hidden',
    }}>
      {/* Animated Modern Progress Bar */}
      <View style={{
        height: 4,
        backgroundColor: '#F3F4F6',
        borderRadius: 2,
        marginBottom: isSmallScreen ? appointmentTheme.spacing.sm : appointmentTheme.spacing.md,
        overflow: 'hidden',
      }}>
        <Animated.View style={{
          height: '100%',
          width: progressAnim.interpolate({
            inputRange: [0, 100],
            outputRange: ['0%', '100%'],
          }),
        }}>
          <LinearGradient
            colors={['#3B82F6', '#2563EB', '#1D4ED8']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={{ height: '100%', borderRadius: 2 }}
          />
        </Animated.View>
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
              {/* Modern Animated Step Circle */}
              <Animated.View
                style={[
                  {
                    width: circleSize,
                    height: circleSize,
                    borderRadius: circleSize / 2,
                    justifyContent: 'center',
                    alignItems: 'center',
                    transform: isActive ? [{ scale: pulseAnim }] : [],
                  }
                ]}
              >
                {isCompleted ? (
                  <View style={{
                    width: circleSize,
                    height: circleSize,
                    borderRadius: circleSize / 2,
                    backgroundColor: '#10B981',
                    justifyContent: 'center',
                    alignItems: 'center',
                    shadowColor: '#10B981',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.3,
                    shadowRadius: 4,
                    elevation: 3,
                  }}>
                    <CheckCircle2 size={fontSize + 4} {...({ color: '#FFFFFF', strokeWidth: 3 } as any)} />
                  </View>
                ) : isActive ? (
                  <LinearGradient
                    colors={['#3B82F6', '#2563EB']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={{
                      width: circleSize,
                      height: circleSize,
                      borderRadius: circleSize / 2,
                      justifyContent: 'center',
                      alignItems: 'center',
                      shadowColor: '#3B82F6',
                      shadowOffset: { width: 0, height: 3 },
                      shadowOpacity: 0.4,
                      shadowRadius: 6,
                      elevation: 4,
                    }}
                  >
                    <Text style={{ 
                      color: appointmentTheme.colors.white, 
                      fontWeight: '700',
                      fontSize: fontSize,
                    }}>
                      {index + 1}
                    </Text>
                  </LinearGradient>
                ) : (
                  <View style={{
                    width: circleSize,
                    height: circleSize,
                    borderRadius: circleSize / 2,
                    backgroundColor: '#F3F4F6',
                    justifyContent: 'center',
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: '#D1D5DB',
                  }}>
                    <Text style={{ 
                      color: appointmentTheme.colors.text.secondary, 
                      fontWeight: '700',
                      fontSize: fontSize,
                    }}>
                      {index + 1}
                    </Text>
                  </View>
                )}
              </Animated.View>
              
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
