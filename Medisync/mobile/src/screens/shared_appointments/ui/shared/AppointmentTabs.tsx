import React, { useMemo, useCallback, memo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { RefreshCw, Plus } from 'lucide-react-native';
import { appointmentTheme } from '../../theme';

export interface AppointmentTab {
  id: string;
  label: string;
  count?: number;
  color?: string;
  bgColor?: string;
}

interface AppointmentTabsProps {
  tabs: AppointmentTab[];
  activeTab: string;
  onTabChange: (tabId: string) => void;
  variant?: 'default' | 'compact' | 'scrollable';
  showCounts?: boolean;
  onAdd?: () => void; // NEW
}

const AppointmentTabs: React.FC<AppointmentTabsProps> = ({
  tabs,
  activeTab,
  onTabChange,
  variant = 'default',
  showCounts = true,
  onAdd // NEW
}) => {
  // Memoize tab filtering to prevent recalculation
  const { primaryTabs, secondaryTabs } = useMemo(() => ({
    primaryTabs: tabs.filter(tab => tab.id === 'pending' || tab.id === 'approved'),
    secondaryTabs: tabs.filter(tab => tab.id === 'today' || tab.id === 'past')
  }), [tabs]);

  // Memoize tab renderer to prevent lag on filter switches
  const renderTab = useCallback((tab: AppointmentTab) => {
    const isActive = activeTab === tab.id;
    const tabColor = tab.color || appointmentTheme.colors.primary;
    const activeBgColor = '#EFF6FF'; // Light blue background for active tab

    return (
      <TouchableOpacity
        key={tab.id}
        style={[
          styles.tab,
          isActive ? styles.activeTab : styles.inactiveTab,
          isActive && { backgroundColor: activeBgColor, borderColor: tabColor }
        ]}
        onPress={() => onTabChange(tab.id)}
        activeOpacity={0.7}
      >
        <Text
          style={[
            styles.tabText,
            isActive ? styles.activeTabText : styles.inactiveTabText
          ]}
        >
          {tab.label}
        </Text>
        {showCounts && tab.count !== undefined && (
          <View
            style={[
              styles.countBadge,
              isActive ? { backgroundColor: tabColor } : styles.inactiveCountBadge
            ]}
          >
            <Text
              style={[
                styles.countText,
                isActive ? { color: '#fff' } : styles.inactiveCountText
              ]}
            >
              {tab.count}
            </Text>
          </View>
        )}
      </TouchableOpacity>
    );
  }, [activeTab, onTabChange, showCounts]);

  // Determine which set of tabs to show based on activeTab
  const showingSecondary = useMemo(
    () => activeTab === 'today' || activeTab === 'past',
    [activeTab]
  );

  const visibleTabs = useMemo(
    () => (showingSecondary ? secondaryTabs : primaryTabs),
    [showingSecondary, primaryTabs, secondaryTabs]
  );

  const renderedTabs = useMemo(
    () => visibleTabs.map(renderTab),
    [visibleTabs, renderTab]
  );

  // Switch button toggles between first primary and first secondary tab
  const handleSwitchPress = useCallback(() => {
    if (showingSecondary) {
      const firstPrimaryTab = primaryTabs[0];
      if (firstPrimaryTab) {
        onTabChange(firstPrimaryTab.id);
      }
    } else {
      const firstSecondaryTab = secondaryTabs[0];
      if (firstSecondaryTab) {
        onTabChange(firstSecondaryTab.id);
      }
    }
  }, [showingSecondary, primaryTabs, secondaryTabs, onTabChange]);

  return (
    <View style={styles.outerContainer}>
      <View style={styles.container}>
        {/* Single row with tabs and switch button */}
        <View style={styles.tabsRow}>
          {/* Show either primary or secondary tabs - derived from activeTab */}
          {renderedTabs}
          
          {/* Switch button */}
          <TouchableOpacity
            style={styles.switchButton}
            onPress={handleSwitchPress}
            activeOpacity={0.7}
          >
            <RefreshCw size={18} {...({ color: '#6B7280' } as any)} />
          </TouchableOpacity>

          {/* Add (+) button */}
          {onAdd && (
            <TouchableOpacity
              style={styles.addButton}
              onPress={onAdd}
              activeOpacity={0.7}
            >
              <Plus size={24} {...({ color: '#fff' } as any)} />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  outerContainer: {
    paddingHorizontal: appointmentTheme.spacing.md,
    paddingVertical: appointmentTheme.spacing.sm,
    backgroundColor: '#F9FAFB',
    borderRadius: appointmentTheme.borderRadius.lg,
    marginHorizontal: 12,
    marginBottom: appointmentTheme.spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  container: {
    backgroundColor: appointmentTheme.colors.background.primary,
    borderRadius: appointmentTheme.borderRadius.md,
    padding: appointmentTheme.spacing.xs,
  },
  tabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: appointmentTheme.spacing.sm,
    paddingHorizontal: appointmentTheme.spacing.md,
    borderRadius: appointmentTheme.borderRadius.md,
    borderWidth: 1,
    marginHorizontal: appointmentTheme.spacing.xs,
  },
  activeTab: {
    borderWidth: 1.5,
    borderColor: appointmentTheme.colors.primary,
    backgroundColor: '#EFF6FF',
  },
  inactiveTab: {
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  tabText: {
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'center',
  },
  activeTabText: {
    fontWeight: '700',
    fontSize: 13,
    color: appointmentTheme.colors.primary,
  },
  inactiveTabText: {
    fontWeight: '500',
    color: '#6B7280',
  },
  countBadge: {
    backgroundColor: appointmentTheme.colors.primary,
    borderRadius: appointmentTheme.borderRadius.full,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginLeft: appointmentTheme.spacing.xs,
    minWidth: 22,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inactiveCountBadge: {
    backgroundColor: '#E5E7EB',
  },
  countText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  inactiveCountText: {
    color: '#6B7280',
    fontWeight: '600',
  },
  switchButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: appointmentTheme.colors.background.secondary,
    borderWidth: 1,
    borderColor: appointmentTheme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: appointmentTheme.spacing.xs,
    marginRight: appointmentTheme.spacing.xs,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  switchButtonText: {
    fontSize: 18,
    fontWeight: '600',
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  addButtonText: {
    fontSize: 24,
    color: '#fff',
    fontWeight: 'bold',
    marginTop: -2,
  },
});

// Memoize AppointmentTabs to prevent re-renders when switching tabs
export default memo(AppointmentTabs, (prevProps: AppointmentTabsProps, nextProps: AppointmentTabsProps) => {
  // Only re-render if tabs or activeTab changes
  if (
    prevProps.activeTab !== nextProps.activeTab ||
    prevProps.tabs.length !== nextProps.tabs.length ||
    prevProps.onTabChange !== nextProps.onTabChange ||
    prevProps.variant !== nextProps.variant ||
    prevProps.showCounts !== nextProps.showCounts ||
    prevProps.onAdd !== nextProps.onAdd
  ) {
    return false;
  }

  // Check all tabs for id/count changes, not just the first one
  for (let i = 0; i < prevProps.tabs.length; i++) {
    const prevTab = prevProps.tabs[i];
    const nextTab = nextProps.tabs[i];
    if (!nextTab || prevTab.id !== nextTab.id || prevTab.count !== nextTab.count) {
      return false;
    }
  }

  // Props are effectively the same; skip re-render
  return true;
});
