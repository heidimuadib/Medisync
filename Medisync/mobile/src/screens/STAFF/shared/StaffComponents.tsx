import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ViewStyle, TextStyle, Animated } from 'react-native';
import { StaffTheme } from './StaffTheme';

// Modern Glass Card Component
interface StaffCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  onPress?: () => void;
  variant?: 'default' | 'elevated' | 'outlined';
}

export const StaffCard: React.FC<StaffCardProps> = ({ 
  children, 
  style, 
  onPress, 
  variant = 'default' 
}) => {
  const Component = onPress ? TouchableOpacity : View;
  
  const getVariantStyle = () => {
    switch (variant) {
      case 'elevated':
        return styles.cardElevated;
      case 'outlined':
        return styles.cardOutlined;
      default:
        return styles.card;
    }
  };
  
  return (
    <Component
      style={[getVariantStyle(), style]}
      onPress={onPress}
      activeOpacity={onPress ? 0.95 : 1}
    >
      {children}
    </Component>
  );
};

// Stats Card Component
interface StatsCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  color?: string;
  icon?: string;
}

export const StatsCard: React.FC<StatsCardProps> = ({ 
  title, 
  value, 
  subtitle, 
  color = StaffTheme.colors.primary,
  icon 
}) => (
  <StaffCard style={styles.statsCard}>
    <View style={styles.statsHeader}>
      {icon && <Text style={styles.statsIcon}>{icon}</Text>}
      <Text style={[styles.statsValue, { color }]}>{value}</Text>
    </View>
    <Text style={styles.statsTitle}>{title}</Text>
    {subtitle && <Text style={styles.statsSubtitle}>{subtitle}</Text>}
  </StaffCard>
);

// Modern Status Badge Component
interface StatusBadgeProps {
  status: string;
  variant?: 'success' | 'warning' | 'error' | 'info' | 'primary' | 'pending' | 'approved' | 'completed' | 'cancelled';
  size?: 'sm' | 'md' | 'lg';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ 
  status, 
  variant = 'primary', 
  size = 'md' 
}) => {
  const getVariantStyle = () => {
    switch (variant) {
      case 'success':
      case 'approved': 
        return { 
          backgroundColor: StaffTheme.colors.approved,
          borderColor: StaffTheme.colors.approved 
        };
      case 'warning':
      case 'pending': 
        return { 
          backgroundColor: StaffTheme.colors.pending,
          borderColor: StaffTheme.colors.pending 
        };
      case 'error':
      case 'cancelled': 
        return { 
          backgroundColor: StaffTheme.colors.cancelled,
          borderColor: StaffTheme.colors.cancelled 
        };
      case 'completed': 
        return { 
          backgroundColor: StaffTheme.colors.completed,
          borderColor: StaffTheme.colors.completed 
        };
      case 'info': 
        return { 
          backgroundColor: StaffTheme.colors.info,
          borderColor: StaffTheme.colors.info 
        };
      default: 
        return { 
          backgroundColor: StaffTheme.colors.primary,
          borderColor: StaffTheme.colors.primary 
        };
    }
  };

  const getSizeStyle = () => {
    switch (size) {
      case 'sm': return styles.badgeSmall;
      case 'lg': return styles.badgeLarge;
      default: return styles.badge;
    }
  };

  return (
    <View style={[getSizeStyle(), getVariantStyle()]}>
      <Text style={[styles.badgeText, size === 'sm' && styles.badgeTextSmall, size === 'lg' && styles.badgeTextLarge]}>
        {status}
      </Text>
    </View>
  );
};

// Section Header Component
interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  action?: {
    label: string;
    onPress: () => void;
  };
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({ title, subtitle, action }) => (
  <View style={styles.sectionHeader}>
    <View style={styles.sectionHeaderText}>
      <Text style={StaffTheme.typography.h3}>{title}</Text>
      {subtitle && <Text style={styles.sectionSubtitle}>{subtitle}</Text>}
    </View>
    {action && (
      <TouchableOpacity onPress={action.onPress} style={styles.actionButton}>
        <Text style={styles.actionButtonText}>{action.label}</Text>
      </TouchableOpacity>
    )}
  </View>
);

// Empty State Component
interface EmptyStateProps {
  icon: string;
  title: string;
  subtitle: string;
  action?: {
    label: string;
    onPress: () => void;
  };
}

export const EmptyState: React.FC<EmptyStateProps> = ({ icon, title, subtitle, action }) => (
  <View style={styles.emptyState}>
    <Text style={styles.emptyIcon}>{icon}</Text>
    <Text style={styles.emptyTitle}>{title}</Text>
    <Text style={styles.emptySubtitle}>{subtitle}</Text>
    {action && (
      <TouchableOpacity onPress={action.onPress} style={styles.emptyAction}>
        <Text style={styles.emptyActionText}>{action.label}</Text>
      </TouchableOpacity>
    )}
  </View>
);

