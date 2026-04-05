import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  KeyboardAvoidingView,
  ScrollView,
  TextInput,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import { useAuth } from '../../../context/AuthContext';
import { useWebNav } from '../../../navigation/web/WebNavContext';
import { useToast } from '../../../context/ToastContext';
import { getApiUrl } from '../../../utils/networkConfig';
import PhilippineAddressSelector from '../../../screens/lsmobileandweb/sharedUI/components/PhilippineAddressSelector';

export default function StaffPersonalInformationScreen({ navigation }: any) {
  const { navigateTo: webNavigate } = useWebNav();
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showGenderPicker, setShowGenderPicker] = useState(false);
  const [addressModal, setAddressModal] = useState(false);

  const [formData, setFormData] = useState({
    first_name: '',
    middle_name: '',
    last_name: '',
    phone_number: '',
    date_of_birth: '',
    gender: 'PREFER_NOT_TO_SAY',
    address: '',
    province: '',
    city: '',
    barangay: '',
    provinceName: '',
    cityName: '',
    barangayName: '',
  });

  const genderOptions = [
    { label: 'Male', value: 'MALE' },
    { label: 'Female', value: 'FEMALE' },
    { label: 'Other', value: 'OTHER' },
    { label: 'Non-binary', value: 'NON_BINARY' },
    { label: 'Prefer not to say', value: 'PREFER_NOT_TO_SAY' },
  ];

  useEffect(() => {
    if (user) {
      const addr = (user as any).address || '';
      const parts = addr.split(',').map((p: string) => p.trim());
      setFormData({
        first_name: (user as any).first_name || '',
        middle_name: (user as any).middle_name || '',
        last_name: (user as any).last_name || '',
        phone_number: (user as any).phone_number || '',
        date_of_birth: (user as any).date_of_birth ? new Date((user as any).date_of_birth).toISOString().split('T')[0] : '',
        gender: (user as any).gender || 'PREFER_NOT_TO_SAY',
        address: addr,
        province: '',
        city: '',
        barangay: '',
        provinceName: parts[2] || '',
        cityName: parts[1] || '',
        barangayName: parts[0] || '',
      });
    }
  }, [user]);

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handlePhoneChange = (value: string) => {
    const cleaned = value.replace(/[^0-9]/g, '').slice(0, 11);
    handleChange('phone_number', cleaned);
  };

  const handleAddressChange = (addr: any) => {
    setFormData(prev => ({
      ...prev,
      province: addr.province,
      city: addr.city,
      barangay: addr.barangay,
      provinceName: addr.provinceName,
      cityName: addr.cityName,
      barangayName: addr.barangayName,
      address: `${addr.barangayName}, ${addr.cityName}, ${addr.provinceName}`
    }));
  };

  const formatDateForDisplay = (dateString: string) => {
    if (!dateString) return 'Select Date';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    } catch {
      return dateString;
    }
  };

  const handleSave = async () => {
    const { first_name, last_name, phone_number, date_of_birth, gender, address } = formData;
    
    if (!first_name || !last_name || !phone_number || !date_of_birth || !gender || !address) {
      showToast('Please fill in all required fields.', 'error');
      return;
    }

    if (phone_number.length !== 11) {
      showToast('Phone number must be exactly 11 digits.', 'error');
      return;
    }

    setLoading(true);
    try {
      // Corrected token key to 'access_token' to match authentication system
      const token = Platform.OS === 'web' 
        ? localStorage.getItem('access_token')
        : await SecureStore.getItemAsync('access_token');
        
      if (!token) {
        showToast('Session expired. Please log in again.', 'error');
        setLoading(false);
        return;
      }

      // Only send the fields supported by the complete-profile endpoint
      const payload = {
        first_name,
        middle_name: formData.middle_name,
        last_name,
        phone_number,
        date_of_birth,
        gender,
        address
      };

      await axios.post(
        getApiUrl('/auth/complete-profile'),
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      await refreshUser();
      showToast('Personal information updated successfully!', 'success');
      
      setTimeout(() => {
        if (Platform.OS === 'web' && webNavigate) {
          webNavigate('profile');
        } else if (navigation?.goBack) {
          navigation.goBack();
        }
      }, 1000);
    } catch (error: any) {
      showToast(error.response?.data?.message || 'Failed to update profile info.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backBtn} 
            onPress={() => {
              if (Platform.OS === 'web' && webNavigate) {
                webNavigate('profile');
              } else if (navigation?.goBack) {
                navigation.goBack();
              }
            }}
          >
            <Ionicons name="arrow-back" size={24} color="#1e293b" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Personal Information</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.infoBox}>
            <Ionicons name="information-circle" size={24} color="#3b82f6" />
            <Text style={styles.infoText}>
              Keep your contact details up to date so your team can reach you easily.
            </Text>
          </View>

          <View style={styles.form}>
            {/* First Name */}
            <View style={styles.field}>
              <Text style={styles.label}>First Name <Text style={styles.required}>*</Text></Text>
              <View style={styles.inputWrap}>
                <Ionicons name="person-outline" size={20} color="#94a3b8" style={styles.fieldIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="e.g. John"
                  value={formData.first_name}
                  onChangeText={(val) => handleChange('first_name', val)}
                  placeholderTextColor="#94a3b8"
                />
              </View>
            </View>

            {/* Middle Name */}
            <View style={styles.field}>
              <Text style={styles.label}>Middle Name</Text>
              <View style={styles.inputWrap}>
                <Ionicons name="person-outline" size={20} color="#94a3b8" style={styles.fieldIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Optional"
                  value={formData.middle_name}
                  onChangeText={(val) => handleChange('middle_name', val)}
                  placeholderTextColor="#94a3b8"
                />
              </View>
            </View>

            {/* Last Name */}
            <View style={styles.field}>
              <Text style={styles.label}>Last Name <Text style={styles.required}>*</Text></Text>
              <View style={styles.inputWrap}>
                <Ionicons name="person-outline" size={20} color="#94a3b8" style={styles.fieldIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Doe"
                  value={formData.last_name}
                  onChangeText={(val) => handleChange('last_name', val)}
                  placeholderTextColor="#94a3b8"
                />
              </View>
            </View>

            {/* Phone Number */}
            <View style={styles.field}>
              <Text style={styles.label}>Phone Number (11 Digits) <Text style={styles.required}>*</Text></Text>
              <View style={styles.inputWrap}>
                <Ionicons name="call-outline" size={20} color="#94a3b8" style={styles.fieldIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="09..."
                  keyboardType="numeric"
                  maxLength={11}
                  value={formData.phone_number}
                  onChangeText={handlePhoneChange}
                  placeholderTextColor="#94a3b8"
                />
              </View>
            </View>

            {/* Date of Birth */}
            <View style={styles.field}>
              <Text style={styles.label}>Date of Birth <Text style={styles.required}>*</Text></Text>
              <TouchableOpacity
                style={styles.inputWrap}
                onPress={() => setShowDatePicker(true)}
                activeOpacity={0.7}
              >
                <Ionicons name="calendar-outline" size={20} color="#94a3b8" style={styles.fieldIcon} />
                <Text style={[styles.input, !formData.date_of_birth && { color: '#94a3b8' }]}>
                  {formData.date_of_birth ? formatDateForDisplay(formData.date_of_birth) : 'YYYY-MM-DD'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Gender */}
            <View style={styles.field}>
              <Text style={styles.label}>Gender <Text style={styles.required}>*</Text></Text>
              <TouchableOpacity
                style={styles.inputWrap}
                onPress={() => setShowGenderPicker(true)}
                activeOpacity={0.7}
              >
                <Ionicons name="male-female-outline" size={20} color="#94a3b8" style={styles.fieldIcon} />
                <Text style={styles.input}>
                  {genderOptions.find(opt => opt.value === formData.gender)?.label || 'Select Gender'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Address */}
            <View style={styles.field}>
              <Text style={styles.label}>Address <Text style={styles.required}>*</Text></Text>
              <TouchableOpacity
                style={styles.inputWrap}
                onPress={() => setAddressModal(true)}
                activeOpacity={0.7}
              >
                <Ionicons name="location-outline" size={20} color="#94a3b8" style={styles.fieldIcon} />
                <Text style={[styles.input, !formData.address && { color: '#94a3b8' }]} numberOfLines={1}>
                  {formData.address || 'Province, City, Barangay'}
                </Text>
              </TouchableOpacity>
            </View>

            <DatePickerModal
              visible={showDatePicker}
              initialDate={formData.date_of_birth}
              onClose={() => setShowDatePicker(false)}
              onConfirm={(date: string) => handleChange('date_of_birth', date)}
            />

            {/* Gender Picker Modal */}
            <SelectionModal
              visible={showGenderPicker}
              title="Select Gender"
              options={genderOptions}
              selectedValue={formData.gender}
              onClose={() => setShowGenderPicker(false)}
              onSelect={(val: string) => handleChange('gender', val)}
            />

            {/* Address Modal */}
            <Modal
              visible={addressModal}
              transparent
              animationType="slide"
              onRequestClose={() => setAddressModal(false)}
            >
              <View style={styles.modalOverlay}>
                <View style={styles.modalContent}>
                  <View style={styles.modalHeader}>
                    <Text style={styles.modalTitle}>Select Address</Text>
                    <TouchableOpacity onPress={() => setAddressModal(false)}>
                      <Ionicons name="close" size={24} color="#64748b" />
                    </TouchableOpacity>
                  </View>
                  <ScrollView style={{ maxHeight: 400 }}>
                    <PhilippineAddressSelector
                      onAddressChange={handleAddressChange}
                      initialAddressNames={{
                        provinceName: formData.provinceName,
                        cityName: formData.cityName,
                        barangayName: formData.barangayName
                      }}
                    />
                  </ScrollView>
                  <TouchableOpacity
                    style={styles.modalSubmitBtn}
                    onPress={() => setAddressModal(false)}
                  >
                    <Text style={styles.modalSubmitText}>Confirm Address</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </Modal>

            <TouchableOpacity 
              style={[styles.submitBtn, loading && styles.btnDisabled]}
              onPress={handleSave}
              disabled={loading}
              activeOpacity={0.8}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.submitBtnText}>Save Changes</Text>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  backBtn: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  infoBox: {
    backgroundColor: '#eff6ff',
    padding: 16,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    gap: 12,
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: '#1e40af',
    lineHeight: 20,
    fontWeight: '500',
  },
  form: {
    gap: 20,
  },
  field: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
    marginLeft: 4,
  },
  required: {
    color: '#ef4444',
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 16,
    height: 56,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.03,
        shadowRadius: 2,
      },
    }),
  },
  fieldIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: '#0f172a',
    height: '100%',
    fontWeight: '500',
  },
  submitBtn: {
    backgroundColor: '#3b82f6',
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
    ...Platform.select({
      ios: {
        shadowColor: '#3b82f6',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  btnDisabled: {
    opacity: 0.6,
  },
  submitBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 20,
    width: '100%',
    maxWidth: 400,
    padding: 24,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
  },
  modalSubmitBtn: {
    backgroundColor: '#3b82f6',
    padding: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 20,
  },
  modalSubmitText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  selectionOption: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  selectedText: {
    color: '#3b82f6',
    fontWeight: '600',
  },
  optionText: {
    fontSize: 15,
    color: '#1e293b',
  },
});

// Helper Components
interface DatePickerProps {
  visible: boolean;
  initialDate: string;
  onClose: () => void;
  onConfirm: (date: string) => void;
}

const DatePickerModal = ({ visible, initialDate, onClose, onConfirm }: DatePickerProps) => {
  const currentDate = initialDate ? new Date(initialDate) : new Date();
  const [year, setYear] = useState(currentDate.getFullYear());
  const [month, setMonth] = useState(currentDate.getMonth() + 1);
  const [day, setDay] = useState(currentDate.getDate());

  useEffect(() => {
    if (initialDate && visible) {
      const d = new Date(initialDate);
      setYear(d.getFullYear());
      setMonth(d.getMonth() + 1);
      setDay(d.getDate());
    }
  }, [initialDate, visible]);

  const years = Array.from({ length: 100 }, (_, i) => new Date().getFullYear() - i);
  const months = Array.from({ length: 12 }, (_, i) => i + 1);
  const days = Array.from({ length: 31 }, (_, i) => i + 1);

  const handleConfirm = () => {
    const date = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    onConfirm(date);
    onClose();
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Select Birthdate</Text>
          <View style={{ flexDirection: 'row', height: 200, marginVertical: 20 }}>
            <ScrollView style={{ flex: 1 }}>
              {years.map((y: number) => (
                <TouchableOpacity key={y} onPress={() => setYear(y)} style={[styles.selectionOption, year === y && { backgroundColor: '#eff6ff' }]}>
                  <Text style={[styles.optionText, year === y && styles.selectedText]}>{y}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <ScrollView style={{ flex: 1 }}>
              {months.map((m: number) => (
                <TouchableOpacity key={m} onPress={() => setMonth(m)} style={[styles.selectionOption, month === m && { backgroundColor: '#eff6ff' }]}>
                  <Text style={[styles.optionText, month === m && styles.selectedText]}>{m}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <ScrollView style={{ flex: 1 }}>
              {days.map((d: number) => (
                <TouchableOpacity key={d} onPress={() => setDay(d)} style={[styles.selectionOption, day === d && { backgroundColor: '#eff6ff' }]}>
                  <Text style={[styles.optionText, day === d && styles.selectedText]}>{d}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <TouchableOpacity onPress={onClose} style={{ flex: 1, padding: 14, borderRadius: 12, backgroundColor: '#f1f5f9', alignItems: 'center' }}>
              <Text style={{ color: '#64748b', fontWeight: '600' }}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleConfirm} style={{ flex: 1, padding: 14, borderRadius: 12, backgroundColor: '#3b82f6', alignItems: 'center' }}>
              <Text style={{ color: '#fff', fontWeight: '600' }}>Confirm</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

interface SelectionProps {
  visible: boolean;
  title: string;
  options: { label: string; value: string }[];
  selectedValue: string;
  onClose: () => void;
  onSelect: (val: string) => void;
}

const SelectionModal = ({ visible, title, options, selectedValue, onClose, onSelect }: SelectionProps) => {
  if (!visible) return null;
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{title}</Text>
            <TouchableOpacity onPress={onClose}><Ionicons name="close" size={24} color="#64748b" /></TouchableOpacity>
          </View>
          <ScrollView>
            {options.map((opt: { label: string; value: string }) => (
              <TouchableOpacity
                key={opt.value}
                style={styles.selectionOption}
                onPress={() => { onSelect(opt.value); onClose(); }}
              >
                <Text style={[styles.optionText, selectedValue === opt.value && styles.selectedText]}>{opt.label}</Text>
                {selectedValue === opt.value && <Ionicons name="checkmark" size={20} color="#3b82f6" />}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};
