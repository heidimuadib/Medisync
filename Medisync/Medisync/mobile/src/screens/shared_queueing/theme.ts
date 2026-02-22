import { Platform } from 'react-native';
import { AppTheme } from '../../theme/AppTheme'; // Import the global modern theme

// Platform detection
export const isWeb = Platform.OS === 'web';
export const isMobile = Platform.OS === 'ios' || Platform.OS === 'android';

// Centralized Color System - Using AppTheme as source of truth
export const GSYPharmaColors = {
  // Primary Brand Colors (Mapped from AppTheme)
  primary: {
    main: AppTheme.colors.primary,
    light: '#60A5FA', // Tailwind Blue 400
    dark: '#2563EB', // Tailwind Blue 600
    lighter: '#93C5FD', // Tailwind Blue 300
    lightest: AppTheme.colors.primaryContainer,
    background: '#EFF6FF',
  },

  // Secondary Brand Colors (Emerald/Success)
  secondary: {
    main: '#10B981',
    light: '#34D399',
    dark: '#059669',
    lighter: '#6EE7B7',
    lightest: '#D1FAE5',
    background: '#ECFDF5',
  },

  // Tertiary Brand Colors (Purple/Staff)
  tertiary: {
    main: '#8B5CF6',
    light: '#A78BFA',
    dark: '#7C3AED',
    lighter: '#C4B5FD',
    lightest: '#EDE9FE',
    background: '#F5F3FF',
  },

  // Status Colors
  status: {
    success: '#10B981', // Correct green for success
    // Actually, let's use explicit colors to be safe, matching AppTheme's intent
    error: AppTheme.colors.error,
    warning: '#F59E0B',
    info: AppTheme.colors.primary,
    pending: '#F59E0B',
    completed: '#10B981',
    cancelled: AppTheme.colors.error,
    inProgress: '#8B5CF6',
    scheduled: AppTheme.colors.primary,
    noShow: '#F59E0B',
  },

  // Neutral Colors
  neutral: {
    white: AppTheme.colors.surface,
    black: '#000000',
    gray50: '#F8FAFC',
    gray100: '#F1F5F9',
    gray200: AppTheme.colors.outline,
    gray300: '#CBD5E1',
    gray400: '#94A3B8',
    gray500: AppTheme.colors.onSurfaceVariant,
    gray600: '#475569',
    gray700: '#334155',
    gray800: AppTheme.colors.onSurface,
    gray900: '#0F172A',
  },

  // Background Colors
  background: {
    primary: AppTheme.colors.background,
    secondary: '#F8FAFC',
    card: AppTheme.colors.surface,
    glass: 'rgba(255,255,255,0.8)',
    glassDark: 'rgba(255,255,255,0.9)',
    overlay: 'rgba(0,0,0,0.5)',
  },

  // Border Colors
  border: {
    light: AppTheme.colors.outline,
    medium: '#CBD5E1',
    focus: AppTheme.colors.primary,
  },

  // Shadow Colors
  shadow: {
    primary: 'rgba(59,130,246,0.2)',
    secondary: 'rgba(0,0,0,0.05)',
    light: 'rgba(59,130,246,0.1)',
    dark: 'rgba(0,0,0,0.2)',
  },
};


