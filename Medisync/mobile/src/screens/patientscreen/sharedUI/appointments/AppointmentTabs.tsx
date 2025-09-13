import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

export type AppointmentTab = 'pending' | 'approved' | 'today';

interface AppointmentTabsProps {
  activeTab: AppointmentTab;
  onTabChange: (tab: AppointmentTab) => void;
  showTodaySwitch?: boolean;
  showTodayOnly?: boolean;
  onTodaySwitch?: (showToday: boolean) => void;
}

const AppointmentTabs: React.FC<AppointmentTabsProps> = ({
  activeTab,
  onTabChange,
  showTodaySwitch = true,
  showTodayOnly = false,
  onTodaySwitch
}) => {
  const handleTodaySwitch = () => {
    if (showTodayOnly) {
      // If currently showing today, switch back to pending
      onTabChange('pending');
      onTodaySwitch?.(false);
    } else {
      // If not showing today, switch to today tab
      onTabChange('today');
      onTodaySwitch?.(true);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.tabContainer}>
        {showTodayOnly ? (
          <TouchableOpacity
            style={[styles.tab, activeTab === 'today' && styles.activeTab]}
            onPress={() => onTabChange('today')}
            activeOpacity={0.7}
          >
            <Text style={[styles.tabText, activeTab === 'today' && styles.activeTabText]}>
              Today
            </Text>
          </TouchableOpacity>
        ) : (
          <>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'pending' && styles.activeTab]}
              onPress={() => onTabChange('pending')}
              activeOpacity={0.7}
            >
              <Text style={[styles.tabText, activeTab === 'pending' && styles.activeTabText]}>
                Pending
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.tab, activeTab === 'approved' && styles.activeTab]}
              onPress={() => onTabChange('approved')}
              activeOpacity={0.7}
            >
              <Text style={[styles.tabText, activeTab === 'approved' && styles.activeTabText]}>
                Approved
              </Text>
            </TouchableOpacity>
          </>
        )}
      </View>
      
       {showTodaySwitch && (
         <TouchableOpacity
           style={[styles.todaySwitch, showTodayOnly && styles.todaySwitchActive]}
           onPress={handleTodaySwitch}
           activeOpacity={0.7}
         >
           <Text style={[styles.shuffleIcon, showTodayOnly && styles.shuffleIconActive]}>
             ⇄
           </Text>
         </TouchableOpacity>
       )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 4,
  },
  tab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    minWidth: 80,
    alignItems: 'center',
  },
  activeTab: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  activeTabText: {
    color: '#111827',
  },
   todaySwitch: {
     width: 36,
     height: 36,
     borderRadius: 18,
     backgroundColor: '#F3F4F6',
     borderWidth: 1,
     borderColor: '#D1D5DB',
     justifyContent: 'center',
     alignItems: 'center',
   },
   todaySwitchActive: {
     backgroundColor: '#3B82F6',
     borderColor: '#3B82F6',
   },
   shuffleIcon: {
     fontSize: 18,
     fontWeight: 'bold',
     color: '#6B7280',
   },
   shuffleIconActive: {
     color: '#FFFFFF',
   },
});

export default AppointmentTabs;
