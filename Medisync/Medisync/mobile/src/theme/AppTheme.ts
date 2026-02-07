import { MD3LightTheme, configureFonts } from 'react-native-paper';

// Your existing modern palette from StaffTheme
const palette = {
  primary: '#3b82f6', // Soft blue
  primaryContainer: '#dbeafe', // Very light blue
  secondary: '#64748b', // Slate 500
  secondaryContainer: '#f1f5f9', // Slate 100
  tertiary: '#10b981', // Emerald 500
  tertiaryContainer: '#ecfdf5', // Emerald 50
  surface: '#ffffff',
  surfaceVariant: '#f8fafc', // Slate 50
  background: '#F0F4F8', // Cool blue-grey (GoTyme-ish)
  error: '#ef4444',
  errorContainer: '#fef2f2',
  onPrimary: '#ffffff',
  onSecondary: '#ffffff',
  onSurface: '#1e293b', // Slate 800
  onSurfaceVariant: '#64748b', // Slate 500
  outline: '#e2e8f0', // Slate 200
  elevation: {
    level1: 'rgba(59, 130, 246, 0.05)',
    level2: 'rgba(59, 130, 246, 0.1)',
    level3: 'rgba(59, 130, 246, 0.15)',
    level4: 'rgba(59, 130, 246, 0.2)',
    level5: 'rgba(59, 130, 246, 0.25)',
  }
};

const fontConfig = {
  fontFamily: 'System',
};

export const AppTheme = {
  ...MD3LightTheme,
  roundness: 16, // Modern, larger border radius (like your web cards)
  colors: {
    ...MD3LightTheme.colors,
    primary: palette.primary,
    primaryContainer: palette.primaryContainer,
    secondary: palette.secondary,
    secondaryContainer: palette.secondaryContainer,
    tertiary: palette.tertiary,
    tertiaryContainer: palette.tertiaryContainer,
    surface: palette.surface,
    surfaceVariant: palette.surfaceVariant,
    background: palette.background,
    error: palette.error,
    errorContainer: palette.errorContainer,
    onPrimary: palette.onPrimary,
    onSecondary: palette.onSecondary,
    onSurface: palette.onSurface,
    onSurfaceVariant: palette.onSurfaceVariant,
    outline: palette.outline,
    elevation: palette.elevation,
  },
  fonts: configureFonts({config: fontConfig}),
};