// Role-based themes using centralized colors
export const roleThemes = {
  DOCTOR: {
    primary: GSYPharmaColors.primary.main,
    secondary: GSYPharmaColors.primary.dark,
    accent: GSYPharmaColors.primary.light,
    background: GSYPharmaColors.background.primary,
    surface: GSYPharmaColors.background.card,
    text: GSYPharmaColors.neutral.gray900,
    textSecondary: GSYPharmaColors.neutral.gray500,
    success: GSYPharmaColors.status.success,
    warning: GSYPharmaColors.status.warning,
    error: GSYPharmaColors.status.error,
    info: GSYPharmaColors.status.info,
  },
  PATIENT: {
    primary: GSYPharmaColors.secondary.main,
    secondary: GSYPharmaColors.secondary.dark,
    accent: GSYPharmaColors.secondary.light,
    background: GSYPharmaColors.secondary.background,
    surface: GSYPharmaColors.background.card,
    text: GSYPharmaColors.neutral.gray900,
    textSecondary: GSYPharmaColors.neutral.gray500,
    success: GSYPharmaColors.status.success,
    warning: GSYPharmaColors.status.warning,
    error: GSYPharmaColors.status.error,
    info: GSYPharmaColors.status.info,
  },
  STAFF: {
    primary: GSYPharmaColors.tertiary.main,
    secondary: GSYPharmaColors.tertiary.dark,
    accent: GSYPharmaColors.tertiary.light,
    background: GSYPharmaColors.tertiary.background,
    surface: GSYPharmaColors.background.card,
    text: GSYPharmaColors.neutral.gray900,
    textSecondary: GSYPharmaColors.neutral.gray500,
    success: GSYPharmaColors.status.success,
    warning: GSYPharmaColors.status.warning,
    error: GSYPharmaColors.status.error,
    info: GSYPharmaColors.status.info,
  },
};

