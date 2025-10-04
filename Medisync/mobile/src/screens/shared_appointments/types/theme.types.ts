// Theme-related types for the appointment system

export interface ThemeColors {
  // Status colors
  status: {
    scheduled: string;
    completed: string;
    cancelled: string;
    noShow: string;
    inProgress: string;
    pending: string;
    approved: string;
    rejected: string;
  };
  
  // Role-specific colors
  roles: {
    doctor: string;
    patient: string;
    staff: string;
  };
  
  // UI colors
  background: {
    primary: string;
    secondary: string;
    card: string;
    modal: string;
    overlay: string;
  };
  
  text: {
    primary: string;
    secondary: string;
    muted: string;
    inverse: string;
    error: string;
    success: string;
    warning: string;
  };
  
  border: {
    light: string;
    medium: string;
    dark: string;
    focus: string;
  };
  
  // Action colors
  actions: {
    primary: string;
    success: string;
    warning: string;
    danger: string;
    info: string;
    secondary: string;
  };
}

export interface ThemeSpacing {
  xs: number;
  sm: number;
  md: number;
  lg: number;
  xl: number;
  xxl: number;
  xxxl: number;
}

export interface ThemeTypography {
  sizes: {
    xs: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
    xxl: number;
    xxxl: number;
    xxxxl: number;
  };
  weights: {
    normal: '400';
    medium: '500';
    semibold: '600';
    bold: '700';
  };
  lineHeights: {
    tight: number;
    normal: number;
    relaxed: number;
  };
}

export interface ThemeBorderRadius {
  sm: number;
  md: number;
  lg: number;
  xl: number;
  xxl: number;
  full: number;
}

export interface ThemeShadow {
  shadowColor: string;
  shadowOffset: { width: number; height: number };
  shadowOpacity: number;
  shadowRadius: number;
  elevation: number;
}

export interface ThemeShadows {
  sm: ThemeShadow;
  md: ThemeShadow;
  lg: ThemeShadow;
  xl: ThemeShadow;
}

export interface ThemeAnimation {
  fast: number;
  normal: number;
  slow: number;
}

export interface ThemeZIndex {
  dropdown: number;
  sticky: number;
  fixed: number;
  modalBackdrop: number;
  modal: number;
  popover: number;
  tooltip: number;
}

export interface AppointmentTheme {
  colors: ThemeColors;
  spacing: ThemeSpacing;
  typography: ThemeTypography;
  borderRadius: ThemeBorderRadius;
  shadows: ThemeShadows;
  animation: ThemeAnimation;
  zIndex: ThemeZIndex;
}

export interface RoleTheme {
  primary: string;
  secondary: string;
  background: string;
  accent: string;
  text: string;
  border: string;
}

export interface RoleThemes {
  doctor: RoleTheme;
  patient: RoleTheme;
  staff: RoleTheme;
}

export interface PlatformStyles {
  web: {
    card: any;
    button: any;
    input: any;
  };
  mobile: {
    card: any;
    button: any;
  };
}

export interface CommonStyles {
  card: any;
  button: any;
  buttonPrimary: any;
  buttonSecondary: any;
  buttonSuccess: any;
  buttonDanger: any;
  textPrimary: any;
  textSecondary: any;
  textMuted: any;
  input: any;
  inputFocused: any;
  container: any;
  row: any;
  column: any;
  spaceBetween: any;
  center: any;
}

// Theme variant types
export type ThemeVariant = 'light' | 'dark' | 'highContrast';
export type RoleType = 'doctor' | 'patient' | 'staff';
export type ComponentVariant = 'default' | 'compact' | 'detailed';
export type ButtonVariant = 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info';
export type TextVariant = 'primary' | 'secondary' | 'muted' | 'error' | 'success' | 'warning';
export type CardVariant = 'default' | 'elevated' | 'outlined' | 'filled';

// Theme context types
export interface ThemeContextType {
  theme: AppointmentTheme;
  roleTheme: RoleTheme;
  variant: ThemeVariant;
  role: RoleType;
  updateTheme: (theme: Partial<AppointmentTheme>) => void;
  updateRole: (role: RoleType) => void;
  updateVariant: (variant: ThemeVariant) => void;
}

// Style utility types
export interface StyleProps {
  variant?: ComponentVariant;
  role?: RoleType;
  theme?: AppointmentTheme;
  disabled?: boolean;
  loading?: boolean;
  error?: boolean;
  success?: boolean;
  warning?: boolean;
}

// Responsive breakpoints
export interface Breakpoints {
  xs: number;
  sm: number;
  md: number;
  lg: number;
  xl: number;
  xxl: number;
}

// Media query types
export interface MediaQuery {
  minWidth?: number;
  maxWidth?: number;
  orientation?: 'portrait' | 'landscape';
  platform?: 'web' | 'mobile';
}

// Animation types
export interface AnimationConfig {
  duration: number;
  easing: string;
  delay?: number;
  iterations?: number;
  direction?: 'normal' | 'reverse' | 'alternate' | 'alternate-reverse';
}

// Transition types
export interface TransitionConfig {
  property: string;
  duration: number;
  easing: string;
  delay?: number;
}

// Theme hook types
export interface UseThemeReturn {
  theme: AppointmentTheme;
  roleTheme: RoleTheme;
  colors: ThemeColors;
  spacing: ThemeSpacing;
  typography: ThemeTypography;
  borderRadius: ThemeBorderRadius;
  shadows: ThemeShadows;
  isDark: boolean;
  isLight: boolean;
  getStatusColor: (status: string) => string;
  getRoleTheme: (role: RoleType) => RoleTheme;
}

// Style generator types
export interface StyleGenerator<T = any> {
  (props: StyleProps): T;
}

export interface ResponsiveStyleGenerator<T = any> {
  (props: StyleProps & { breakpoint: keyof Breakpoints }): T;
}

// Theme provider props
export interface ThemeProviderProps {
  children: React.ReactNode;
  initialTheme?: AppointmentTheme;
  initialRole?: RoleType;
  initialVariant?: ThemeVariant;
  onThemeChange?: (theme: AppointmentTheme) => void;
}

// Theme configuration
export interface ThemeConfig {
  name: string;
  version: string;
  author: string;
  description: string;
  theme: AppointmentTheme;
  roleThemes: RoleThemes;
  platformStyles: PlatformStyles;
  commonStyles: CommonStyles;
  breakpoints: Breakpoints;
}
