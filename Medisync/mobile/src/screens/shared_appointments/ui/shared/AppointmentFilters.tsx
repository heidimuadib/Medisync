import React, { useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, StyleSheet, Platform, useWindowDimensions, Modal } from 'react-native';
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
}

const AppointmentFilters: React.FC<AppointmentFiltersProps> = ({
  filters,
  onFiltersChange,
  onReset,
  loading = false,
  userRole = UserRole.PATIENT,
  doctors = [],
  patients = [],
  onCreateAppointment,
}) => {
  const { width: screenWidth } = useWindowDimensions();
  const isLargeScreen = screenWidth >= 1024;
  const isWeb = Platform.OS === 'web';
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  const [showMonthDropdown, setShowMonthDropdown] = useState(false);
  const [searchQuery, setSearchQuery] = useState<string>(filters.searchQuery || "");
  const [selectedStatus, setSelectedStatus] = useState<string>(filters.status || "");
  const [selectedMonth, setSelectedMonth] = useState<string>(
    filters.dateFrom ? filters.dateFrom.split('-')[1] : (new Date().getMonth() + 1).toString().padStart(2, '0')
  );

  // Status options
  const statusOptions = [
    { value: '', label: 'All Status' },
    { value: 'PENDING', label: 'Pending' },
    { value: 'APPROVED', label: 'Approved' },
    { value: 'REJECTED', label: 'Rejected' },
    { value: 'SCHEDULED', label: 'Scheduled' },
    { value: 'COMPLETED', label: 'Completed' },
    { value: 'CANCELLED', label: 'Cancelled' },
  ];

  // Month options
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



  // Simple handler functions
  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    onFiltersChange({
      ...filters,
      searchQuery: query
    });
  };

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
    const currentYear = new Date().getFullYear();
    const firstDay = `${currentYear}-${month}-01`;
    const lastDay = new Date(currentYear, parseInt(month), 0).toISOString().split('T')[0];
    
    onFiltersChange({
      ...filters,
      dateFrom: firstDay,
      dateTo: lastDay
    });
    setShowMonthDropdown(false);
  };

  const handleResetAll = () => {
    setSearchQuery("");
    setSelectedStatus("");
    setSelectedMonth((new Date().getMonth() + 1).toString().padStart(2, '0'));
    onReset();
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
      {/* First Row: Search + Create Button */}
      <View style={styles.firstRow}>
        {/* Search Input */}
        <TextInput
          style={styles.searchInput}
          placeholder="Search appointments..."
          value={searchQuery}
          onChangeText={handleSearchChange}
          editable={!loading}
          accessibilityLabel="Search appointments"
        />

        {/* Create Appointment Button (Staff only) */}
        {userRole === UserRole.STAFF && onCreateAppointment && (
          <TouchableOpacity
            style={styles.createButton}
            onPress={onCreateAppointment}
            disabled={loading}
            accessibilityRole="button"
            accessible={true}
            {...(isWeb ? { 'aria-label': 'Create new appointment' } : {})}
          >
            <Text style={styles.createButtonText}>+</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Second Row: Status + Month */}
      <View style={styles.secondRow}>
        {/* Status Dropdown */}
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
              {selectedStatus ? statusOptions.find(s => s.value === selectedStatus)?.label : 'Status'}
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
                      style={styles.modalOption}
                      onPress={() => handleStatusSelect(option.value)}
                      accessibilityRole="button"
                      accessible={true}
                      {...(isWeb ? { 'aria-label': option.label } : {})}
                    >
                      <Text style={styles.modalOptionText}>{option.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </TouchableOpacity>
            </Modal>
          )}
        </View>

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
                <View style={styles.modalContent}>
                  {monthOptions.map((option) => (
                    <TouchableOpacity
                      key={option.value}
                      style={styles.modalOption}
                      onPress={() => handleMonthSelect(option.value)}
                      accessibilityRole="button"
                      accessible={true}
                      {...(isWeb ? { 'aria-label': option.label } : {})}
                    >
                      <Text style={styles.modalOptionText}>{option.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </TouchableOpacity>
            </Modal>
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginHorizontal: 8,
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
  firstRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
  },
  secondRow: {
    flexDirection: 'row',
    alignItems: 'center',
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
    top: 45,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 20,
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
    elevation: 19,
  },
  searchInput: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: '#111827',
  },
  dropdownButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    minWidth: 100,
  },
  dropdownButtonText: {
    fontSize: 14,
    color: '#111827',
    fontWeight: '500',
    flex: 1,
  },
  dropdownIcon: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 4,
  },
  dropdownContent: {
    position: 'absolute',
    top: 45,
    left: 0,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 20,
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
    fontSize: 14,
    color: '#111827',
  },
  createButton: {
    backgroundColor: '#3B82F6',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 40,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 8,
    minWidth: 200,
    maxWidth: 300,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  modalOption: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  modalOptionText: {
    fontSize: 16,
    color: '#111827',
    textAlign: 'center',
  },
});

export default AppointmentFilters;
