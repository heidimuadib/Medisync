import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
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
}

const AppointmentTabs: React.FC<AppointmentTabsProps> = ({
  tabs,
  activeTab,
  onTabChange,
  variant = 'default',
  showCounts = true
}) => {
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

  if (variant === 'scrollable') {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollableContainer}
      >
        {tabs.map(renderTab)}
      </ScrollView>
    );
  }

  return (
    <View style={styles.container}>
      {tabs.map(renderTab)}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: appointmentTheme.colors.background.primary,
    borderRadius: appointmentTheme.borderRadius.md,
    padding: appointmentTheme.spacing.xs,
    marginBottom: appointmentTheme.spacing.md,
  },
  scrollableContainer: {
    paddingHorizontal: appointmentTheme.spacing.sm,
    marginBottom: appointmentTheme.spacing.md,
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
    fontSize: appointmentTheme.typography.body.fontSize,
    fontWeight: appointmentTheme.typography.body.fontWeight,
    color: appointmentTheme.colors.text.muted,
    textAlign: 'center',
  },
  activeTabText: {
    fontWeight: appointmentTheme.typography.h4.fontWeight,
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
});

export default AppointmentTabs;