// Platform-specific styles
export const platformStyles = {
  web: {
    container: {
      maxWidth: 1200,
      marginHorizontal: 'auto',
      paddingHorizontal: 20,
    },
    card: {
      borderRadius: 12,
      boxShadow: `0 4px 6px -1px ${GSYPharmaColors.shadow.secondary}, 0 2px 4px -1px ${GSYPharmaColors.shadow.light}`,
    },
    button: {
      borderRadius: 8,
      paddingHorizontal: 16,
      paddingVertical: 12,
    },
    input: {
      borderRadius: 8,
      borderWidth: 1,
      borderColor: GSYPharmaColors.border.light,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
  },
  mobile: {
    container: {
      flex: 1,
      paddingHorizontal: 16,
    },
    card: {
      borderRadius: 12,
      shadowColor: GSYPharmaColors.shadow.secondary,
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 2,
    },
    button: {
      borderRadius: 8,
      paddingHorizontal: 16,
      paddingVertical: 12,
    },
    input: {
      borderRadius: 8,
      borderWidth: 1,
      borderColor: GSYPharmaColors.border.light,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
  },
};

// Common styles using centralized colors
export const commonStyles = {
  container: {
    flex: 1,
    backgroundColor: GSYPharmaColors.background.primary,
  },
  card: {
    backgroundColor: GSYPharmaColors.background.card,
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    marginHorizontal: 16,
    borderWidth: 1,
    borderColor: GSYPharmaColors.border.light,
    shadowColor: GSYPharmaColors.shadow.primary,
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: GSYPharmaColors.neutral.gray900,
    marginBottom: 16,
  },
  subtitle: {
    fontSize: 18,
    fontWeight: '600',
    color: GSYPharmaColors.neutral.gray700,
    marginBottom: 12,
  },
  text: {
    fontSize: 16,
    color: GSYPharmaColors.neutral.gray700,
    lineHeight: 24,
  },
  textSecondary: {
    fontSize: 14,
    color: GSYPharmaColors.neutral.gray500,
    lineHeight: 20,
  },
  button: {
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonPrimary: {
    backgroundColor: GSYPharmaColors.primary.main,
  },
  buttonSecondary: {
    backgroundColor: GSYPharmaColors.neutral.gray500,
  },
  buttonSuccess: {
    backgroundColor: GSYPharmaColors.status.success,
  },
  buttonWarning: {
    backgroundColor: GSYPharmaColors.status.warning,
  },
  buttonError: {
    backgroundColor: GSYPharmaColors.status.error,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: GSYPharmaColors.neutral.white,
  },
  input: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: GSYPharmaColors.border.light,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 16,
    color: GSYPharmaColors.neutral.gray700,
    backgroundColor: GSYPharmaColors.neutral.white,
  },
  inputFocused: {
    borderColor: GSYPharmaColors.border.focus,
    borderWidth: 2,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  errorContainer: {
    padding: 16,
    backgroundColor: '#FEF2F2',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FECACA',
    marginVertical: 8,
  },
  errorText: {
    color: GSYPharmaColors.status.error,
    fontSize: 14,
    fontWeight: '500',
  },
  successContainer: {
    padding: 16,
    backgroundColor: GSYPharmaColors.secondary.lightest,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: GSYPharmaColors.secondary.lighter,
    marginVertical: 8,
  },
  successText: {
    color: GSYPharmaColors.secondary.dark,
    fontSize: 14,
    fontWeight: '500',
  },
  warningContainer: {
    padding: 16,
    backgroundColor: '#FFFBEB',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FDE68A',
    marginVertical: 8,
  },
  warningText: {
    color: '#92400E',
    fontSize: 14,
    fontWeight: '500',
  },
  infoContainer: {
    padding: 16,
    backgroundColor: GSYPharmaColors.primary.lightest,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: GSYPharmaColors.primary.lighter,
    marginVertical: 8,
  },
  infoText: {
    color: GSYPharmaColors.primary.dark,
    fontSize: 14,
    fontWeight: '500',
  },
};

// Utility functions
export const getStatusColor = (status: string, role: string = 'DOCTOR'): string => {
  const theme = roleThemes[role as keyof typeof roleThemes] || roleThemes.DOCTOR;

  switch (status.toLowerCase()) {
    case 'waiting':
      return GSYPharmaColors.status.info;
    case 'in_consultation':
      return theme.primary;
    case 'finished':
      return GSYPharmaColors.status.success;
    case 'called':
      return GSYPharmaColors.status.warning;
    case 'no_show':
    case 'cancelled':
      return GSYPharmaColors.status.error;
    default:
      return theme.textSecondary;
  }
};

export const getRoleTheme = (role: string) => {
  return roleThemes[role as keyof typeof roleThemes] || roleThemes.DOCTOR;
};

export const getPlatformStyles = (platform: 'web' | 'mobile' = isWeb ? 'web' : 'mobile') => {
  return platformStyles[platform];
};

// Enhanced utility functions for centralized color system
export const getRoleColor = (role: string): string => {
  switch (role.toUpperCase()) {
    case 'DOCTOR':
      return GSYPharmaColors.primary.main;
    case 'PATIENT':
      return GSYPharmaColors.secondary.main;
    case 'STAFF':
      return GSYPharmaColors.tertiary.main;
    case 'ADMIN':
      return GSYPharmaColors.status.error;
    default:
      return GSYPharmaColors.neutral.gray500;
  }
};

export const getRoleBackgroundColor = (role: string): string => {
  switch (role.toUpperCase()) {
    case 'DOCTOR':
      return GSYPharmaColors.primary.background;
    case 'PATIENT':
      return GSYPharmaColors.secondary.background;
    case 'STAFF':
      return GSYPharmaColors.tertiary.background;
    default:
      return GSYPharmaColors.background.primary;
  }
};

// Glass effect styles (inspired by Inventory system)
export const glassStyles = {
  container: {
    backgroundColor: GSYPharmaColors.background.glass,
    backdropFilter: 'blur(18px)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    borderRadius: 12,
    shadowColor: GSYPharmaColors.shadow.primary,
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
  },
  card: {
    backgroundColor: GSYPharmaColors.background.glassDark,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: GSYPharmaColors.border.light,
    shadowColor: GSYPharmaColors.shadow.light,
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
};

// POS-inspired styles for mobile queueing
export const posInspiredStyles = {
  container: {
    backgroundColor: GSYPharmaColors.background.secondary, // POS-style background
    flex: 1,
  },
  sidebar: {
    backgroundColor: GSYPharmaColors.primary.lightest, // POS sidebar style
    borderRightWidth: 1,
    borderRightColor: GSYPharmaColors.border.light,
  },
  card: {
    backgroundColor: GSYPharmaColors.neutral.white,
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    marginHorizontal: 16,
    shadowColor: GSYPharmaColors.shadow.secondary,
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
};

// Enhanced gradient styles for queueing screens
export const gradientStyles = {
  posGradient: {
    flex: 1,
    // Note: React Native doesn't support CSS gradients directly
    // We'll use a LinearGradient component instead
  },
  container: {
    flex: 1,
    backgroundColor: GSYPharmaColors.background.secondary, // Fallback solid color
  },
};

// Default theme (doctor theme)
const defaultTheme = roleThemes.DOCTOR;

export default defaultTheme;

