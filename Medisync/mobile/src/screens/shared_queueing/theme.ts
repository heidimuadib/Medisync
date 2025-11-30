import { Platform } from 'react-native';
import { AppTheme } from '../../theme/AppTheme'; // Import the global modern theme

// Platform detection
export const isWeb = Platform.OS === 'web';
export const isMobile = Platform.OS === 'ios' || Platform.OS === 'android';

// Centralized Color System - Using AppTheme as source of truth
export const MediSyncColors = {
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
    primary: MediSyncColors.primary.main,
    secondary: MediSyncColors.primary.dark,
    accent: MediSyncColors.primary.light,
    background: MediSyncColors.background.primary,
    surface: MediSyncColors.background.card,
    text: MediSyncColors.neutral.gray900,
    textSecondary: MediSyncColors.neutral.gray500,
    success: MediSyncColors.status.success,
    warning: MediSyncColors.status.warning,
    error: MediSyncColors.status.error,
    info: MediSyncColors.status.info,
  },
  PATIENT: {
    primary: MediSyncColors.secondary.main,
    secondary: MediSyncColors.secondary.dark,
    accent: MediSyncColors.secondary.light,
    background: MediSyncColors.secondary.background,
    surface: MediSyncColors.background.card,
    text: MediSyncColors.neutral.gray900,
    textSecondary: MediSyncColors.neutral.gray500,
    success: MediSyncColors.status.success,
    warning: MediSyncColors.status.warning,
    error: MediSyncColors.status.error,
    info: MediSyncColors.status.info,
  },
  STAFF: {
    primary: MediSyncColors.tertiary.main,
    secondary: MediSyncColors.tertiary.dark,
    accent: MediSyncColors.tertiary.light,
    background: MediSyncColors.tertiary.background,
    surface: MediSyncColors.background.card,
    text: MediSyncColors.neutral.gray900,
    textSecondary: MediSyncColors.neutral.gray500,
    success: MediSyncColors.status.success,
    warning: MediSyncColors.status.warning,
    error: MediSyncColors.status.error,
    info: MediSyncColors.status.info,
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
      boxShadow: `0 4px 6px -1px ${MediSyncColors.shadow.secondary}, 0 2px 4px -1px ${MediSyncColors.shadow.light}`,
    },
    button: {
      borderRadius: 8,
      paddingHorizontal: 16,
      paddingVertical: 12,
    },
    input: {
      borderRadius: 8,
      borderWidth: 1,
      borderColor: MediSyncColors.border.light,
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
      shadowColor: MediSyncColors.shadow.secondary,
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
      borderColor: MediSyncColors.border.light,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
  },
};

// Common styles using centralized colors
export const commonStyles = {
  container: {
    flex: 1,
    backgroundColor: MediSyncColors.background.primary,
  },
  card: {
    backgroundColor: MediSyncColors.background.card,
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    marginHorizontal: 16,
    borderWidth: 1,
    borderColor: MediSyncColors.border.light,
    shadowColor: MediSyncColors.shadow.primary,
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: MediSyncColors.neutral.gray900,
    marginBottom: 16,
  },
  subtitle: {
    fontSize: 18,
    fontWeight: '600',
    color: MediSyncColors.neutral.gray700,
    marginBottom: 12,
  },
  text: {
    fontSize: 16,
    color: MediSyncColors.neutral.gray700,
    lineHeight: 24,
  },
  textSecondary: {
    fontSize: 14,
    color: MediSyncColors.neutral.gray500,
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
    backgroundColor: MediSyncColors.primary.main,
  },
  buttonSecondary: {
    backgroundColor: MediSyncColors.neutral.gray500,
  },
  buttonSuccess: {
    backgroundColor: MediSyncColors.status.success,
  },
  buttonWarning: {
    backgroundColor: MediSyncColors.status.warning,
  },
  buttonError: {
    backgroundColor: MediSyncColors.status.error,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: MediSyncColors.neutral.white,
  },
  input: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: MediSyncColors.border.light,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 16,
    color: MediSyncColors.neutral.gray700,
    backgroundColor: MediSyncColors.neutral.white,
  },
  inputFocused: {
    borderColor: MediSyncColors.border.focus,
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
    color: MediSyncColors.status.error,
    fontSize: 14,
    fontWeight: '500',
  },
  successContainer: {
    padding: 16,
    backgroundColor: MediSyncColors.secondary.lightest,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: MediSyncColors.secondary.lighter,
    marginVertical: 8,
  },
  successText: {
    color: MediSyncColors.secondary.dark,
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
    backgroundColor: MediSyncColors.primary.lightest,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: MediSyncColors.primary.lighter,
    marginVertical: 8,
  },
  infoText: {
    color: MediSyncColors.primary.dark,
    fontSize: 14,
    fontWeight: '500',
  },
};

// Utility functions
export const getStatusColor = (status: string, role: string = 'DOCTOR'): string => {
  const theme = roleThemes[role as keyof typeof roleThemes] || roleThemes.DOCTOR;
  
  switch (status.toLowerCase()) {
    case 'waiting':
      return MediSyncColors.status.info;
    case 'in_consultation':
      return theme.primary;
    case 'finished':
      return MediSyncColors.status.success;
    case 'called':
      return MediSyncColors.status.warning;
    case 'no_show':
    case 'cancelled':
      return MediSyncColors.status.error;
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
      return MediSyncColors.primary.main;
    case 'PATIENT':
      return MediSyncColors.secondary.main;
    case 'STAFF':
      return MediSyncColors.tertiary.main;
    case 'ADMIN':
      return MediSyncColors.status.error;
    default:
      return MediSyncColors.neutral.gray500;
  }
};

export const getRoleBackgroundColor = (role: string): string => {
  switch (role.toUpperCase()) {
    case 'DOCTOR':
      return MediSyncColors.primary.background;
    case 'PATIENT':
      return MediSyncColors.secondary.background;
    case 'STAFF':
      return MediSyncColors.tertiary.background;
    default:
      return MediSyncColors.background.primary;
  }
};

// Glass effect styles (inspired by Inventory system)
export const glassStyles = {
  container: {
    backgroundColor: MediSyncColors.background.glass,
    backdropFilter: 'blur(18px)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    borderRadius: 12,
    shadowColor: MediSyncColors.shadow.primary,
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
  },
  card: {
    backgroundColor: MediSyncColors.background.glassDark,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: MediSyncColors.border.light,
    shadowColor: MediSyncColors.shadow.light,
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
};

// POS-inspired styles for mobile queueing
export const posInspiredStyles = {
  container: {
    backgroundColor: MediSyncColors.background.secondary, // POS-style background
    flex: 1,
  },
  sidebar: {
    backgroundColor: MediSyncColors.primary.lightest, // POS sidebar style
    borderRightWidth: 1,
    borderRightColor: MediSyncColors.border.light,
  },
  card: {
    backgroundColor: MediSyncColors.neutral.white,
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    marginHorizontal: 16,
    shadowColor: MediSyncColors.shadow.secondary,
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
    backgroundColor: MediSyncColors.background.secondary, // Fallback solid color
  },
};

// Default theme (doctor theme)
const defaultTheme = roleThemes.DOCTOR;

export default defaultTheme;

