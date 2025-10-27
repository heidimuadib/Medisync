import { Platform } from 'react-native';

// Platform detection
export const isWeb = Platform.OS === 'web';
export const isMobile = Platform.OS === 'ios' || Platform.OS === 'android';

// Centralized Color System - Unified across POS, Inventory, and Patient Queueing
export const MediSyncColors = {
  // Primary Brand Colors (Unified across all systems)
  primary: {
    main: '#3B82F6',        // Primary blue (used in POS, Inventory, Doctor role)
    light: '#60A5FA',       // Light blue
    dark: '#1E40AF',        // Dark blue
    lighter: '#93C5FD',     // Lighter blue
    lightest: '#DBEAFE',    // Lightest blue
    background: '#EFF6FF',  // Primary background tint
  },

  // Secondary Brand Colors
  secondary: {
    main: '#059669',        // Green (Patient role, Success states)
    light: '#34D399',       // Light green
    dark: '#047857',        // Dark green
    lighter: '#6EE7B7',     // Lighter green
    lightest: '#D1FAE5',    // Lightest green
    background: '#F0FDF4',  // Secondary background tint
  },

  // Tertiary Brand Colors
  tertiary: {
    main: '#7C3AED',        // Purple (Staff role)
    light: '#A78BFA',       // Light purple
    dark: '#5B21B6',        // Dark purple
    lighter: '#C4B5FD',     // Lighter purple
    lightest: '#EDE9FE',    // Lightest purple
    background: '#FAF5FF',  // Tertiary background tint
  },

  // Status Colors (Consistent across all systems)
  status: {
    success: '#10B981',     // Green for completed/success
    warning: '#F59E0B',     // Orange for pending/warning
    error: '#EF4444',       // Red for error/cancelled
    info: '#3B82F6',        // Blue for info (matches primary)
    pending: '#F59E0B',     // Orange for pending states
    completed: '#10B981',   // Green for completed states
    cancelled: '#EF4444',   // Red for cancelled states
    inProgress: '#8B5CF6',  // Purple for in-progress
    scheduled: '#3B82F6',  // Blue for scheduled
    noShow: '#F59E0B',      // Orange for no-show
  },

  // Neutral Colors (Unified grays)
  neutral: {
    white: '#FFFFFF',
    black: '#000000',
    gray50: '#F8FAFC',      // Lightest gray (background)
    gray100: '#F1F5F9',    // Very light gray
    gray200: '#E2E8F0',     // Light gray (borders)
    gray300: '#CBD5E1',     // Medium light gray
    gray400: '#94A3B8',     // Medium gray
    gray500: '#64748B',     // Medium dark gray (text secondary)
    gray600: '#475569',     // Dark gray
    gray700: '#334155',     // Darker gray
    gray800: '#1E293B',     // Very dark gray
    gray900: '#0F172A',     // Darkest gray (text primary)
  },

  // Background Colors (Enhanced POS-style gradients)
  background: {
    primary: '#F8FAFC',     // Main background (light blue-gray)
    secondary: '#F6FBFD',   // Secondary background (POS style - exact match)
    card: '#FFFFFF',        // Card background
    glass: 'rgba(255,255,255,0.25)', // Glass effect background
    glassDark: 'rgba(255,255,255,0.7)', // Darker glass effect
    overlay: 'rgba(0,0,0,0.5)', // Modal overlay
    lightOverlay: 'rgba(0,0,0,0.1)', // Light overlay
    // Enhanced POS-style gradients
    gradient: {
      primary: ['#F0F9FF', '#F6FBFD', '#EFF6FF'], // Enhanced blueish-white gradient
      secondary: ['#F8FAFC', '#F1F5F9', '#E2E8F0'], // Subtle gray gradient
      // Neomorphic, POS-inspired blue/white sweep
      pos: [
        '#3B82F6', // Top: Brand blue
        '#60A5FA', // Brand accent
        '#E0EFFF', // Glass highlight
        '#ECF7FE', // Lower mid, glass
        '#FFFFFF', // Bottom: white
        '#D1E8FF', // Subtle lower blue cast
      ],
    },
  },

  // Border Colors
  border: {
    light: '#E2E8F0',       // Light borders
    medium: '#CBD5E1',      // Medium borders
    dark: '#94A3B8',        // Dark borders
    focus: '#3B82F6',        // Focus borders (primary blue)
    error: '#EF4444',        // Error borders
    success: '#10B981',      // Success borders
  },

  // Shadow Colors (Inspired by Inventory glass effects)
  shadow: {
    primary: 'rgba(59,130,246,0.25)', // Primary blue shadow
    secondary: 'rgba(0,0,0,0.1)',   // Standard shadow
    light: 'rgba(59,130,246,0.1)',   // Light blue shadow
    dark: 'rgba(0,0,0,0.2)',        // Dark shadow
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

