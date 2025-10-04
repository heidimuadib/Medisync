import { Platform } from 'react-native';

// Platform detection utility
export const isWeb = Platform.OS === 'web';
export const isMobile = Platform.OS === 'ios' || Platform.OS === 'android';

// Main appointment theme system
export const appointmentTheme = {
  colors: {
    // Status colors
    status: {
      scheduled: '#3B82F6',    // Blue
      completed: '#10B981',    // Green
      cancelled: '#EF4444',    // Red
      noShow: '#F59E0B',       // Orange
      inProgress: '#8B5CF6',   // Purple
      pending: '#6B7280',      // Gray
      approved: '#10B981',     // Green
      rejected: '#EF4444',     // Red
      rescheduled: '#06B6D4',  // Cyan
      error: '#EF4444',        // Red
      success: '#10B981',      // Green
    },
    
    // Role-specific colors
    roles: {
      doctor: '#3B82F6',       // Blue
      patient: '#10B981',      // Green
      staff: '#F59E0B',        // Orange
    },
    
    // UI colors
    background: {
      primary: '#FFFFFF',
      secondary: '#F9FAFB',
      card: '#FFFFFF',
      modal: 'rgba(0, 0, 0, 0.5)',
      overlay: 'rgba(0, 0, 0, 0.1)',
    },
    
    text: {
      primary: '#111827',
      secondary: '#6B7280',
      muted: '#9CA3AF',
      inverse: '#FFFFFF',
      error: '#EF4444',
      success: '#10B981',
      warning: '#F59E0B',
    },
    
    // Default border color for components  
    border: '#E5E7EB',
    
    // Action colors
    actions: {
      primary: '#3B82F6',
      success: '#10B981',
      warning: '#F59E0B',
      danger: '#EF4444',
      info: '#06B6D4',
      secondary: '#6B7280',
    },
    
    // Additional colors for UI components
    primary: '#3B82F6',
    primaryLight: '#EFF6FF',
    success: '#10B981',
    successLight: '#D1FAE5',
    white: '#FFFFFF',
    error: '#EF4444',
  },
  
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
    xxxl: 64,
  },
  
  typography: {
    sizes: {
      xs: 12,
      sm: 14,
      md: 16,
      lg: 18,
      xl: 20,
      xxl: 24,
      xxxl: 32,
      xxxxl: 40,
    },
    weights: {
      normal: '400' as const,
      medium: '500' as const,
      semibold: '600' as const,
      bold: '700' as const,
    },
    lineHeights: {
      tight: 1.2,
      normal: 1.4,
      relaxed: 1.6,
    },
    // Specific text styles
    h1: {
      fontSize: 32,
      fontWeight: '700' as const,
      lineHeight: 1.2,
    },
    h2: {
      fontSize: 24,
      fontWeight: '700' as const,
      lineHeight: 1.3,
    },
    h3: {
      fontSize: 20,
      fontWeight: '600' as const,
      lineHeight: 1.4,
    },
    h4: {
      fontSize: 18,
      fontWeight: '600' as const,
      lineHeight: 1.4,
    },
    body: {
      fontSize: 16,
      fontWeight: '400' as const,
      lineHeight: 1.5,
    },
    caption: {
      fontSize: 12,
      fontWeight: '400' as const,
      lineHeight: 1.3,
    },
    button: {
      fontSize: 16,
      fontWeight: '600' as const,
      lineHeight: 1.5,
    },
  },
  
  borderRadius: {
    sm: 4,
    md: 8,
    lg: 12,
    xl: 16,
    xxl: 24,
    full: 9999,
  },
  
  shadows: {
    sm: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 2,
      elevation: 1,
    },
    md: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.1,
      shadowRadius: 6,
      elevation: 4,
    },
    lg: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.1,
      shadowRadius: 15,
      elevation: 8,
    },
    xl: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 20 },
      shadowOpacity: 0.1,
      shadowRadius: 25,
      elevation: 12,
    },
  },
  
  // Animation durations
  animation: {
    fast: 150,
    normal: 300,
    slow: 500,
  },
  
  // Z-index layers
  zIndex: {
    dropdown: 1000,
    sticky: 1020,
    fixed: 1030,
    modalBackdrop: 1040,
    modal: 1050,
    popover: 1060,
    tooltip: 1070,
  }
};

