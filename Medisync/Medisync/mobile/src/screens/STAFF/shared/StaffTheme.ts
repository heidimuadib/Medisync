// Staff Portal Design System - Modern Soft Blue Theme
export const StaffTheme = {
  colors: {
    // Primary Soft Blue Theme
    primary: '#3b82f6', // Soft blue
    primaryLight: '#60a5fa', // Lighter blue
    primaryDark: '#2563eb', // Darker blue
    
    // Background Colors
    background: '#f8fafc', // Very light blue-gray
    cardBackground: 'rgba(255, 255, 255, 0.95)',
    glassBackground: 'rgba(248, 250, 252, 0.8)',
    
    // Text Colors
    textPrimary: '#1e293b',
    textSecondary: '#64748b',
    textLight: '#94a3b8',
    
    // Status Colors - Aligned with appointment states
    success: '#10b981', // Green for completed/approved
    warning: '#f59e0b', // Amber for pending
    error: '#ef4444', // Red for cancelled/rejected
    info: '#3b82f6', // Blue for general info
    pending: '#f59e0b', // Specific pending color
    approved: '#10b981', // Specific approved color
    completed: '#06b6d4', // Cyan for completed
    cancelled: '#ef4444', // Red for cancelled
    
    // Accent Colors - Soft blue variations
    accent1: '#60a5fa', // Light blue
    accent2: '#93c5fd', // Lighter blue
    accent3: '#dbeafe', // Very light blue
    accent4: '#eff6ff', // Lightest blue
    
    // Border & Shadow
    border: '#e2e8f0',
    shadow: 'rgba(59, 130, 246, 0.1)',
    shadowDark: 'rgba(0, 0, 0, 0.1)',
  },
  
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
    xxxl: 32,
  },
  
  borderRadius: {
    sm: 6,
    md: 8,
    lg: 12,
    xl: 16,
    xxl: 20,
    full: 9999,
  },
  
  shadows: {
    sm: {
      shadowColor: '#3b82f6',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 2,
      elevation: 2,
    },
    md: {
      shadowColor: '#3b82f6',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.1,
      shadowRadius: 8,
      elevation: 4,
    },
    lg: {
      shadowColor: '#3b82f6',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.15,
      shadowRadius: 16,
      elevation: 8,
    },
    xl: {
      shadowColor: '#3b82f6',
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.2,
      shadowRadius: 24,
      elevation: 12,
    },
  },
  
  typography: {
    h1: { fontSize: 32, fontWeight: '800' as const, color: '#1e293b', letterSpacing: -0.5 },
    h2: { fontSize: 28, fontWeight: '700' as const, color: '#1e293b', letterSpacing: -0.3 },
    h3: { fontSize: 24, fontWeight: '600' as const, color: '#1e293b', letterSpacing: -0.2 },
    h4: { fontSize: 20, fontWeight: '600' as const, color: '#1e293b', letterSpacing: -0.1 },
    h5: { fontSize: 18, fontWeight: '600' as const, color: '#1e293b' },
    h6: { fontSize: 16, fontWeight: '600' as const, color: '#1e293b' },
    body: { fontSize: 16, fontWeight: '400' as const, color: '#475569', lineHeight: 24 },
    bodySmall: { fontSize: 14, fontWeight: '400' as const, color: '#64748b', lineHeight: 20 },
    caption: { fontSize: 12, fontWeight: '500' as const, color: '#94a3b8', lineHeight: 16 },
    label: { fontSize: 14, fontWeight: '500' as const, color: '#374151' },
  },
};
