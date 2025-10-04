import React, { useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, StyleSheet, Platform, useWindowDimensions } from 'react-native';
import { AppointmentFilters as AppointmentFiltersType, AppointmentStatus, UserRole } from '../../types/appointment.types';
import { appointmentTheme, getRoleTheme, commonStyles } from '../../theme';

interface AppointmentFiltersProps {
  filters: AppointmentFiltersType;
  onFiltersChange: (filters: AppointmentFiltersType) => void;
  onReset: () => void;
  loading?: boolean;
  userRole?: UserRole;
}

const AppointmentFilters: React.FC<AppointmentFiltersProps> = ({
  filters,
  onFiltersChange,
  onReset,
  loading = false,
  userRole = UserRole.PATIENT,
}) => {
  const { width: screenWidth } = useWindowDimensions();
  const isLargeScreen = screenWidth >= 1024;
  const isWeb = Platform.OS === 'web';
  const [showDateDropdown, setShowDateDropdown] = useState<"" | "month" | "year">("");
  const [selectedMonth, setSelectedMonth] = useState<string>(
    filters.dateFrom ? filters.dateFrom.split('-')[1] : (new Date().getMonth() + 1).toString().padStart(2, '0')
  );
  const [selectedYear, setSelectedYear] = useState<string>(
    filters.dateFrom ? filters.dateFrom.split('-')[0] : new Date().getFullYear().toString()
  );
  const [selectedDate, setSelectedDate] = useState<string>("");

  const tabOptions = [
    { value: 'PENDING', label: 'Pending', color: '#F59E0B', bgColor: '#FFFBEB' },
    { value: 'REJECTED', label: 'Rejected', color: '#EF4444', bgColor: '#FEF2F2' },
    { value: 'APPROVED', label: 'Approved', color: '#10B981', bgColor: '#ECFDF5' },
  ];

  // Generate month options
  const monthOptions = [
    { value: '01', label: 'January' },
    { value: '02', label: 'February' },
    { value: '03', label: 'March' },
    { value: '04', label: 'April' },
    { value: '05', label: 'May' },
    { value: '06', label: 'June' },
    { value: '07', label: 'July' },
    { value: '08', label: 'August' },
    { value: '09', label: 'September' },
    { value: '10', label: 'October' },
    { value: '11', label: 'November' },
    { value: '12', label: 'December' },
  ];

  // Generate year options (current year ± 2 years)
  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: 5 }, (_, i) => {
    const year = currentYear - 2 + i;
    return { value: year.toString(), label: year.toString() };
  });

  const handleTabSelect = (tabValue: string) => {
    onFiltersChange({ ...filters, status: tabValue as any });
  };

  const handleMonthSelect = (month: string) => {
    setSelectedMonth(month);
    const year = selectedYear;
    const firstDay = `${year}-${month}-01`;
    const lastDay = new Date(parseInt(year), parseInt(month), 0).toISOString().split('T')[0];
    onFiltersChange({
      ...filters,
      dateFrom: firstDay,
      dateTo: lastDay
    });
  };

  const handleYearSelect = (year: string) => {
    setSelectedYear(year);
    const month = selectedMonth;
    const firstDay = `${year}-${month}-01`;
    const lastDay = new Date(parseInt(year), parseInt(month), 0).toISOString().split('T')[0];
    onFiltersChange({
      ...filters,
      dateFrom: firstDay,
      dateTo: lastDay
    });
  };

  const handleDateInput = (date: string) => {
    setSelectedDate(date);
    onFiltersChange({
      ...filters,
      dateFrom: date,
      dateTo: date
    });
  };

  // Platform-specific styles
  const getPlatformStyles = () => {
    const baseStyles = {
      container: {
        backgroundColor: '#FFFFFF',
        paddingHorizontal: isWeb ? 20 : 16,
        paddingVertical: 16,
        // Match stats: reduce margins on small screens, none on large
        marginHorizontal: isLargeScreen ? 0 : 8,
        marginVertical: 8,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
      },
      headerRow: {
        flexDirection: 'row' as const,
        justifyContent: 'space-between' as const,
        alignItems: 'center' as const,
        marginBottom: 16,
      },
      tabContainer: {
        flexDirection: 'row' as const,
        gap: 8,
        flex: 1,
      },
      filterDropdown: {
        position: 'relative' as const,
      },
      dropdownButton: {
        flexDirection: 'row' as const,
        alignItems: 'center' as const,
        backgroundColor: '#F9FAFB',
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderRadius: 6,
        paddingVertical: 6,
        paddingHorizontal: 10,
        minWidth: 80,
      },
      dropdownContent: {
        position: 'absolute' as const,
        top: 35,
        right: 0,
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderRadius: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
        zIndex: 1000,
        minWidth: 120,
      }
    };

    return baseStyles;
  };

  const platformStyles = getPlatformStyles();

  return (
    <View style={[styles.container, platformStyles.container]}>
      {/* Filter Row - horizontal layout */}
      <View style={commonStyles.filterRow}> 
        <Text style={commonStyles.selectDateLabel}>Select Date</Text>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}> 
          {/* Month Dropdown */}
          <View style={commonStyles.filterDropdown}>
            <TouchableOpacity
              style={commonStyles.dropdownButton}
              onPress={() => setShowDateDropdown(showDateDropdown === 'month' ? '' : 'month')}
              disabled={loading}
              accessibilityRole="button"
              accessible={true}
              {...(isWeb ? { 'aria-label': 'Select Month' } : {})}
            >
              <Text style={commonStyles.dropdownButtonText}>{monthOptions.find(m => m.value === selectedMonth)?.label || 'Month'}</Text>
              <Text style={commonStyles.dropdownIcon}>▼</Text>
            </TouchableOpacity>
            {showDateDropdown === 'month' && (
              <View style={commonStyles.dropdownContent}>
                {monthOptions.map((month) => (
                  <TouchableOpacity
                    key={month.value}
                    style={commonStyles.dropdownOption}
                    onPress={() => { handleMonthSelect(month.value); setShowDateDropdown(''); }}
                    accessibilityRole="button"
                    accessible={true}
                    {...(isWeb ? { 'aria-label': month.label } : {})}
                  >
                    <Text style={commonStyles.dropdownOptionText}>{month.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
          {/* Year Dropdown */}
          <View style={commonStyles.filterDropdown}>
            <TouchableOpacity
              style={commonStyles.dropdownButton}
              onPress={() => setShowDateDropdown(showDateDropdown === 'year' ? '' : 'year')}
              disabled={loading}
              accessibilityRole="button"
              accessible={true}
              {...(isWeb ? { 'aria-label': 'Select Year' } : {})}
            >
              <Text style={commonStyles.dropdownButtonText}>{selectedYear}</Text>
              <Text style={commonStyles.dropdownIcon}>▼</Text>
            </TouchableOpacity>
            {showDateDropdown === 'year' && (
              <View style={commonStyles.dropdownContent}>
                {yearOptions.map((year) => (
                  <TouchableOpacity
                    key={year.value}
                    style={commonStyles.dropdownOption}
                    onPress={() => { handleYearSelect(year.value); setShowDateDropdown(''); }}
                    accessibilityRole="button"
                    accessible={true}
                    {...(isWeb ? { 'aria-label': year.label } : {})}
                  >
                    <Text style={commonStyles.dropdownOptionText}>{year.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        </View>
      </View>
      {/* Tab Row - always show all three */}
      <View
        style={[
          commonStyles.tabContainer,
          platformStyles.tabContainer
        ]}
      >
        {tabOptions.map((tab) => (
          <TouchableOpacity
            key={tab.value}
            style={[
              commonStyles.tabButton,
              {
                backgroundColor: filters.status === tab.value ? tab.bgColor : '#F9FAFB',
                borderColor: filters.status === tab.value ? tab.color : '#E5E7EB',
              }
            ]}
            onPress={() => handleTabSelect(tab.value)}
            disabled={loading}
            accessibilityRole="button"
            accessible={true}
            {...(isWeb ? { 'aria-label': tab.label } : {})}
          >
            <Text style={[
              commonStyles.tabButtonText,
              { color: filters.status === tab.value ? tab.color : '#6B7280' }
            ]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: appointmentTheme.borderRadius.lg,
    marginBottom: appointmentTheme.spacing.md,
    ...appointmentTheme.shadows.sm,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: appointmentTheme.spacing.md,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: appointmentTheme.typography.sizes.lg,
    fontWeight: appointmentTheme.typography.weights.semibold,
    marginRight: appointmentTheme.spacing.sm,
  },
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  badgeText: {
    color: appointmentTheme.colors.text.inverse,
    fontSize: appointmentTheme.typography.sizes.xs,
    fontWeight: appointmentTheme.typography.weights.bold,
  },
  expandIcon: {
    fontSize: appointmentTheme.typography.sizes.sm,
    fontWeight: appointmentTheme.typography.weights.bold,
  },
  content: {
    paddingHorizontal: appointmentTheme.spacing.md,
    paddingBottom: appointmentTheme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: appointmentTheme.colors.border,
  },
  filterSection: {
    marginBottom: appointmentTheme.spacing.md,
  },
  filterLabel: {
    fontSize: appointmentTheme.typography.sizes.sm,
    fontWeight: appointmentTheme.typography.weights.medium,
    color: appointmentTheme.colors.text.secondary,
    marginBottom: appointmentTheme.spacing.sm,
  },
  statusContainer: {
    flexDirection: 'row',
  },
  statusOption: {
    paddingHorizontal: appointmentTheme.spacing.md,
    paddingVertical: appointmentTheme.spacing.sm,
    borderRadius: appointmentTheme.borderRadius.md,
    borderWidth: 1,
    marginRight: appointmentTheme.spacing.sm,
    backgroundColor: appointmentTheme.colors.background.primary,
  },
  statusOptionActive: {
    backgroundColor: appointmentTheme.colors.background.secondary,
  },
  statusOptionText: {
    fontSize: appointmentTheme.typography.sizes.sm,
    color: appointmentTheme.colors.text.primary,
    fontWeight: appointmentTheme.typography.weights.medium,
  },
  searchInput: {
    borderWidth: 1,
    borderRadius: appointmentTheme.borderRadius.md,
    padding: appointmentTheme.spacing.sm,
    fontSize: appointmentTheme.typography.sizes.md,
    color: appointmentTheme.colors.text.primary,
    backgroundColor: appointmentTheme.colors.background.primary,
  },
  dateContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dateInputContainer: {
    flex: 1,
    marginRight: appointmentTheme.spacing.sm,
  },
  dateLabel: {
    fontSize: appointmentTheme.typography.sizes.xs,
    color: appointmentTheme.colors.text.secondary,
    marginBottom: appointmentTheme.spacing.xs,
  },
  dateInput: {
    borderWidth: 1,
    borderRadius: appointmentTheme.borderRadius.md,
    padding: appointmentTheme.spacing.sm,
    fontSize: appointmentTheme.typography.sizes.sm,
    color: appointmentTheme.colors.text.primary,
    backgroundColor: appointmentTheme.colors.background.primary,
  },
  resetButton: {
    paddingVertical: appointmentTheme.spacing.sm,
    paddingHorizontal: appointmentTheme.spacing.md,
    borderRadius: appointmentTheme.borderRadius.md,
    alignItems: 'center',
    marginTop: appointmentTheme.spacing.sm,
  },
  resetButtonText: {
    color: appointmentTheme.colors.text.inverse,
    fontSize: appointmentTheme.typography.sizes.sm,
    fontWeight: appointmentTheme.typography.weights.medium,
  },
});

export default AppointmentFilters;
