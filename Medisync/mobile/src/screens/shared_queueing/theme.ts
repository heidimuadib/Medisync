import { Platform } from 'react-native';

// Platform detection
export const isWeb = Platform.OS === 'web';
export const isMobile = Platform.OS === 'ios' || Platform.OS === 'android';

// Role-based themes
export const roleThemes = {
  DOCTOR: {
    primary: '#3B82F6',
    secondary: '#1E40AF',
    accent: '#60A5FA',
    background: '#F8FAFC',
    surface: '#FFFFFF',
    text: '#0F172A',
    textSecondary: '#64748B',
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    info: '#3B82F6',
  },
  PATIENT: {
    primary: '#059669',
    secondary: '#047857',
    accent: '#34D399',
    background: '#F0FDF4',
    surface: '#FFFFFF',
    text: '#0F172A',
    textSecondary: '#64748B',
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    info: '#3B82F6',
  },
  STAFF: {
    primary: '#7C3AED',
    secondary: '#5B21B6',
    accent: '#A78BFA',
    background: '#FAF5FF',
    surface: '#FFFFFF',
    text: '#0F172A',
    textSecondary: '#64748B',
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    info: '#3B82F6',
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
      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
    },
    button: {
      borderRadius: 8,
      paddingHorizontal: 16,
      paddingVertical: 12,
    },
    input: {
      borderRadius: 8,
      borderWidth: 1,
      borderColor: '#D1D5DB',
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
      shadowColor: '#000',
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
      borderColor: '#D1D5DB',
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
  },
};

// Common styles
export const commonStyles = {
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    marginHorizontal: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 16,
  },
  subtitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
  },
  text: {
    fontSize: 16,
    color: '#374151',
    lineHeight: 24,
  },
  textSecondary: {
    fontSize: 14,
    color: '#6B7280',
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
    backgroundColor: '#3B82F6',
  },
  buttonSecondary: {
    backgroundColor: '#6B7280',
  },
  buttonSuccess: {
    backgroundColor: '#10B981',
  },
  buttonWarning: {
    backgroundColor: '#F59E0B',
  },
  buttonError: {
    backgroundColor: '#EF4444',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  input: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 16,
    color: '#374151',
  },
  inputFocused: {
    borderColor: '#3B82F6',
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
    color: '#DC2626',
    fontSize: 14,
    fontWeight: '500',
  },
  successContainer: {
    padding: 16,
    backgroundColor: '#F0FDF4',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BBF7D0',
    marginVertical: 8,
  },
  successText: {
    color: '#166534',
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
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    marginVertical: 8,
  },
  infoText: {
    color: '#1E40AF',
    fontSize: 14,
    fontWeight: '500',
  },
};

// Utility functions
export const getStatusColor = (status: string, role: string = 'DOCTOR'): string => {
  const theme = roleThemes[role as keyof typeof roleThemes] || roleThemes.DOCTOR;
  
  switch (status.toLowerCase()) {
    case 'waiting':
      return theme.info;
    case 'in_consultation':
      return theme.primary;
    case 'finished':
      return theme.success;
    case 'called':
      return theme.warning;
    case 'no_show':
    case 'cancelled':
      return theme.error;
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

// Default theme (doctor theme)
const defaultTheme = roleThemes.DOCTOR;

export default defaultTheme;