// Loading Component
export const LoadingState: React.FC<{ message?: string }> = ({ message = 'Loading...' }) => (
  <View style={styles.loadingState}>
    <View style={styles.spinner} />
    <Text style={styles.loadingText}>{message}</Text>
  </View>
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: StaffTheme.colors.cardBackground,
    borderRadius: StaffTheme.borderRadius.xl,
    padding: StaffTheme.spacing.lg,
    marginBottom: StaffTheme.spacing.md,
    borderWidth: 1,
    borderColor: StaffTheme.colors.border,
    ...StaffTheme.shadows.md,
  },
  
  cardElevated: {
    backgroundColor: StaffTheme.colors.cardBackground,
    borderRadius: StaffTheme.borderRadius.xl,
    padding: StaffTheme.spacing.lg,
    marginBottom: StaffTheme.spacing.md,
    borderWidth: 1,
    borderColor: StaffTheme.colors.border,
    ...StaffTheme.shadows.lg,
  },
  
  cardOutlined: {
    backgroundColor: 'transparent',
    borderRadius: StaffTheme.borderRadius.xl,
    padding: StaffTheme.spacing.lg,
    marginBottom: StaffTheme.spacing.md,
    borderWidth: 2,
    borderColor: StaffTheme.colors.primary,
  },
  
  statsCard: {
    alignItems: 'center',
    minHeight: 100,
    justifyContent: 'center',
  },
  
  statsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: StaffTheme.spacing.xs,
  },
  
  statsIcon: {
    fontSize: 24,
    marginRight: StaffTheme.spacing.sm,
  },
  
  statsValue: {
    fontSize: 32,
    fontWeight: '800',
    color: StaffTheme.colors.primary,
  },
  
  statsTitle: {
    ...StaffTheme.typography.bodySmall,
    fontWeight: '600',
    textAlign: 'center',
  },
  
  statsSubtitle: {
    ...StaffTheme.typography.caption,
    textAlign: 'center',
    marginTop: 2,
  },
  
  badge: {
    paddingHorizontal: StaffTheme.spacing.md,
    paddingVertical: StaffTheme.spacing.sm,
    borderRadius: StaffTheme.borderRadius.full,
    alignSelf: 'flex-start',
    borderWidth: 1,
  },
  
  badgeSmall: {
    paddingHorizontal: StaffTheme.spacing.sm,
    paddingVertical: StaffTheme.spacing.xs,
    borderRadius: StaffTheme.borderRadius.full,
    alignSelf: 'flex-start',
    borderWidth: 1,
  },
  
  badgeLarge: {
    paddingHorizontal: StaffTheme.spacing.lg,
    paddingVertical: StaffTheme.spacing.md,
    borderRadius: StaffTheme.borderRadius.full,
    alignSelf: 'flex-start',
    borderWidth: 1,
  },
  
  badgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  
  badgeTextSmall: {
    fontSize: 10,
    fontWeight: '600',
  },
  
  badgeTextLarge: {
    fontSize: 14,
    fontWeight: '600',
  },
  
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: StaffTheme.spacing.lg,
    paddingHorizontal: StaffTheme.spacing.lg,
  },
  
  sectionHeaderText: {
    flex: 1,
  },
  
  sectionSubtitle: {
    ...StaffTheme.typography.bodySmall,
    marginTop: 2,
  },
  
  actionButton: {
    backgroundColor: StaffTheme.colors.primary,
    paddingHorizontal: StaffTheme.spacing.lg,
    paddingVertical: StaffTheme.spacing.md,
    borderRadius: StaffTheme.borderRadius.lg,
    ...StaffTheme.shadows.sm,
  },
  
  actionButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: StaffTheme.spacing.xxxl,
    paddingHorizontal: StaffTheme.spacing.xl,
  },
  
  emptyIcon: {
    fontSize: 64,
    marginBottom: StaffTheme.spacing.lg,
    opacity: 0.5,
  },
  
  emptyTitle: {
    ...StaffTheme.typography.h4,
    textAlign: 'center',
    marginBottom: StaffTheme.spacing.sm,
  },
  
  emptySubtitle: {
    ...StaffTheme.typography.bodySmall,
    textAlign: 'center',
    marginBottom: StaffTheme.spacing.xl,
  },
  
  emptyAction: {
    backgroundColor: StaffTheme.colors.primary,
    paddingHorizontal: StaffTheme.spacing.xl,
    paddingVertical: StaffTheme.spacing.lg,
    borderRadius: StaffTheme.borderRadius.xl,
    ...StaffTheme.shadows.md,
  },
  
  emptyActionText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  
  loadingState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: StaffTheme.spacing.xxxl,
  },
  
  spinner: {
    width: 40,
    height: 40,
    borderWidth: 4,
    borderColor: StaffTheme.colors.accent3,
    borderTopColor: StaffTheme.colors.primary,
    borderRadius: 20,
    marginBottom: StaffTheme.spacing.md,
  },
  
  loadingText: {
    ...StaffTheme.typography.bodySmall,
    color: StaffTheme.colors.textSecondary,
  },
});
