import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, useWindowDimensions } from 'react-native';

type Props = {
  onNext: () => void;
  onMarkFinished: () => void;
  loading: boolean;
  hasWaitingPatients: boolean;
  hasPatientInConsultation: boolean;
  hasFinishedPatients: boolean;
  isMobile?: boolean;
  isTablet?: boolean;
  isDesktop?: boolean;
};

export default function ActionBar({
  onNext,
  onMarkFinished,
  loading,
  hasWaitingPatients,
  hasPatientInConsultation,
  hasFinishedPatients,
  isMobile,
  isTablet,
  isDesktop
}: Props) {
  const { width } = useWindowDimensions();
  
  // Enhanced responsive breakpoints
  const isExtraSmall = width < 480;
  const isSmall = width >= 480 && width < 640;
  const isMedium = width >= 640 && width < 768;
  const isLarge = width >= 768 && width < 1024;
  const isExtraLarge = width >= 1024 && width < 1280;
  const is2XL = width >= 1280 && width < 1536;
  const is3XL = width >= 1536;

  // Compute breakpoints if not provided
  const _isMobile = isMobile ?? width < 768;
  const _isTablet = isTablet ?? (width >= 768 && width < 1024);
  const _isDesktop = isDesktop ?? width >= 1024;

  // Responsive configuration
  const responsiveConfig = {
    actionBar: {
      paddingHorizontal: isExtraSmall ? 16 : isSmall ? 20 : isMedium ? 24 : isLarge ? 32 : isExtraLarge ? 40 : is2XL ? 48 : 56,
      paddingVertical: isExtraSmall ? 16 : isSmall ? 18 : isMedium ? 20 : isLarge ? 24 : isExtraLarge ? 26 : is2XL ? 28 : 30,
    },
    actionContent: {
      flexDirection: (isExtraSmall ? 'column' : 'row') as 'column' | 'row',
      gap: isExtraSmall ? 12 : isSmall ? 16 : isMedium ? 20 : isLarge ? 24 : isExtraLarge ? 28 : is2XL ? 32 : 36,
    },
    actionInfo: {
      flex: isExtraSmall ? undefined : 1,
      maxWidth: isExtraSmall ? undefined : isSmall ? 300 : isMedium ? 350 : isLarge ? 400 : isExtraLarge ? 450 : is2XL ? 500 : 550,
    },
    buttonGroup: {
      flexDirection: 'row' as const,
      gap: isExtraSmall ? 8 : isSmall ? 12 : isMedium ? 16 : isLarge ? 20 : isExtraLarge ? 24 : is2XL ? 28 : 32,
      width: undefined,
    },
    actionButton: {
      paddingHorizontal: isExtraSmall ? 12 : isSmall ? 16 : isMedium ? 18 : isLarge ? 20 : isExtraLarge ? 22 : is2XL ? 24 : 26,
      paddingVertical: isExtraSmall ? 10 : isSmall ? 12 : isMedium ? 14 : isLarge ? 16 : isExtraLarge ? 18 : is2XL ? 20 : 22,
      borderRadius: isExtraSmall ? 6 : isSmall ? 8 : isMedium ? 10 : isLarge ? 12 : isExtraLarge ? 14 : is2XL ? 16 : 18,
      minWidth: isExtraSmall ? undefined : isSmall ? 120 : isMedium ? 140 : isLarge ? 160 : isExtraLarge ? 180 : is2XL ? 200 : 220,
    },
    actionButtonText: {
      fontSize: isExtraSmall ? 12 : isSmall ? 14 : isMedium ? 15 : isLarge ? 16 : isExtraLarge ? 17 : is2XL ? 18 : 19,
    },
    actionTitle: {
      fontSize: isExtraSmall ? 14 : isSmall ? 16 : isMedium ? 18 : isLarge ? 20 : isExtraLarge ? 22 : is2XL ? 24 : 26,
      marginBottom: isExtraSmall ? 2 : isSmall ? 3 : isMedium ? 4 : isLarge ? 5 : isExtraLarge ? 6 : is2XL ? 7 : 8,
    },
    actionHint: {
      fontSize: isExtraSmall ? 11 : isSmall ? 12 : isMedium ? 13 : isLarge ? 14 : isExtraLarge ? 15 : is2XL ? 16 : 17,
      lineHeight: isExtraSmall ? 16 : isSmall ? 18 : isMedium ? 20 : isLarge ? 22 : isExtraLarge ? 24 : is2XL ? 26 : 28,
    },
  };

  // Smart button text logic
  const getCallButtonText = () => {
    if (loading) return 'Processing...';
    
    // If no one has been served yet (no finished patients and no one in consultation)
    if (!hasFinishedPatients && !hasPatientInConsultation) {
      return 'Call First Patient';
    }
    
    // Otherwise, it's "Call Next Patient"
    return 'Call Next Patient';
  };

  // Smart hint text logic
  const getHintText = () => {
    if (!hasFinishedPatients && !hasPatientInConsultation) {
      return 'Start your queue by calling the first patient, then manage consultations';
    }
    return 'Manage your patient queue - call next patient or mark current consultation as finished';
  };

  return (
    <View style={[styles.actionBar, responsiveConfig.actionBar]}>
      <View style={[styles.actionContent, responsiveConfig.actionContent]}>
        <View style={[styles.actionInfo, responsiveConfig.actionInfo]}>
          <Text style={[styles.actionTitle, responsiveConfig.actionTitle]} numberOfLines={1}>
            Queue Control
          </Text>
          <Text style={[styles.actionHint, responsiveConfig.actionHint]} numberOfLines={2}>
            {getHintText()}
          </Text>
        </View>
        <View style={[styles.buttonGroup, responsiveConfig.buttonGroup]}>
          <TouchableOpacity
            onPress={onNext}
            style={[
              styles.actionButton,
              responsiveConfig.actionButton,
              styles.primaryButton,
              (!hasWaitingPatients || loading) && styles.actionButtonDisabled
            ]}
            disabled={!hasWaitingPatients || loading}
            accessibilityRole="button"
          >
            <Text style={[styles.actionButtonText, responsiveConfig.actionButtonText]}>
              {getCallButtonText()}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={onMarkFinished}
            style={[
              styles.actionButton,
              responsiveConfig.actionButton,
              styles.secondaryButton,
              (!hasPatientInConsultation || loading) && styles.actionButtonDisabled
            ]}
            disabled={!hasPatientInConsultation || loading}
            accessibilityRole="button"
          >
            <Text style={[styles.secondaryButtonText, responsiveConfig.actionButtonText]}>
              {loading ? 'Processing...' : 'Mark as Finished'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  actionBar: {
    backgroundColor: '#ffffff',
    marginTop: 12,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
    alignSelf: 'stretch',
    minWidth: 200,
    width: '100%',
  },
  actionContent: {
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
  },
  actionInfo: {
    flexShrink: 1,
  },
  actionTitle: {
    fontWeight: '700',
    color: '#0f172a',
    textAlign: 'left',
    flexWrap: 'wrap',
    flexShrink: 1,
  },
  actionHint: {
    color: '#6b7280',
    textAlign: 'left',
    flexWrap: 'wrap',
    flexShrink: 1,
  },
  buttonGroup: {
    alignItems: 'center',
  },
  actionButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButton: {
    backgroundColor: '#3b82f6',
  },
  secondaryButton: {
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  actionButtonDisabled: {
    opacity: 0.5,
  },
  actionButtonText: {
    fontWeight: '600',
    textAlign: 'center',
    flexWrap: 'wrap',
    flexShrink: 1,
    color: '#ffffff',
  },
  secondaryButtonText: {
    color: '#374151',
  },
});
