import { useMemo } from 'react';
import { Platform, useWindowDimensions } from 'react-native';

export interface FloatingActionConfig {
  label: string;
  isFloating: boolean;
  onPress: () => void;
}

export function useFloatingAppointmentAction(onPress: () => void): FloatingActionConfig {
  const { width } = useWindowDimensions();

  const isSmallScreen = width < 768; // treat <768px as small (mobile/tablet portrait)
  const isNative = Platform.OS === 'ios' || Platform.OS === 'android';

  return useMemo(() => {
    if (isNative || isSmallScreen) {
      return { label: '+', isFloating: true, onPress };
    }
    return { label: 'Add New Appointment', isFloating: false, onPress };
  }, [isNative, isSmallScreen, onPress]);
}
