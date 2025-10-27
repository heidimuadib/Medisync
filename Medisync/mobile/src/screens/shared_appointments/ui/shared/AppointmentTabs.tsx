import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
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
  const [isExpanded, setIsExpanded] = useState(false);

  // Define the two sets of tabs
  const primaryTabs = tabs.filter(tab => tab.id === 'pending' || tab.id === 'approved');
  const secondaryTabs = tabs.filter(tab => tab.id === 'today' || tab.id === 'past');

  const renderTab = (tab: AppointmentTab) => {
    const isActive = activeTab === tab.id;
    const tabColor = tab.color || appointmentTheme.colors.primary;
    const tabBgColor = tab.bgColor || appointmentTheme.colors.background.secondary;

    return (
      <TouchableOpacity
        key={tab.id}
        style={[
          styles.tab,
          isActive && styles.activeTab,
          isActive && { backgroundColor: tabBgColor, borderColor: tabColor }
        ]}
        onPress={() => onTabChange(tab.id)}
        activeOpacity={0.7}
      >
        <Text
          style={[
            styles.tabText,
            isActive && styles.activeTabText,
            isActive && { color: tabColor }
          ]}
        >
          {tab.label}
        </Text>
        {showCounts && tab.count !== undefined && (
          <View
            style={[
              styles.countBadge,
              isActive && { backgroundColor: tabColor }
            ]}
          >
            <Text
              style={[
                styles.countText,
                isActive && { color: '#fff' }
              ]}
            >
              {tab.count}
            </Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const handleSwitchPress = () => {
    setIsExpanded(!isExpanded);
    // Switch to the first tab of the new set
    if (!isExpanded) {
      // Switching to secondary tabs (Today/Past)
      const firstSecondaryTab = secondaryTabs[0];
      if (firstSecondaryTab) {
        onTabChange(firstSecondaryTab.id);
      }
    } else {
      // Switching to primary tabs (Pending/Approved)
      const firstPrimaryTab = primaryTabs[0];
      if (firstPrimaryTab) {
        onTabChange(firstPrimaryTab.id);
      }
    }
  };

  return (
    <View style={styles.outerContainer}>
      <View style={styles.container}>
        {/* Single row with tabs and switch button */}
        <View style={styles.tabsRow}>
          {/* Show either primary or secondary tabs */}
          {(isExpanded ? secondaryTabs : primaryTabs).map(renderTab)}
          
          {/* Switch button */}
          <TouchableOpacity
            style={styles.switchButton}
            onPress={handleSwitchPress}
            activeOpacity={0.7}
          >
            <Text style={styles.switchButtonText}>
              🔄
            </Text>
          </TouchableOpacity>

          {/* Add (+) button */}
          {onAdd && (
            <TouchableOpacity
              style={styles.addButton}
              onPress={onAdd}
              activeOpacity={0.7}
            >
              <Text style={styles.addButtonText}>+</Text>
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
    borderRadius: appointmentTheme.borderRadius.sm,
    borderWidth: 1,
    borderColor: 'transparent',
    marginHorizontal: appointmentTheme.spacing.xs,
  },
  activeTab: {
    borderWidth: 1,
  },
  tabText: {
    fontSize: 12, // was appointmentTheme.typography.body.fontSize
    fontWeight: '400', // was appointmentTheme.typography.body.fontWeight
    color: appointmentTheme.colors.text.muted,
    textAlign: 'center',
  },
  activeTabText: {
    fontWeight: '600', // was appointmentTheme.typography.h4.fontWeight
    fontSize: 12, // match small
  },
  countBadge: {
    backgroundColor: appointmentTheme.colors.border,
    borderRadius: appointmentTheme.borderRadius.sm,
    paddingHorizontal: appointmentTheme.spacing.xs,
    paddingVertical: 2,
    marginLeft: appointmentTheme.spacing.xs,
    minWidth: 20,
    alignItems: 'center',
  },
  countText: {
    fontSize: appointmentTheme.typography.caption.fontSize,
    fontWeight: appointmentTheme.typography.caption.fontWeight,
    color: appointmentTheme.colors.text.muted,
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

export default AppointmentTabs;