// Role-specific theme variants
export const roleThemes = {
  doctor: {
    primary: appointmentTheme.colors.roles.doctor,
    secondary: '#DBEAFE',
    background: '#F8FAFC',
    accent: '#EFF6FF',
    text: appointmentTheme.colors.text.primary,
    border: appointmentTheme.colors.border,
  },
  patient: {
    primary: appointmentTheme.colors.roles.patient,
    secondary: '#D1FAE5',
    background: '#F0FDF4',
    accent: '#ECFDF5',
    text: appointmentTheme.colors.text.primary,
    border: appointmentTheme.colors.border,
  },
  staff: {
    primary: appointmentTheme.colors.roles.staff,
    secondary: '#FEF3C7',
    background: '#FFFBEB',
    accent: '#FEFBF3',
    text: appointmentTheme.colors.text.primary,
    border: appointmentTheme.colors.border,
  }
};

// Platform-specific styles
export const platformStyles = {
  web: {
    card: {
      cursor: 'pointer',
      transition: 'all 0.2s ease-in-out',
    },
    button: {
      cursor: 'pointer',
      userSelect: 'none',
    },
    input: {
      outline: 'none',
    }
  },
  mobile: {
    card: {
      // Touch feedback styles
    },
    button: {
      // Touch feedback styles
    }
  }
};

// Utility functions for theme usage
export const getStatusColor = (status: string): string => {
  const statusColors: Record<string, string> = {
    SCHEDULED: appointmentTheme.colors.status.scheduled,
    COMPLETED: appointmentTheme.colors.status.completed,
    CANCELLED: appointmentTheme.colors.status.cancelled,
    NO_SHOW: appointmentTheme.colors.status.noShow,
    IN_PROGRESS: appointmentTheme.colors.status.inProgress,
    PENDING: appointmentTheme.colors.status.pending,
    APPROVED: appointmentTheme.colors.status.approved,
    REJECTED: appointmentTheme.colors.status.rejected,
  };
  
  return statusColors[status] || appointmentTheme.colors.text.muted;
};

export const getRoleTheme = (role: 'doctor' | 'patient' | 'staff') => {
  return roleThemes[role] || roleThemes.patient;
};

export const getPlatformStyles = () => {
  return isWeb ? platformStyles.web : platformStyles.mobile;
};

