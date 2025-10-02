// Staff Portal Design System
export const StaffTheme = {
  colors: {
    // Primary Orange Theme
    primary: '#f59e0b',
    primaryLight: '#fbbf24',
    primaryDark: '#d97706',
    
    // Background Colors
    background: '#fefbf3', // Warm cream background
    cardBackground: 'rgba(255, 255, 255, 0.85)',
    glassBackground: 'rgba(255, 248, 235, 0.7)',
    
    // Text Colors
    textPrimary: '#1f2937',
    textSecondary: '#6b7280',
    textLight: '#9ca3af',
    
    // Status Colors
    success: '#10b981',
    warning: '#f59e0b',
    error: '#ef4444',
    info: '#3b82f6',
    
    // Accent Colors
    accent1: '#fb923c', // Light orange
    accent2: '#fdba74', // Lighter orange
    accent3: '#fed7aa', // Very light orange
    
    // Border & Shadow
    border: '#e5e7eb',
    shadow: 'rgba(0, 0, 0, 0.1)',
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
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 2,
      elevation: 2,
    },
    md: {
      shadowColor: '#f59e0b',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.1,
      shadowRadius: 8,
      elevation: 4,
    },
    lg: {
      shadowColor: '#f59e0b',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.15,
      shadowRadius: 16,
      elevation: 8,
    },
  },
  
  typography: {
    h1: { fontSize: 28, fontWeight: '800' as const, color: '#1f2937' },
    h2: { fontSize: 24, fontWeight: '700' as const, color: '#1f2937' },
    h3: { fontSize: 20, fontWeight: '600' as const, color: '#1f2937' },
    h4: { fontSize: 18, fontWeight: '600' as const, color: '#1f2937' },
    body: { fontSize: 16, fontWeight: '400' as const, color: '#374151' },
    bodySmall: { fontSize: 14, fontWeight: '400' as const, color: '#6b7280' },
    caption: { fontSize: 12, fontWeight: '500' as const, color: '#9ca3af' },
  },
};
