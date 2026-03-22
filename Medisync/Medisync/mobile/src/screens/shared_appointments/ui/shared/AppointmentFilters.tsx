import React, { useEffect, useState, memo, useMemo, useCallback } from 'react';
import { View, Text, TouchableOpacity, TextInput, StyleSheet, Platform, useWindowDimensions, Modal, FlatList } from 'react-native';
import { AppointmentFilters as AppointmentFiltersType, AppointmentStatus, UserRole } from '../../types/appointment.types';
import { appointmentTheme, getRoleTheme, commonStyles } from '../../theme';

interface AppointmentFiltersProps {
  filters: AppointmentFiltersType;
  onFiltersChange: (filters: AppointmentFiltersType) => void;
  onReset: () => void;
  loading?: boolean;
  userRole?: UserRole;
  doctors?: Array<{ id: string; firstName: string; lastName: string; specialization?: string }>;
  patients?: Array<{ id: string; firstName: string; lastName: string }>;
  onCreateAppointment?: () => void;
  onViewModeChange?: (mode: 'card' | 'calendar') => void;
  onMonthYearChange?: (month: number, year: number) => void;
}

const AppointmentFilters = memo<AppointmentFiltersProps>(({
  filters,
  onFiltersChange,
  onReset,
  loading = false,
  userRole = UserRole.PATIENT,
  doctors = [],
  patients = [],
  onCreateAppointment,
  onViewModeChange,
  onMonthYearChange,
}) => {
  const { width: screenWidth } = useWindowDimensions();
  const isLargeScreen = screenWidth >= 1024;
  const isWeb = Platform.OS === 'web';
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  const [showMonthDropdown, setShowMonthDropdown] = useState(false);
  const [showYearDropdown, setShowYearDropdown] = useState(false);
  const [showViewModeDropdown, setShowViewModeDropdown] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<string>(filters.status || '');
  const [selectedMonth, setSelectedMonth] = useState<string>(
    filters.dateFrom ? filters.dateFrom.split('-')[1] : 'ALL'
  );
  const [selectedYear, setSelectedYear] = useState<string>(
    filters.dateFrom ? filters.dateFrom.split('-')[0] : new Date().getFullYear().toString()
  );
  const [viewMode, setViewMode] = useState<'card' | 'calendar'>('card');

  // Sync local controls from external filters (prevents label desync)
  useEffect(() => {
    // Status
    setSelectedStatus(filters.status || '');

    // Year and Month
    const df = filters.dateFrom;
    const dt = filters.dateTo;
    if (df && dt) {
      const yFrom = df.split('-')[0];
      const yTo = dt.split('-')[0];
      if (yFrom === yTo) {
        setSelectedYear(yFrom);
        // Full-year range → All Months
        if (df.endsWith('-01-01') && dt.endsWith('-12-31')) {
          setSelectedMonth('ALL');
        } else {
          // Specific month from dateFrom
          const m = df.split('-')[1];
          if (m) setSelectedMonth(m);
        }
      }
    }
  }, [filters, userRole]);



  // Status options
  const statusOptions = [
    { value: '', label: 'All' },
    { value: 'PENDING', label: 'Pending' },
    { value: 'APPROVED', label: 'Approved' },
    { value: 'REJECTED', label: 'Rejected' },
    { value: 'SCHEDULED', label: 'Scheduled' },
    { value: 'COMPLETED', label: 'Completed' },
    { value: 'CANCELLED', label: 'Cancelled' },
    { value: 'REJECTED,CANCELLED', label: 'Rejected/Cancelled' },
    { value: 'NO_SHOW', label: 'No Show' },
    { value: 'EXPIRED', label: 'Expired' },
  ];

  // Month options
  const monthOptions = [
    { value: 'ALL', label: 'All Months' },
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

  // Year options (current year ± 2 years)
  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: 5 }, (_, i) => {
    const year = currentYear + i;
    return { value: year.toString(), label: year.toString() };
  });



  // Handler functions
  const handleStatusSelect = (status: string) => {
    setSelectedStatus(status);
    onFiltersChange({
      ...filters,
      status: status as any
    });
    setShowStatusDropdown(false);
  };

  const handleMonthSelect = (month: string) => {
    setSelectedMonth(month);
    if (month === 'ALL') {
      // All months of selectedYear
      const firstDay = `${selectedYear}-01-01`;
      const lastDay = `${selectedYear}-12-31`;
      onFiltersChange({
        ...filters,
        dateFrom: firstDay,
        dateTo: lastDay,
      });
    } else {
      updateDateFilter(month, selectedYear);
      if (onMonthYearChange) {
        onMonthYearChange(parseInt(month) - 1, parseInt(selectedYear));
      }
    }
    setShowMonthDropdown(false);
  };

  const handleYearSelect = (year: string) => {
    setSelectedYear(year);
    if (selectedMonth === 'ALL') {
      // All months of this year
      const firstDay = `${year}-01-01`;
      const lastDay = `${year}-12-31`;
      onFiltersChange({
        ...filters,
        dateFrom: firstDay,
        dateTo: lastDay,
      });
    } else {
      updateDateFilter(selectedMonth, year);
      if (onMonthYearChange) {
        onMonthYearChange(parseInt(selectedMonth) - 1, parseInt(year));
      }
    }
    setShowYearDropdown(false);
  };

  const updateDateFilter = (month: string, year: string) => {
    const firstDay = `${year}-${month}-01`;
    const lastDay = new Date(parseInt(year), parseInt(month), 0).toISOString().split('T')[0];

    onFiltersChange({
      ...filters,
      dateFrom: firstDay,
      dateTo: lastDay
    });
  };

  const handleViewModeChange = (mode: 'card' | 'calendar') => {
    setViewMode(mode);

    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth(); // 0-based

    if (mode === 'calendar') {
      // Default filters to current month, and sync local month/year pickers
      const monthStr = String(m + 1).padStart(2, '0');
      const firstDay = `${y}-${monthStr}-01`;
      const lastDay = new Date(y, m + 1, 0).toISOString().split('T')[0];

      setSelectedMonth(monthStr);
      setSelectedYear(String(y));

      // Immediately update filters - create new object to avoid stale state
      const newFilters = { ...filters };
      newFilters.dateFrom = firstDay;
      newFilters.dateTo = lastDay;
      onFiltersChange(newFilters);

      if (onMonthYearChange) {
        onMonthYearChange(m, y);
      }
    } else {
      // Card View -> All Months of the selected year instead of clearing everything
      const y = selectedYear || String(new Date().getFullYear());
      const firstDay = `${y}-01-01`;
      const lastDay = `${y}-12-31`;

      const newFilters = { ...filters };
      newFilters.dateFrom = firstDay;
      newFilters.dateTo = lastDay;
      onFiltersChange(newFilters);

      // Represent "All Months" in the local dropdown
      setSelectedMonth('ALL');
      setSelectedYear(y);
    }

    if (onViewModeChange) {
      onViewModeChange(mode);
    }
  };

  const handleResetAll = () => {
    setSelectedStatus('');
    setSelectedMonth('ALL');
    setSelectedYear(new Date().getFullYear().toString());
    setViewMode('card');
    onFiltersChange({
      ...filters,
      status: '' as any,
      dateFrom: `${new Date().getFullYear()}-01-01`,
      dateTo: `${new Date().getFullYear()}-12-31`,
    });
  };

  // Remove Show All logic entirely per new requirements

  // Platform-specific styles
  const getPlatformStyles = () => {
    const baseStyles = {
      container: {
        backgroundColor: '#FFFFFF',
        paddingHorizontal: isWeb ? 16 : 14,
        paddingVertical: 10,
        marginHorizontal: isLargeScreen ? 0 : 12,
        marginTop: 4,
        marginBottom: 0,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#f1f5f9',
        shadowColor: '#64748b',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
      },
      headerRow: {
        flexDirection: 'row' as const,
        justifyContent: 'space-between' as const,
        alignItems: 'center' as const,
        marginBottom: 10,
      },
      tabContainer: {
        flexDirection: 'row' as const,
        gap: 6,
        flex: 1,
      },
      filterDropdown: {
        position: 'relative' as const,
      },
      dropdownButton: {
        flexDirection: 'row' as const,
        alignItems: 'center' as const,
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 10,
        paddingVertical: 8,
        paddingHorizontal: 12,
        minWidth: 88,
        shadowColor: '#64748b',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
      },
      dropdownContent: {
        position: 'absolute' as const,
        top: 40,
        right: 0,
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 12,
        shadowColor: '#64748b',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 4,
        zIndex: 1000,
        minWidth: 140,
        padding: 4,
      }
    };

    return baseStyles;
  };

  const platformStyles = getPlatformStyles();

  // Staff-specific filter layout (Month, Year, Status with built-in "All" options)
  if (userRole === UserRole.STAFF) {
    return (
      <View style={[styles.container, platformStyles.container]}>
        {/* First Row: Month + Year */}
        <View style={styles.firstRow}>
          {/* Month Dropdown */}
          <View style={styles.dropdownContainerFlex}>
            <TouchableOpacity
              style={styles.dropdownButton}
              onPress={() => setShowMonthDropdown(!showMonthDropdown)}
              disabled={loading}
              accessibilityRole="button"
              accessible={true}
              {...(isWeb ? { 'aria-label': 'Select Month' } : {})}
            >
              <Text style={styles.dropdownButtonText}>
                {monthOptions.find(m => m.value === selectedMonth)?.label || 'All Months'}
              </Text>
              <Text style={styles.dropdownIcon}>▼</Text>
            </TouchableOpacity>
            {showMonthDropdown && (
              <Modal
                transparent={true}
                visible={showMonthDropdown}
                animationType="fade"
                onRequestClose={() => setShowMonthDropdown(false)}
              >
                <TouchableOpacity
                  style={styles.modalOverlay}
                  activeOpacity={1}
                  onPress={() => setShowMonthDropdown(false)}
                >
                  <View
                    style={styles.modalContent}
                    onStartShouldSetResponder={() => true}
                    onResponderTerminationRequest={() => false}
                  >
                    {monthOptions.map((option) => (
                      <TouchableOpacity
                        key={option.value}
                        style={[
                          styles.modalOption,
                          selectedMonth === option.value && { backgroundColor: '#3b82f6' }
                        ]}
                        onPress={(e) => {
                          e.stopPropagation();
                          handleMonthSelect(option.value);
                        }}
                        activeOpacity={0.7}
                        accessibilityRole="button"
                        accessible={true}
                        {...(isWeb ? { 'aria-label': option.label } : {})}
                      >
                        <Text style={[
                          styles.modalOptionText,
                          selectedMonth === option.value && { color: '#ffffff', fontWeight: 'bold' }
                        ]}>{option.label}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </TouchableOpacity>
              </Modal>
            )}
          </View>

          {/* Year Dropdown */}
          <View style={styles.dropdownContainerFlex}>
            <TouchableOpacity
              style={styles.dropdownButton}
              onPress={() => setShowYearDropdown(!showYearDropdown)}
              disabled={loading}
              accessibilityRole="button"
              accessible={true}
              {...(isWeb ? { 'aria-label': 'Select Year' } : {})}
            >
              <Text style={styles.dropdownButtonText}>
                {selectedYear || 'Year'}
              </Text>
              <Text style={styles.dropdownIcon}>▼</Text>
            </TouchableOpacity>
            {showYearDropdown && (
              <Modal
                transparent={true}
                visible={showYearDropdown}
                animationType="fade"
                onRequestClose={() => setShowYearDropdown(false)}
              >
                <TouchableOpacity
                  style={styles.modalOverlay}
                  activeOpacity={1}
                  onPress={() => setShowYearDropdown(false)}
                >
                  <View style={styles.modalContent}>
                    <FlatList
                      data={yearOptions}
                      keyExtractor={(item) => item.value}
                      renderItem={({ item: option }) => (
                        <TouchableOpacity
                          style={[
                            styles.modalOption,
                            selectedYear === option.value && { backgroundColor: '#3b82f6' }
                          ]}
                          onPress={() => handleYearSelect(option.value)}
                          accessibilityRole="button"
                          accessible={true}
                          {...(isWeb ? { 'aria-label': option.label } : {})}
                        >
                          <Text style={[
                            styles.modalOptionText,
                            selectedYear === option.value && { color: '#ffffff', fontWeight: 'bold' }
                          ]}>{option.label}</Text>
                        </TouchableOpacity>
                      )}
                      initialNumToRender={3}
                      maxToRenderPerBatch={2}
                      windowSize={3}
                      removeClippedSubviews={true}
                      nestedScrollEnabled={true}
                      style={{ flexGrow: 0 }}
                    />
                  </View>
                </TouchableOpacity>
              </Modal>
            )}
          </View>
        </View>

        {/* Second Row: View Mode + Create Button */}
        <View style={styles.secondRow}>
          {/* View Mode Dropdown */}
          <View style={styles.dropdownContainerFlex}>
            <TouchableOpacity
              style={styles.dropdownButton}
              onPress={() => setShowViewModeDropdown(!showViewModeDropdown)}
              disabled={loading}
              accessibilityRole="button"
              accessible={true}
              {...(isWeb ? { 'aria-label': 'Select View Mode' } : {})}
            >
              <Text style={styles.dropdownButtonText}>
                {viewMode === 'card' ? 'Card View' : 'Calendar View'}
              </Text>
              <Text style={styles.dropdownIcon}>▼</Text>
            </TouchableOpacity>
            {showViewModeDropdown && (
              <Modal
                transparent={true}
                visible={showViewModeDropdown}
                animationType="fade"
                onRequestClose={() => setShowViewModeDropdown(false)}
              >
                <TouchableOpacity
                  style={styles.modalOverlay}
                  activeOpacity={1}
                  onPress={() => setShowViewModeDropdown(false)}
                >
                  <View style={styles.modalContent}>
                    <TouchableOpacity
                      style={styles.modalOption}
                      onPress={() => {
                        handleViewModeChange('card');
                        setShowViewModeDropdown(false);
                      }}
                      accessibilityRole="button"
                      accessible={true}
                    >
                      <Text style={[
                        styles.modalOptionText,
                        viewMode === 'card' && { color: '#3B82F6', fontWeight: 'bold' }
                      ]}>Card View</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.modalOption}
                      onPress={() => {
                        handleViewModeChange('calendar');
                        setShowViewModeDropdown(false);
                      }}
                      accessibilityRole="button"
                      accessible={true}
                    >
                      <Text style={[
                        styles.modalOptionText,
                        viewMode === 'calendar' && { color: '#3B82F6', fontWeight: 'bold' }
                      ]}>Calendar View</Text>
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              </Modal>
            )}
          </View>

          {/* Create Button */}
          <View style={styles.dropdownContainerFlex}>
            <TouchableOpacity
              style={styles.createButton}
              onPress={onCreateAppointment}
              accessibilityRole="button"
              accessible={true}
              {...(isWeb ? { 'aria-label': 'Add Appointment' } : {})}
            >
              <Text style={styles.createButtonLabel}>Add Appointment</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  // Patient filter layout (add floating action button + neumorphic styles)
  if (userRole === UserRole.PATIENT) {
    return (
      <View style={[styles.container, platformStyles.container, {
        backgroundColor: 'rgba(255,255,255,0.77)',
        borderRadius: 14,
        shadowColor: '#60a5fa',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.10,
        shadowRadius: 16,
        elevation: 8,
        borderWidth: 1,
        borderColor: '#e0e7ef',
        marginBottom: 24
      }]}>
        {/* First Row: Month + Year chips (glassy) */}
        <View style={[styles.firstRow, { marginBottom: 2 }]}>
          <View style={styles.dropdownContainerFlex}>
            <TouchableOpacity
              style={[
                styles.dropdownButton,
                {
                  backgroundColor: '#f1f5f9',
                  borderRadius: 10,
                  borderWidth: 1.5,
                  borderColor: '#bae6fd',
                  shadowColor: '#0ea5e9',
                  shadowOpacity: 0.10,
                  shadowRadius: 6,
                  flexDirection: 'row',
                  alignItems: 'center'
                },
              ]}
              onPress={() => setShowMonthDropdown(!showMonthDropdown)}
              disabled={loading}
              accessibilityRole="button"
              accessible={true}
              {...(isWeb ? { 'aria-label': 'Select Month' } : {})}
            >
              <Text style={{ fontSize: 15, color: '#0369a1', fontWeight: 'bold', marginRight: 6 }}>
                📅
              </Text>
              <Text style={styles.dropdownButtonText}>
                {monthOptions.find(m => m.value === selectedMonth)?.label || 'Month'}
              </Text>
              <Text style={[styles.dropdownIcon, { color: '#0ea5e9' }]}>▼</Text>
            </TouchableOpacity>
            {/* Month modal unchanged below */}
            {showMonthDropdown && (
              <Modal
                transparent={true}
                visible={showMonthDropdown}
                animationType="fade"
                onRequestClose={() => setShowMonthDropdown(false)}
              >
                <TouchableOpacity
                  style={styles.modalOverlay}
                  activeOpacity={1}
                  onPress={() => setShowMonthDropdown(false)}
                >
                  <View
                    style={styles.modalContent}
                    onStartShouldSetResponder={() => true}
                    onResponderTerminationRequest={() => false}
                  >
                    {monthOptions.map((option) => (
                      <TouchableOpacity
                        key={option.value}
                        style={[
                          styles.modalOption,
                          selectedMonth === option.value && { backgroundColor: '#3b82f6' }
                        ]}
                        onPress={(e) => {
                          e.stopPropagation();
                          handleMonthSelect(option.value);
                        }}
                        activeOpacity={0.7}
                        accessibilityRole="button"
                        accessible={true}
                        {...(isWeb ? { 'aria-label': option.label } : {})}
                      >
                        <Text style={[
                          styles.modalOptionText,
                          selectedMonth === option.value && { color: '#ffffff', fontWeight: 'bold' }
                        ]}>{option.label}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </TouchableOpacity>
              </Modal>
            )}
          </View>
          {/* Year Dropdown using same style, with a calendar emoji */}
          <View style={styles.dropdownContainerFlex}>
            <TouchableOpacity
              style={[
                styles.dropdownButton,
                {
                  backgroundColor: '#f1f5f9',
                  borderRadius: 10,
                  borderWidth: 1.5,
                  borderColor: '#bae6fd',
                  shadowColor: '#0ea5e9',
                  shadowOpacity: 0.1,
                  shadowRadius: 6,
                  flexDirection: 'row',
                  alignItems: 'center'
                }
              ]}
              onPress={() => setShowYearDropdown(!showYearDropdown)}
              disabled={loading}
              accessibilityRole="button"
              accessible={true}
              {...(isWeb ? { 'aria-label': 'Select Year' } : {})}
            >
              <Text style={{ fontSize: 15, color: '#0369a1', fontWeight: 'bold', marginRight: 6 }}>
                🗓️
              </Text>
              <Text style={styles.dropdownButtonText}>
                {selectedYear || 'Year'}
              </Text>
              <Text style={[styles.dropdownIcon, { color: '#0ea5e9' }]}>▼</Text>
            </TouchableOpacity>
            {/* Year modal unchanged below */}
            {showYearDropdown && (
              <Modal
                transparent={true}
                visible={showYearDropdown}
                animationType="fade"
                onRequestClose={() => setShowYearDropdown(false)}
              >
                <TouchableOpacity
                  style={styles.modalOverlay}
                  activeOpacity={1}
                  onPress={() => setShowYearDropdown(false)}
                >
                  <View style={styles.modalContent}>
                    <FlatList
                      data={yearOptions}
                      keyExtractor={(item) => item.value}
                      renderItem={({ item: option }) => (
                        <TouchableOpacity
                          style={[
                            styles.modalOption,
                            selectedYear === option.value && { backgroundColor: '#3b82f6' }
                          ]}
                          onPress={() => handleYearSelect(option.value)}
                          accessibilityRole="button"
                          accessible={true}
                          {...(isWeb ? { 'aria-label': option.label } : {})}
                        >
                          <Text style={[
                            styles.modalOptionText,
                            selectedYear === option.value && { color: '#ffffff', fontWeight: 'bold' }
                          ]}>{option.label}</Text>
                        </TouchableOpacity>
                      )}
                      initialNumToRender={3}
                      maxToRenderPerBatch={2}
                      windowSize={3}
                      removeClippedSubviews={true}
                      nestedScrollEnabled={true}
                      style={{ flexGrow: 0 }}
                    />
                  </View>
                </TouchableOpacity>
              </Modal>
            )}
          </View>
        </View>

        {/* Second Row: Status filter glassy neumorphic, add icon and chip for current filter */}
        <View style={[styles.secondRow, { marginBottom: 3 }]}>
          <View style={styles.dropdownContainerFlex}>
            <TouchableOpacity
              style={[
                styles.dropdownButton,
                {
                  backgroundColor: '#fef3c7',
                  borderRadius: 10,
                  borderWidth: 1.5,
                  borderColor: '#fde68a',
                  shadowColor: '#fde68a',
                  shadowOpacity: 0.15,
                  shadowRadius: 8,
                  flexDirection: 'row',
                  alignItems: 'center'
                }
              ]}
              onPress={() => setShowStatusDropdown(!showStatusDropdown)}
              disabled={loading}
              accessibilityRole="button"
              accessible={true}
              {...(isWeb ? { 'aria-label': 'Select Status' } : {})}
            >
              <Text style={{ fontSize: 15, color: '#f59e0b', fontWeight: 'bold', marginRight: 7 }}>
                {selectedStatus === 'PENDING' ? '⏳' : selectedStatus === 'COMPLETED' ? '✅' : selectedStatus === 'APPROVED' ? '🟢' : selectedStatus === 'REJECTED' ? '❌' : '🔎'}
              </Text>
              <Text style={[styles.dropdownButtonText, { color: '#a16207', textTransform: 'uppercase' }]}>
                {selectedStatus ? statusOptions.find(s => s.value === selectedStatus)?.label : 'All'}
              </Text>
              <Text style={[styles.dropdownIcon, { color: '#f59e0b' }]}>▼</Text>
            </TouchableOpacity>
            {/* Status modal unchanged below */}
            {showStatusDropdown && (
              <Modal
                transparent={true}
                visible={showStatusDropdown}
                animationType="fade"
                onRequestClose={() => setShowStatusDropdown(false)}
              >
                <TouchableOpacity
                  style={styles.modalOverlay}
                  activeOpacity={1}
                  onPress={() => setShowStatusDropdown(false)}
                >
                  <View style={styles.modalContent}>
                    {statusOptions.map((option) => (
                      <TouchableOpacity
                        key={option.value}
                        style={[
                          styles.modalOption,
                          selectedStatus === option.value && { backgroundColor: '#3b82f6' }
                        ]}
                        onPress={() => handleStatusSelect(option.value)}
                        accessibilityRole="button"
                        accessible={true}
                        {...(isWeb ? { 'aria-label': option.label } : {})}
                      >
                        <Text style={[
                          styles.modalOptionText,
                          selectedStatus === option.value && { color: '#ffffff', fontWeight: 'bold' }
                        ]}>{option.label}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </TouchableOpacity>
              </Modal>
            )}
          </View>
          {/* Filter chips row for active filter */}
          {selectedStatus !== '' && (
            <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: 12, gap: 5 }}>
              <Text style={{ backgroundColor: '#e0e7ef', color: '#374151', borderRadius: 11.5, fontSize: 12, paddingHorizontal: 11, paddingVertical: 4, fontWeight: 'bold', elevation: 2 }}
                onPress={() => handleStatusSelect('')}>
                {statusOptions.find(s => s.value === selectedStatus)?.label} ✕
              </Text>
            </View>
          )}
        </View>
        {/* Floating Action Button (FAB) Book-Plus, absolute position bottom right */}
        <TouchableOpacity
          style={{
            position: 'absolute',
            right: 14,
            bottom: -44,
            backgroundColor: '#3B82F6',
            borderRadius: 50,
            width: 64,
            height: 64,
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: '#3B82F6',
            shadowOpacity: 0.22,
            shadowRadius: 16,
            elevation: 9,
            zIndex: 99
          }}
          onPress={onCreateAppointment}
          accessibilityLabel="Book appointment"
          activeOpacity={0.8}
        >
          <Text style={{ color: '#fff', fontSize: 37, lineHeight: 40, fontWeight: '900' }}>+</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Default layout for other roles (Doctor/Patient)
  return (
    <View style={[styles.container, platformStyles.container]}>
      {/* First Row: Month + Year */}
      <View style={styles.firstRow}>
        {/* Month Dropdown */}
        <View style={styles.dropdownContainerFlex}>
          <TouchableOpacity
            style={styles.dropdownButton}
            onPress={() => setShowMonthDropdown(!showMonthDropdown)}
            disabled={loading}
            accessibilityRole="button"
            accessible={true}
            {...(isWeb ? { 'aria-label': 'Select Month' } : {})}
          >
            <Text style={styles.dropdownButtonText}>
              {monthOptions.find(m => m.value === selectedMonth)?.label || 'Month'}
            </Text>
            <Text style={styles.dropdownIcon}>▼</Text>
          </TouchableOpacity>
          {showMonthDropdown && (
            <Modal
              transparent={true}
              visible={showMonthDropdown}
              animationType="fade"
              onRequestClose={() => setShowMonthDropdown(false)}
            >
              <TouchableOpacity
                style={styles.modalOverlay}
                activeOpacity={1}
                onPress={() => setShowMonthDropdown(false)}
              >
                <View
                  style={styles.modalContent}
                  onStartShouldSetResponder={() => true}
                  onResponderTerminationRequest={() => false}
                >
                  {monthOptions.map((option) => (
                    <TouchableOpacity
                      key={option.value}
                      style={[
                        styles.modalOption,
                        selectedMonth === option.value && { backgroundColor: '#3b82f6' }
                      ]}
                      onPress={(e) => {
                        e.stopPropagation();
                        handleMonthSelect(option.value);
                      }}
                      activeOpacity={0.7}
                      accessibilityRole="button"
                      accessible={true}
                      {...(isWeb ? { 'aria-label': option.label } : {})}
                    >
                      <Text style={[
                        styles.modalOptionText,
                        selectedMonth === option.value && { color: '#ffffff', fontWeight: 'bold' }
                      ]}>{option.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </TouchableOpacity>
            </Modal>
          )}
        </View>

        {/* Year Dropdown */}
        <View style={styles.dropdownContainerFlex}>
          <TouchableOpacity
            style={styles.dropdownButton}
            onPress={() => setShowYearDropdown(!showYearDropdown)}
            disabled={loading}
            accessibilityRole="button"
            accessible={true}
            {...(isWeb ? { 'aria-label': 'Select Year' } : {})}
          >
            <Text style={styles.dropdownButtonText}>
              {selectedYear || 'Year'}
            </Text>
            <Text style={styles.dropdownIcon}>▼</Text>
          </TouchableOpacity>
          {showYearDropdown && (
            <Modal
              transparent={true}
              visible={showYearDropdown}
              animationType="fade"
              onRequestClose={() => setShowYearDropdown(false)}
            >
              <TouchableOpacity
                style={styles.modalOverlay}
                activeOpacity={1}
                onPress={() => setShowYearDropdown(false)}
              >
                <View style={styles.modalContent}>
                  {yearOptions.map((option) => (
                    <TouchableOpacity
                      key={option.value}
                      style={[
                        styles.modalOption,
                        selectedYear === option.value && { backgroundColor: '#3b82f6' }
                      ]}
                      onPress={() => handleYearSelect(option.value)}
                      accessibilityRole="button"
                      accessible={true}
                      {...(isWeb ? { 'aria-label': option.label } : {})}
                    >
                      <Text style={[
                        styles.modalOptionText,
                        selectedYear === option.value && { color: '#ffffff', fontWeight: 'bold' }
                      ]}>{option.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </TouchableOpacity>
            </Modal>
          )}
        </View>
      </View>

      {/* Second Row: Status + View Options */}
      <View style={styles.secondRow}>
        {/* Role-based Second Row */}
        {userRole === UserRole.DOCTOR ? (
          /* Doctor: View Options */
          <View style={styles.viewOptionsContainer}>
            <TouchableOpacity
              style={[
                styles.viewOptionButton,
                viewMode === 'card' && styles.viewOptionActive
              ]}
              onPress={() => handleViewModeChange('card')}
              disabled={loading}
              accessibilityRole="button"
              accessible={true}
              {...(isWeb ? { 'aria-label': 'Card View' } : {})}
            >
              <Text style={[
                styles.viewOptionText,
                viewMode === 'card' && styles.viewOptionTextActive
              ]}>Card View</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.viewOptionButton,
                viewMode === 'calendar' && styles.viewOptionActive
              ]}
              onPress={() => handleViewModeChange('calendar')}
              disabled={loading}
              accessibilityRole="button"
              accessible={true}
              {...(isWeb ? { 'aria-label': 'Calendar View' } : {})}
            >
              <Text style={[
                styles.viewOptionText,
                viewMode === 'calendar' && styles.viewOptionTextActive
              ]}>Calendar View</Text>
            </TouchableOpacity>
          </View>
        ) : (
          /* Patient: Status Dropdown */
          <View style={styles.dropdownContainerFlex}>
            <TouchableOpacity
              style={styles.dropdownButton}
              onPress={() => setShowStatusDropdown(!showStatusDropdown)}
              disabled={loading}
              accessibilityRole="button"
              accessible={true}
              {...(isWeb ? { 'aria-label': 'Select Status' } : {})}
            >
              <Text style={styles.dropdownButtonText}>
                {selectedStatus ? statusOptions.find(s => s.value === selectedStatus)?.label : 'All'}
              </Text>
              <Text style={styles.dropdownIcon}>▼</Text>
            </TouchableOpacity>
            {showStatusDropdown && (
              <Modal
                transparent={true}
                visible={showStatusDropdown}
                animationType="fade"
                onRequestClose={() => setShowStatusDropdown(false)}
              >
                <TouchableOpacity
                  style={styles.modalOverlay}
                  activeOpacity={1}
                  onPress={() => setShowStatusDropdown(false)}
                >
                  <View style={styles.modalContent}>
                    {statusOptions.map((option) => (
                      <TouchableOpacity
                        key={option.value}
                        style={[
                          styles.modalOption,
                          selectedStatus === option.value && { backgroundColor: '#3b82f6' }
                        ]}
                        onPress={() => handleStatusSelect(option.value)}
                        accessibilityRole="button"
                        accessible={true}
                        {...(isWeb ? { 'aria-label': option.label } : {})}
                      >
                        <Text style={[
                          styles.modalOptionText,
                          selectedStatus === option.value && { color: '#ffffff', fontWeight: 'bold' }
                        ]}>{option.label}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </TouchableOpacity>
              </Modal>
            )}
          </View>
        )}
      </View>
    </View>
  );
}, (prevProps, nextProps) => {
  // Custom comparison - prevent re-renders when props haven't actually changed
  return (
    prevProps.loading === nextProps.loading &&
    prevProps.userRole === nextProps.userRole &&
    prevProps.filters.status === nextProps.filters.status &&
    prevProps.filters.dateFrom === nextProps.filters.dateFrom &&
    prevProps.filters.dateTo === nextProps.filters.dateTo &&
    (prevProps.filters as any).searchTerm === (nextProps.filters as any).searchTerm &&
    prevProps.doctors?.length === nextProps.doctors?.length &&
    prevProps.patients?.length === nextProps.patients?.length &&
    prevProps.onCreateAppointment === nextProps.onCreateAppointment &&
    prevProps.onFiltersChange === nextProps.onFiltersChange &&
    prevProps.onReset === nextProps.onReset
  );
});

export default AppointmentFilters;

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginHorizontal: 2,
    marginVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },
  firstRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  secondRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dropdownContainer: {
    position: 'relative',
  },
  dropdownContainerFlex: {
    position: 'relative',
    flex: 1,
  },
  dropdownContentRight: {
    position: 'absolute',
    top: 40,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 10,
    zIndex: 99999,
    minWidth: 150,
  },
  dropdownBackdrop: {
    position: 'absolute',
    top: -1000,
    left: -1000,
    right: -1000,
    bottom: -1000,
    backgroundColor: 'transparent',
    zIndex: 99998,
    elevation: 9,
  },
  searchInput: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    color: '#111827',
  },
  dropdownButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
    minWidth: 96,
  },
  dropdownButtonText: {
    fontSize: 13,
    color: '#111827',
    fontWeight: '500',
    flex: 1,
  },
  dropdownIcon: {
    fontSize: 11,
    color: '#6B7280',
    marginLeft: 4,
  },
  dropdownContent: {
    position: 'absolute',
    top: 40,
    left: 0,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 10,
    zIndex: 99999,
    minWidth: 150,
  },
  dropdownOption: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  dropdownOptionText: {
    fontSize: 13,
    color: '#111827',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 6,
    minWidth: 200,
    maxWidth: 300,
    maxHeight: 550, // Increased to fit all 13 month options (All Months + 12 months) without scrolling
    // Each option: ~42px (padding 20px + text ~20px + border 1px) * 13 items = ~546px + modal padding = ~550px
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
  modalOption: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  modalOptionText: {
    fontSize: 14,
    color: '#111827',
    textAlign: 'center',
  },
  viewOptionsContainer: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    flex: 1,
  },
  viewOptionButton: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  viewOptionActive: {
    backgroundColor: '#3B82F6',
    borderColor: '#3B82F6',
  },
  viewOptionText: {
    fontSize: 14,
    color: '#6B7280',
  },
  viewOptionTextActive: {
    color: '#FFFFFF',
  },
  showAllContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 12,
  },
  checkbox: {
    width: 16,
    height: 16,
    borderWidth: 1,
    borderColor: '#666',
    borderRadius: 3,
    marginRight: 6,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  checkmark: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  showAllText: {
    fontSize: 13,
    color: '#111827',
    fontWeight: '500',
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#10B981',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    gap: 6,
  },
  createButtonText: {
    fontSize: 18,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  createButtonLabel: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