// Common style presets
export const commonStyles = {
  card: {
    backgroundColor: appointmentTheme.colors.background.card,
    borderRadius: appointmentTheme.borderRadius.lg,
    padding: appointmentTheme.spacing.md,
    marginBottom: appointmentTheme.spacing.md,
    ...appointmentTheme.shadows.md,
  },
  
  button: {
    borderRadius: appointmentTheme.borderRadius.md,
    paddingVertical: appointmentTheme.spacing.sm,
    paddingHorizontal: appointmentTheme.spacing.md,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  
  buttonPrimary: {
    backgroundColor: appointmentTheme.colors.actions.primary,
  },
  
  buttonSecondary: {
    backgroundColor: appointmentTheme.colors.actions.secondary,
  },
  
  buttonSuccess: {
    backgroundColor: appointmentTheme.colors.actions.success,
  },
  
  buttonDanger: {
    backgroundColor: appointmentTheme.colors.actions.danger,
  },
  
  textPrimary: {
    color: appointmentTheme.colors.text.primary,
    fontSize: appointmentTheme.typography.sizes.md,
    fontWeight: appointmentTheme.typography.weights.normal,
  },
  
  textSecondary: {
    color: appointmentTheme.colors.text.secondary,
    fontSize: appointmentTheme.typography.sizes.sm,
    fontWeight: appointmentTheme.typography.weights.normal,
  },
  
  textMuted: {
    color: appointmentTheme.colors.text.muted,
    fontSize: appointmentTheme.typography.sizes.xs,
    fontWeight: appointmentTheme.typography.weights.normal,
  },
  
  input: {
    borderWidth: 1,
    borderColor: appointmentTheme.colors.border,
    borderRadius: appointmentTheme.borderRadius.md,
    padding: appointmentTheme.spacing.sm,
    fontSize: appointmentTheme.typography.sizes.md,
    color: appointmentTheme.colors.text.primary,
  },
  
  inputFocused: {
    borderColor: appointmentTheme.colors.primary,
    borderWidth: 2,
  },
  
  container: {
    flex: 1,
    backgroundColor: appointmentTheme.colors.background.primary,
  },
  
  row: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
  },
  
  column: {
    flexDirection: 'column' as const,
  },
  
  spaceBetween: {
    justifyContent: 'space-between' as const,
  },
  
  center: {
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  
  // Additional common styles
  flex1: {
    flex: 1,
  },
  
  alignCenter: {
    alignItems: 'center' as const,
  },
  
  justifyCenter: {
    justifyContent: 'center' as const,
  },
  
  justifyBetween: {
    justifyContent: 'space-between' as const,
  },
  
  textError: {
    color: appointmentTheme.colors.text.error,
    fontSize: appointmentTheme.typography.sizes.sm,
    fontWeight: appointmentTheme.typography.weights.normal,
  },
  
  buttonTextPrimary: {
    color: appointmentTheme.colors.white,
    fontSize: appointmentTheme.typography.sizes.md,
    fontWeight: appointmentTheme.typography.weights.semibold,
  },
  
  // Additional styles for AppointmentFilters
  filterRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    marginBottom: appointmentTheme.spacing.md,
  },
  
  selectDateLabel: {
    fontSize: appointmentTheme.typography.sizes.sm,
    color: appointmentTheme.colors.text.secondary,
    marginBottom: appointmentTheme.spacing.xs,
    fontWeight: appointmentTheme.typography.weights.medium,
  },
  
  filterDropdown: {
    flex: 1,
    marginRight: appointmentTheme.spacing.sm,
  },
  
  dropdownButton: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingHorizontal: appointmentTheme.spacing.md,
    paddingVertical: appointmentTheme.spacing.sm,
    borderWidth: 1,
    borderColor: appointmentTheme.colors.border,
    borderRadius: appointmentTheme.borderRadius.md,
    backgroundColor: appointmentTheme.colors.white,
  },
  
  dropdownButtonText: {
    fontSize: appointmentTheme.typography.sizes.md,
    color: appointmentTheme.colors.text.primary,
    fontWeight: appointmentTheme.typography.weights.medium,
  },
  
  dropdownIcon: {
    fontSize: appointmentTheme.typography.sizes.sm,
    color: appointmentTheme.colors.text.secondary,
  },
  
  dropdownContent: {
    position: 'absolute' as const,
    top: '100%' as const,
    left: 0,
    right: 0,
    backgroundColor: appointmentTheme.colors.white,
    borderWidth: 1,
    borderColor: appointmentTheme.colors.border,
    borderRadius: appointmentTheme.borderRadius.md,
    ...appointmentTheme.shadows.md,
    zIndex: 1000,
  },
  
  dropdownOption: {
    paddingHorizontal: appointmentTheme.spacing.md,
    paddingVertical: appointmentTheme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: appointmentTheme.colors.border,
  },
  
  dropdownOptionText: {
    fontSize: appointmentTheme.typography.sizes.md,
    color: appointmentTheme.colors.text.primary,
  },
  
  tabContainer: {
    flexDirection: 'row' as const,
    backgroundColor: appointmentTheme.colors.background.secondary,
    borderRadius: appointmentTheme.borderRadius.md,
    padding: 4,
    marginBottom: appointmentTheme.spacing.md,
  },
  
  tabButton: {
    flex: 1,
    paddingVertical: appointmentTheme.spacing.sm,
    paddingHorizontal: appointmentTheme.spacing.md,
    borderRadius: appointmentTheme.borderRadius.sm,
    alignItems: 'center' as const,
  },
  
  tabButtonText: {
    fontSize: appointmentTheme.typography.sizes.sm,
    fontWeight: appointmentTheme.typography.weights.medium,
  },
};

export default appointmentTheme;
