import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, TextInput, Platform, useWindowDimensions } from 'react-native';
import { AppointmentFiltersProps, AppointmentStatus, AppointmentStatus as Status, isWeb, isMobile } from '../../sharedLogic/appointments';

const AppointmentFilters: React.FC<AppointmentFiltersProps> = ({
  filters,
  onFiltersChange,
  onReset,
  loading = false
}) => {
  const [showDateDropdown, setShowDateDropdown] = useState(false);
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

  const { width: windowWidth } = useWindowDimensions();
  const isSmallScreen = isWeb && windowWidth < 600;

  // Platform-specific styles
  const getPlatformStyles = () => {
    const baseStyles = {
      container: {
        backgroundColor: '#FFFFFF',
        paddingHorizontal: isWeb ? 24 : 16,
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#E5E7EB',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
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
      {/* Responsive Filter Row */}
      <View style={[styles.filterRow, isSmallScreen ? styles.filterRowStacked : platformStyles.filterRow]}> 
        <Text style={[styles.selectDateLabel, isSmallScreen && { marginBottom: 8 }]}>Select Date</Text>
        <View style={[{ flexDirection: isSmallScreen ? 'column' : 'row', gap: 8, alignItems: isSmallScreen ? 'flex-start' : 'center' }]}> 
          {/* Month Dropdown */}
          <View style={styles.filterDropdown}>
            <TouchableOpacity
              style={styles.dropdownButton}
              onPress={() => setShowDateDropdown(show => show === 'month' ? '' : 'month')}
              disabled={loading}
              accessibilityRole="button"
              accessible={true}
              {...(isWeb ? { 'aria-label': 'Select Month' } : {})}
            >
              <Text style={styles.dropdownButtonText}>{monthOptions.find(m => m.value === selectedMonth)?.label || 'Month'}</Text>
              <Text style={styles.dropdownIcon}>▼</Text>
            </TouchableOpacity>
            {showDateDropdown === 'month' && (
              <View style={styles.dropdownContent}>
                {monthOptions.map((month) => (
                  <TouchableOpacity
                    key={month.value}
                    style={styles.dropdownOption}
                    onPress={() => { handleMonthSelect(month.value); setShowDateDropdown(''); }}
                    accessibilityRole="button"
                    accessible={true}
                    {...(isWeb ? { 'aria-label': month.label } : {})}
                  >
                    <Text style={styles.dropdownOptionText}>{month.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
          {/* Year Dropdown */}
          <View style={styles.filterDropdown}>
            <TouchableOpacity
              style={styles.dropdownButton}
              onPress={() => setShowDateDropdown(show => show === 'year' ? '' : 'year')}
              disabled={loading}
              accessibilityRole="button"
              accessible={true}
              {...(isWeb ? { 'aria-label': 'Select Year' } : {})}
            >
              <Text style={styles.dropdownButtonText}>{selectedYear}</Text>
              <Text style={styles.dropdownIcon}>▼</Text>
            </TouchableOpacity>
            {showDateDropdown === 'year' && (
              <View style={styles.dropdownContent}>
                {yearOptions.map((year) => (
                  <TouchableOpacity
                    key={year.value}
                    style={styles.dropdownOption}
                    onPress={() => { handleYearSelect(year.value); setShowDateDropdown(''); }}
                    accessibilityRole="button"
                    accessible={true}
                    {...(isWeb ? { 'aria-label': year.label } : {})}
                  >
                    <Text style={styles.dropdownOptionText}>{year.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        </View>
      </View>
      {/* Responsive Tab Row */}
      <View
        style={[
          styles.tabContainer,
          platformStyles.tabContainer,
          isSmallScreen && styles.tabContainerScrollable
        ]}
        {...(isWeb && isSmallScreen ? {
          // @ts-ignore
          style: { ...styles.tabContainer, ...platformStyles.tabContainer, ...styles.tabContainerScrollable, overflow: 'auto', whiteSpace: 'nowrap' }
        } : {})}
      >
        {tabOptions.map((tab) => (
          <TouchableOpacity
            key={tab.value}
            style={[
              styles.tabButton,
              {
                backgroundColor: filters.status === tab.value ? tab.bgColor : '#F9FAFB',
                borderColor: filters.status === tab.value ? tab.color : '#E5E7EB',
                minWidth: isSmallScreen ? 120 : 100,
                maxWidth: 200,
                marginRight: isSmallScreen ? 8 : 0,
              }
            ]}
            onPress={() => handleTabSelect(tab.value)}
            disabled={loading}
            accessibilityRole="button"
            accessible={true}
            {...(isWeb ? { 'aria-label': tab.label } : {})}
          >
            <Text style={[
              styles.tabButtonText,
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
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  tabContainer: {
    flexDirection: 'row',
    gap: 8,
    flex: 1,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  tabButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  filterDropdown: {
    position: 'relative',
  },
  dropdownButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    minWidth: 80,
  },
  dropdownButtonText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#374151',
    marginRight: 4,
  },
  dropdownIcon: {
    fontSize: 10,
    color: '#6B7280',
  },
  dropdownContent: {
    position: 'absolute',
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
    maxHeight: 200,
  },
  dropdownSection: {
    padding: 8,
  },
  dropdownSectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 4,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  dropdownOption: {
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 4,
  },
  dropdownOptionText: {
    fontSize: 12,
    color: '#374151',
  },
  filterDropdownRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginBottom: 8,
  },
  filterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  dateInputContainer: {
    flex: 1,
    marginRight: 8,
  },
  dateInput: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    fontSize: 12,
    color: '#1F2937',
    minWidth: 140,
  },
  selectDateLabel: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
    marginRight: 8,
  },
  filterRowStacked: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 8,
  },
  tabContainerScrollable: {
    overflow: 'auto',
    whiteSpace: 'nowrap',
    flexWrap: 'nowrap',
  },
});

export default AppointmentFilters;
