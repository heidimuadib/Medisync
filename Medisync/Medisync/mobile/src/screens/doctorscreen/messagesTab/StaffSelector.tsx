import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  FlatList,
  ActivityIndicator,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getApiUrl } from '../../../utils/networkConfig';
import axios from 'axios';
import { getToken } from '../../../utils/secureStorage';

interface Staff {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  specialization?: string;
}

interface StaffSelectorProps {
  selectedStaff: Staff | null;
  onStaffSelect: (staff: Staff | null) => void;
  disabled?: boolean;
  compact?: boolean;
  unreadCounts?: Record<string, number>;
}

export default function StaffSelector({ selectedStaff, onStaffSelect, disabled = false, compact = false, unreadCounts = {} }: StaffSelectorProps) {
  const [modalVisible, setModalVisible] = useState(false);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(false);
  const { width } = useWindowDimensions();
  // Apply smaller styles to ALL web platforms (both mobile and desktop)
  const isMobileWeb = Platform.OS === 'web';

  const fetchStaff = async () => {
    if (staff.length > 0) return; // Already loaded
    
    setLoading(true);
    try {
      const token = await getToken();
      if (!token) return;
      
      const response = await axios.get(getApiUrl('/users/staff'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setStaff(response.data.staff || []);
    } catch (error) {
      console.error('Failed to fetch staff:', error);
    } finally {
      setLoading(false);
    }
  };

  const openModal = () => {
    if (disabled) return;
    setModalVisible(true);
    fetchStaff();
  };

  const selectStaff = (staffMember: Staff) => {
    onStaffSelect(staffMember);
    setModalVisible(false);
  };

  const clearSelection = () => {
    onStaffSelect(null);
  };

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName?.charAt(0) || ''}${lastName?.charAt(0) || ''}`.toUpperCase();
  };

  return (
    <View style={[
      styles.container, 
      compact && styles.compactContainer,
      isMobileWeb && styles.mobileWebContainer
    ]}>
      {!compact && <Text style={[styles.label, isMobileWeb && styles.mobileWebLabel]}>Send via Staff:</Text>}
      
      <View style={styles.selectorRow}>
        <TouchableOpacity 
          style={[
            styles.selectorButton, 
            compact && styles.compactSelectorButton, 
            disabled && styles.disabledButton,
            isMobileWeb && styles.mobileWebButton
          ]} 
          onPress={openModal}
          disabled={disabled}
        >
          <View style={styles.selectedStaffInfo}>
            {selectedStaff ? (
              <>
                <View style={[styles.avatar, compact && styles.compactAvatar, isMobileWeb && styles.mobileWebAvatar]}>
                  <Text style={[styles.avatarText, compact && styles.compactAvatarText, isMobileWeb && styles.mobileWebAvatarText]}>
                    {getInitials(selectedStaff.first_name, selectedStaff.last_name)}
                  </Text>
                  {unreadCounts[selectedStaff.id] > 0 && (
                    <View style={styles.buttonBadge}>
                      <Text style={styles.badgeText}>{unreadCounts[selectedStaff.id] > 99 ? '99+' : unreadCounts[selectedStaff.id]}</Text>
                    </View>
                  )}
                </View>
                {!compact && (
                  <View style={styles.staffDetails}>
                    <Text style={[styles.staffName, isMobileWeb && styles.mobileWebStaffName]}>
                      {selectedStaff.first_name} {selectedStaff.last_name}
                    </Text>
                    {selectedStaff.specialization && (
                      <Text style={[styles.staffSpecialization, isMobileWeb && styles.mobileWebSpecialization]}>
                        {selectedStaff.specialization}
                      </Text>
                    )}
                  </View>
                )}
                {compact && (
                  <Text style={styles.compactStaffName}>
                    {selectedStaff.first_name} {selectedStaff.last_name}
                  </Text>
                )}
              </>
            ) : (
              <Text style={[styles.placeholderText, compact && styles.compactPlaceholderText, isMobileWeb && styles.mobileWebPlaceholder]}>
                {compact ? 'Select Staff...' : 'Select staff member...'}
              </Text>
            )}
          </View>
          <Ionicons name="chevron-down" size={compact ? 16 : (isMobileWeb ? 18 : 20)} color="#64748b" />
        </TouchableOpacity>
        
        {selectedStaff && !disabled && (
          <TouchableOpacity style={styles.clearButton} onPress={clearSelection}>
            <Ionicons name="close-circle" size={compact ? 18 : 20} color="#64748b" />
          </TouchableOpacity>
        )}
      </View>

      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Staff Member</Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setModalVisible(false)}
              >
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            {loading ? (
              <View style={loadingContainerStyle()}>
                <ActivityIndicator size="large" color="#0084ff" />
                <Text style={styles.loadingText}>Loading staff...</Text>
              </View>
            ) : (
              <FlatList
                data={staff}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[
                      styles.staffItem,
                      selectedStaff?.id === item.id && styles.selectedStaffItem
                    ]}
                    onPress={() => selectStaff(item)}
                  >
                    <View style={styles.staffItemAvatar}>
                      <Text style={styles.staffItemAvatarText}>
                        {getInitials(item.first_name, item.last_name)}
                      </Text>
                      {unreadCounts[item.id] > 0 && (
                        <View style={styles.itemBadge}>
                          <Text style={styles.badgeText}>{unreadCounts[item.id] > 99 ? '99+' : unreadCounts[item.id]}</Text>
                        </View>
                      )}
                    </View>
                    <View style={styles.staffItemDetails}>
                      <Text style={styles.staffItemName}>
                        {item.first_name} {item.last_name}
                      </Text>
                      <Text style={styles.staffItemEmail}>{item.email}</Text>
                      {item.specialization && (
                        <Text style={styles.staffItemSpecialization}>
                          {item.specialization}
                        </Text>
                      )}
                    </View>
                    {selectedStaff?.id === item.id && (
                      <Ionicons name="checkmark" size={20} color="#0084ff" />
                    )}
                  </TouchableOpacity>
                )}
                showsVerticalScrollIndicator={false}
              />
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

// Helper to avoid style name conflict with loading state prop
function loadingContainerStyle() {
  return styles.loadingContainer;
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#f8fafc',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  mobileWebContainer: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  mobileWebLabel: {
    fontSize: 12,
    marginBottom: 6,
  },
  selectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  selectorButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 48,
  },
  mobileWebButton: {
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    minHeight: 38,
  },
  disabledButton: {
    backgroundColor: '#f9fafb',
    borderColor: '#e5e7eb',
  },
  selectedStaffInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#0084ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    position: 'relative',
  },
  mobileWebAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    marginRight: 10,
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  mobileWebAvatarText: {
    fontSize: 11,
  },
  staffDetails: {
    flex: 1,
  },
  staffName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  mobileWebStaffName: {
    fontSize: 13,
  },
  staffSpecialization: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
  },
  mobileWebSpecialization: {
    fontSize: 11,
  },
  placeholderText: {
    fontSize: 14,
    color: '#9ca3af',
  },
  mobileWebPlaceholder: {
    fontSize: 13,
  },
  compactPlaceholderText: {
    fontSize: 12,
    color: '#9ca3af',
  },
  compactContainer: {
    paddingHorizontal: 0,
    paddingVertical: 0,
    backgroundColor: 'transparent',
    borderBottomWidth: 0,
  },
  compactSelectorButton: {
    paddingHorizontal: 6,
    paddingVertical: 4,
    minHeight: 28,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  compactAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    marginRight: 8,
  },
  compactAvatarText: {
    fontSize: 10,
    fontWeight: '600',
  },
  compactStaffName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
    flex: 1,
  },
  clearButton: {
    marginLeft: 8,
    padding: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  closeButton: {
    padding: 4,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6b7280',
  },
  staffItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  selectedStaffItem: {
    backgroundColor: '#eff6ff',
  },
  staffItemAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#0084ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    position: 'relative',
  },
  staffItemAvatarText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  staffItemDetails: {
    flex: 1,
  },
  staffItemName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  staffItemEmail: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 2,
  },
  staffItemSpecialization: {
    fontSize: 12,
    color: '#9ca3af',
    marginTop: 2,
  },
  buttonBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#ef4444',
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: '#ffffff',
  },
  itemBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: '#ef4444',
    borderRadius: 9,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '700',
  },
});
