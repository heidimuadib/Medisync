import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  TextInput, 
  Platform,
  ScrollView,
  Modal,
  ViewStyle
} from 'react-native';
import { 
  PatientAppointmentFiltersProps, 
  PatientAppointmentFilters as PatientAppointmentFiltersType, 
  AppointmentStatus, 
  isWeb, 
  isMobile 
} from '../../sharedlogic/appointments';

const PatientAppointmentFilters: React.FC<PatientAppointmentFiltersProps> = ({
  filters,
  onFiltersChange,
  onReset,
  loading = false
}) => {
  const [showModal, setShowModal] = useState(false);
  const [tempFilters, setTempFilters] = useState<PatientAppointmentFiltersType>(filters);

  // Platform-specific styles
  const getPlatformStyles = () => {
    const baseStyles = {
      container: {
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        padding: 16,
        marginHorizontal: isWeb ? 0 : 16,
        marginVertical: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
        borderWidth: 1,
        borderColor: '#E5E7EB',
      },
      modalContainer: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)'
        // justifyContent: 'flex-end', // Remove this line if it causes type errors
      },
      modalContent: {
        backgroundColor: '#FFFFFF',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        padding: 20,
        maxHeight: 500,
      }
    };

    return baseStyles;
  };

  const platformStyles = getPlatformStyles();

  // Status options
  const statusOptions = [
    { value: AppointmentStatus.SCHEDULED, label: 'Scheduled', color: '#3B82F6' },
    { value: AppointmentStatus.IN_PROGRESS, label: 'In Progress', color: '#F59E0B' },
    { value: AppointmentStatus.COMPLETED, label: 'Completed', color: '#10B981' },
    { value: AppointmentStatus.CANCELLED, label: 'Cancelled', color: '#EF4444' },
    { value: AppointmentStatus.NO_SHOW, label: 'No Show', color: '#6B7280' },
  ];

  // Handle filter change
  const handleFilterChange = (key: keyof PatientAppointmentFiltersType, value: any) => {
    const newFilters = { ...tempFilters, [key]: value };
    setTempFilters(newFilters);
  };

  // Apply filters
  const applyFilters = () => {
    onFiltersChange(tempFilters);
    setShowModal(false);
  };

  // Reset filters
  const resetFilters = () => {
    const emptyFilters: PatientAppointmentFiltersType = {};
    setTempFilters(emptyFilters);
    onFiltersChange(emptyFilters);
    onReset();
    setShowModal(false);
  };

  // Get active filters count
  const getActiveFiltersCount = () => {
    return Object.values(filters).filter(value => 
      value !== undefined && value !== null && value !== ''
    ).length;
  };

  // Render status filter
  const renderStatusFilter = () => (
    <View style={styles.filterSection}>
      <Text style={styles.filterLabel}>Status</Text>
      <View style={styles.statusContainer}>
        {statusOptions.map((option) => (
          <TouchableOpacity
            key={option.value}
            style={[
              styles.statusOption,
              {
                backgroundColor: tempFilters.status === option.value ? option.color : '#F3F4F6',
                borderColor: tempFilters.status === option.value ? option.color : '#D1D5DB',
              }
            ]}
            onPress={() => handleFilterChange('status', 
              tempFilters.status === option.value ? undefined : option.value
            )}
          >
            <Text style={[
              styles.statusOptionText,
              { color: tempFilters.status === option.value ? '#FFFFFF' : '#374151' }
            ]}>
              {option.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  // Render date filters
  const renderDateFilters = () => (
    <View style={styles.filterSection}>
      <Text style={styles.filterLabel}>Date Range</Text>
      <View style={styles.dateContainer}>
        <View style={styles.dateInputContainer}>
          <Text style={styles.dateInputLabel}>From</Text>
          <TextInput
            style={styles.dateInput}
            value={tempFilters.dateFrom || ''}
            onChangeText={(text) => handleFilterChange('dateFrom', text)}
            placeholder="YYYY-MM-DD"
            placeholderTextColor="#9CA3AF"
          />
        </View>
        <View style={styles.dateInputContainer}>
          <Text style={styles.dateInputLabel}>To</Text>
          <TextInput
            style={styles.dateInput}
            value={tempFilters.dateTo || ''}
            onChangeText={(text) => handleFilterChange('dateTo', text)}
            placeholder="YYYY-MM-DD"
            placeholderTextColor="#9CA3AF"
          />
        </View>
      </View>
    </View>
  );

  // Render search filter
  const renderSearchFilter = () => (
    <View style={styles.filterSection}>
      <Text style={styles.filterLabel}>Search</Text>
      <TextInput
        style={styles.searchInput}
        value={tempFilters.searchQuery || ''}
        onChangeText={(text) => handleFilterChange('searchQuery', text)}
        placeholder="Search by doctor name or reason..."
        placeholderTextColor="#9CA3AF"
      />
    </View>
  );

  // Render quick filters
  const renderQuickFilters = () => (
    <View style={styles.filterSection}>
      <Text style={styles.filterLabel}>Quick Filters</Text>
      <View style={styles.quickFiltersContainer}>
        <TouchableOpacity
          style={[
            styles.quickFilterButton,
            {
              backgroundColor: tempFilters.showUpcoming ? '#3B82F6' : '#F3F4F6',
              borderColor: tempFilters.showUpcoming ? '#3B82F6' : '#D1D5DB',
            }
          ]}
          onPress={() => handleFilterChange('showUpcoming', 
            tempFilters.showUpcoming ? undefined : true
          )}
        >
          <Text style={[
            styles.quickFilterText,
            { color: tempFilters.showUpcoming ? '#FFFFFF' : '#374151' }
          ]}>
            Upcoming
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.quickFilterButton,
            {
              backgroundColor: tempFilters.showPast ? '#3B82F6' : '#F3F4F6',
              borderColor: tempFilters.showPast ? '#3B82F6' : '#D1D5DB',
            }
          ]}
          onPress={() => handleFilterChange('showPast', 
            tempFilters.showPast ? undefined : true
          )}
        >
          <Text style={[
            styles.quickFilterText,
            { color: tempFilters.showPast ? '#FFFFFF' : '#374151' }
          ]}>
            Past
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  // Render filter button
  const renderFilterButton = () => {
    const activeCount = getActiveFiltersCount();
    
    return (
      <TouchableOpacity
        style={[
          styles.filterButton,
          activeCount > 0 && styles.filterButtonActive
        ]}
        onPress={() => setShowModal(true)}
        disabled={loading}
      >
        <Text style={[
          styles.filterButtonText,
          activeCount > 0 && styles.filterButtonTextActive
        ]}>
          Filters {activeCount > 0 && `(${activeCount})`}
        </Text>
      </TouchableOpacity>
    );
  };

  // Render modal content
  const renderModalContent = () => (
    <Modal
      visible={showModal}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setShowModal(false)}
    >
      <View style={platformStyles.modalContainer}>
        <View style={platformStyles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Filter Appointments</Text>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setShowModal(false)}
            >
              <Text style={styles.closeButtonText}>✕</Text>
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
            {renderStatusFilter()}
            {renderDateFilters()}
            {renderSearchFilter()}
            {renderQuickFilters()}
          </ScrollView>
          
          <View style={styles.modalActions}>
            <TouchableOpacity
              style={styles.resetButton}
              onPress={resetFilters}
            >
              <Text style={styles.resetButtonText}>Reset</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.applyButton}
              onPress={applyFilters}
            >
              <Text style={styles.applyButtonText}>Apply</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  return (
    <View style={platformStyles.container}>
      {renderFilterButton()}
      {renderModalContent()}
    </View>
  );
};

const styles = StyleSheet.create({
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  filterButtonActive: {
    backgroundColor: '#3B82F6',
    borderColor: '#3B82F6',
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  filterButtonTextActive: {
    color: '#FFFFFF',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    fontSize: 16,
    color: '#6B7280',
  },
  modalContent: {
    flex: 1,
  },
  filterSection: {
    marginBottom: 24,
  },
  filterLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
  },
  statusContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statusOption: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  statusOptionText: {
    fontSize: 12,
    fontWeight: '600',
  },
  dateContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  dateInputContainer: {
    flex: 1,
  },
  dateInputLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
    fontWeight: '500',
  },
  dateInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#1F2937',
    backgroundColor: '#FFFFFF',
  },
  searchInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#1F2937',
    backgroundColor: '#FFFFFF',
  },
  quickFiltersContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  quickFilterButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  quickFilterText: {
    fontSize: 14,
    fontWeight: '600',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  resetButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    alignItems: 'center',
  },
  resetButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  applyButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#3B82F6',
    borderRadius: 8,
    alignItems: 'center',
  },
  applyButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

export default PatientAppointmentFilters;

