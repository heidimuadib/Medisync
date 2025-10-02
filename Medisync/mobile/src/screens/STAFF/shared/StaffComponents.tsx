import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { StaffTheme } from './StaffTheme';

// Glass Card Component
interface StaffCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  onPress?: () => void;
}

export const StaffCard: React.FC<StaffCardProps> = ({ children, style, onPress }) => {
  const Component = onPress ? TouchableOpacity : View;
  
  return (
    <Component
      style={[styles.card, style]}
      onPress={onPress}
      activeOpacity={onPress ? 0.8 : 1}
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

// Status Badge Component
interface StatusBadgeProps {
  status: string;
  variant?: 'success' | 'warning' | 'error' | 'info' | 'primary';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, variant = 'primary' }) => {
  const getVariantStyle = () => {
    switch (variant) {
      case 'success': return { backgroundColor: StaffTheme.colors.success };
      case 'warning': return { backgroundColor: StaffTheme.colors.warning };
      case 'error': return { backgroundColor: StaffTheme.colors.error };
      case 'info': return { backgroundColor: StaffTheme.colors.info };
      default: return { backgroundColor: StaffTheme.colors.primary };
    }
  };

  return (
    <View style={[styles.badge, getVariantStyle()]}>
      <Text style={styles.badgeText}>{status}</Text>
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
    borderRadius: StaffTheme.borderRadius.lg,
    padding: StaffTheme.spacing.lg,
    marginBottom: StaffTheme.spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.1)',
    ...StaffTheme.shadows.md,
    backdropFilter: 'blur(10px)',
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
    paddingHorizontal: StaffTheme.spacing.sm,
    paddingVertical: StaffTheme.spacing.xs,
    borderRadius: StaffTheme.borderRadius.full,
    alignSelf: 'flex-start',
  },
  
  badgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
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
    paddingHorizontal: StaffTheme.spacing.md,
    paddingVertical: StaffTheme.spacing.sm,
    borderRadius: StaffTheme.borderRadius.md,
  },
  
  actionButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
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
    paddingVertical: StaffTheme.spacing.md,
    borderRadius: StaffTheme.borderRadius.lg,
  },
  
  emptyActionText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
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
