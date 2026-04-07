import React, { useState, useEffect, useRef } from 'react';
import { Platform, Alert, View, Text, ScrollView, TouchableOpacity, Modal, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
// Conditional import for web-only
const useNavigate = Platform.OS === 'web' ? require('react-router-dom').useNavigate : () => null;
import { 
  Typography, 
  Input, 
  Button,
  ScreenLayout
} from '../sharedUI';
import PhilippineAddressSelector from '../sharedUI/components/PhilippineAddressSelector';
import { useAuth } from '../../../context/AuthContext';
import axios from 'axios';
import { getApiUrl } from '../../../utils/networkConfig';
import AsyncStorage from '@react-native-async-storage/async-storage';

type RootStackParamList = {
  ProfileCompletion: undefined;
  PatientTabs: undefined;
  DoctorTabs: undefined;
  StaffTabs: undefined;
};

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const isWeb = Platform.OS === 'web';

interface ProfileData {
  first_name: string;
  middle_name: string;
  last_name: string;
  gender: 'MALE' | 'FEMALE' | 'OTHER' | 'NON_BINARY' | 'PREFER_NOT_TO_SAY';
  date_of_birth: string;
  phone_number: string;
  province: string;
  city: string;
  barangay: string;
  barangayName: string;
  cityName: string;
  provinceName: string;
}

const genderOptions = [
    { label: 'Male', value: 'MALE' },
    { label: 'Female', value: 'FEMALE' },
    { label: 'Other', value: 'OTHER' },
    { label: 'Non-binary', value: 'NON_BINARY' },
    { label: 'Prefer not to say', value: 'PREFER_NOT_TO_SAY' },
];

const GenderPicker: React.FC<{ selectedValue: ProfileData['gender'], onValueChange: (val: ProfileData['gender']) => void }> = ({ selectedValue, onValueChange }) => {
    const [modalVisible, setModalVisible] = useState(false);
    const selectedLabel = genderOptions.find(opt => opt.value === selectedValue)?.label;

    return (
        <>
            <TouchableOpacity
                style={styles.pickerTouchable}
                onPress={() => setModalVisible(true)}
            >
                <Typography variant="body" color={selectedValue ? 'primary' : 'secondary'}>
                    {selectedLabel || 'Select Gender'}
                </Typography>
                <Text style={{color: '#5A6A8A'}}>▼</Text>
            </TouchableOpacity>

            <Modal
                visible={modalVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setModalVisible(false)}
            >
                <TouchableOpacity style={styles.modalBackdrop} onPress={() => setModalVisible(false)} activeOpacity={1}>
                    <View style={styles.pickerModalContent}>
                        {genderOptions.map(option => (
                            <TouchableOpacity
                                key={option.value}
                                style={styles.pickerOption}
                                onPress={() => {
                                    onValueChange(option.value as ProfileData['gender']);
                                    setModalVisible(false);
                                }}
                            >
                                <Typography color={selectedValue === option.value ? 'primary' : 'secondary'}>
                                    {option.label}
                                </Typography>
                            </TouchableOpacity>
                        ))}
                    </View>
                </TouchableOpacity>
            </Modal>
        </>
    );
};


// Custom Date Picker Component
const DatePickerInputs = ({ 
  selectedDate, 
  onDateChange, 
  onClose 
}: { 
  selectedDate: string; 
  onDateChange: (date: string) => void; 
  onClose: () => void; 
}) => {
  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [day, setDay] = useState(new Date().getDate());

  useEffect(() => {
    if (selectedDate) {
      const date = new Date(selectedDate);
      setYear(date.getFullYear());
      setMonth(date.getMonth() + 1);
      setDay(date.getDate());
    }
  }, [selectedDate]);

  const handleConfirm = () => {
    const formattedDate = `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
    onDateChange(formattedDate);
    onClose();
  };

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 100 }, (_, i) => currentYear - i);
  const months = Array.from({ length: 12 }, (_, i) => i + 1);
  const days = Array.from({ length: 31 }, (_, i) => i + 1);

  return (
    <View style={styles.datePickerModal}>
      <View style={styles.datePickerContent}>
        <View style={styles.datePickerHeader}>
          <Typography variant="h3" style={styles.datePickerTitle}>Select Birthdate</Typography>
          <TouchableOpacity onPress={onClose} style={styles.datePickerClose}>
            <Text style={styles.datePickerCloseText}>✕</Text>
          </TouchableOpacity>
        </View>
        
        <View style={styles.datePickerBody}>
          <View style={styles.datePickerColumn}>
            <Typography variant="caption" style={styles.datePickerLabel}>Year</Typography>
            <ScrollView style={styles.datePickerScroll} showsVerticalScrollIndicator={false}>
              {years.map((y) => (
                <TouchableOpacity
                  key={y}
                  style={[styles.datePickerOption, year === y && styles.datePickerOptionSelected]}
                  onPress={() => setYear(y)}
                >
                  <Typography variant="body" color={year === y ? 'primary' : 'secondary'}>
                    {y}
                  </Typography>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
          
          <View style={styles.datePickerColumn}>
            <Typography variant="caption" style={styles.datePickerLabel}>Month</Typography>
            <ScrollView style={styles.datePickerScroll} showsVerticalScrollIndicator={false}>
              {months.map((m) => (
                <TouchableOpacity
                  key={m}
                  style={[styles.datePickerOption, month === m && styles.datePickerOptionSelected]}
                  onPress={() => setMonth(m)}
                >
                  <Typography variant="body" color={month === m ? 'primary' : 'secondary'}>
                    {m}
                  </Typography>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
          
          <View style={styles.datePickerColumn}>
            <Typography variant="caption" style={styles.datePickerLabel}>Day</Typography>
            <ScrollView style={styles.datePickerScroll} showsVerticalScrollIndicator={false}>
              {days.map((d) => (
                <TouchableOpacity
                  key={d}
                  style={[styles.datePickerOption, day === d && styles.datePickerOptionSelected]}
                  onPress={() => setDay(d)}
                >
                  <Typography variant="body" color={day === d ? 'primary' : 'secondary'}>
                    {d}
                  </Typography>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
        
        <View style={styles.datePickerFooter}>
          <TouchableOpacity style={styles.datePickerCancel} onPress={onClose}>
            <Typography variant="body" color="secondary">Cancel</Typography>
          </TouchableOpacity>
          <TouchableOpacity style={styles.datePickerConfirm} onPress={handleConfirm}>
            <Typography variant="body" color="primary">Confirm</Typography>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};


type ProfileCompletionScreenProps = { initialPrompt?: boolean } & any;

export default function ProfileCompletionScreen({ initialPrompt = false }: ProfileCompletionScreenProps) {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [showSuccess, setShowSuccess] = useState(false);
    const [profileData, setProfileData] = useState<ProfileData>({
        first_name: '',
        middle_name: '',
        last_name: '',
        gender: 'MALE', // Was ''
        date_of_birth: '',
        phone_number: '',
        province: '',
        city: '',
        barangay: '',
        barangayName: '',
        cityName: '',
        provinceName: ''
    });
      
    const { user, setUserState, logout } = useAuth();
    const didPrefill = useRef(false);
    const navigation = isWeb ? null : useNavigation();
    const navigate = isWeb ? useNavigate() : null;

    // --- FUNCTIONALITY RESTORED ---
    // The complete, unaltered useEffect for auto-filling is back.
    useEffect(() => {
        if (!user || didPrefill.current) return;

        const loadPendingData = async () => {
            try {
                // 1. Check for basic Google data first (Name/Email)
                let googleData = null;
                if (Platform.OS === 'web') {
                    const stored = localStorage.getItem('pendingGoogleData');
                    console.log('🔍 [Profile] Found Google Data in localStorage:', stored);
                    if (stored) googleData = JSON.parse(stored);
                } else {
                    const { secureStorage } = require('../../../utils/secureStorage');
                    const stored = await secureStorage.getItem('pendingGoogleData');
                     console.log('🔍 [Profile] Found Google Data in secureStorage:', stored);
                    if (stored) googleData = JSON.parse(stored);
                }

                if (googleData) {
                    console.log('🔍 [Profile] Pre-filling from Google Data:', googleData);
                    setProfileData(prev => ({
                        ...prev,
                        first_name: prev.first_name || googleData.firstName || '',
                        last_name: prev.last_name || googleData.lastName || '',
                    }));
                }

                // 2. Check for detailed pending data (Legacy/Other flows)
                let pendingData = null;
                if (Platform.OS === 'web') {
                    const stored = localStorage.getItem('pendingPatientData');
                    if (stored) {
                        pendingData = JSON.parse(stored);
                        localStorage.removeItem('pendingPatientData'); 
                    }
                } else {
                    const { secureStorage } = require('../../../utils/secureStorage');
                    const stored = await secureStorage.getItem('pendingPatientData');
                    if (stored) {
                        pendingData = JSON.parse(stored);
                        await secureStorage.removeItem('pendingPatientData');
                    }
                }

                if (pendingData) {
                    setProfileData(prev => ({
                        ...prev,
                        first_name: pendingData.firstName || prev.first_name || '',
                        middle_name: pendingData.middleName || prev.middle_name || '',
                        last_name: pendingData.lastName || prev.last_name || '',
                        phone_number: pendingData.phone || prev.phone_number || '',
                        gender: (["MALE", "FEMALE", "OTHER", "NON_BINARY", "PREFER_NOT_TO_SAY"].includes(pendingData.gender) ? pendingData.gender : prev.gender) as ProfileData["gender"],
                        date_of_birth: pendingData.date_of_birth || pendingData.dateOfBirth || prev.date_of_birth,
                        ...(pendingData.address ? parseAddress(pendingData.address) : {})
                    }));
                }
                
                didPrefill.current = true;
                // Clean up google data after use
                if (Platform.OS === 'web') localStorage.removeItem('pendingGoogleData');
                else {
                    const { secureStorage } = require('../../../utils/secureStorage');
                    await secureStorage.removeItem('pendingGoogleData');
                }

            } catch (error) {
                console.error('Error loading pending data:', error);
            }
        };
        loadPendingData();
    }, [user]);
    
    // ========== MARK PROFILE COMPLETION PROMPT AS SEEN IF FIRST SHOWN ========== //
    useEffect(() => {
      async function markSeen() {
        if (initialPrompt && user?.id) {
          const key = `profile_completion_seen_${user.id}`;
          const seen = await AsyncStorage.getItem(key);
          if (seen !== 'true') {
            await AsyncStorage.setItem(key, 'true');
            console.log('🚩 Marked profile completion as seen (first prompt) for user:', user.id);
          }
        }
      }
      markSeen();
    }, [initialPrompt, user?.id]);

    // --- ALL HELPER FUNCTIONS RESTORED ---
    const parseAddress = (address: string) => {
        const parts = address.split(',').map(part => part.trim());
        const barangayName = parts[0] || '';
        const cityName = parts[1] || '';
        const provinceName = parts[2] || '';
        return {
            province: '',
            city: '',
            barangay: '',
            region: '',
            barangayName,
            cityName,
            provinceName
        } as any;
    };

    const updateField = (field: keyof ProfileData, value: string) => {
        setProfileData(prev => ({ ...prev, [field]: value }));
    };

    const handleAddressChange = (addressObj: any) => {
        setProfileData(prev => ({
        ...prev,
        province: addressObj.province,
        city: addressObj.city,
        barangay: addressObj.barangay,
        barangayName: addressObj.barangayName,
        cityName: addressObj.cityName,
        provinceName: addressObj.provinceName,
        }));
    };

    const handleDateChange = (year: number, month: number, day: number) => {
        const formattedDate = `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
        updateField('date_of_birth', formattedDate);
        setShowDatePicker(false);
    };

    const validateForm = (): string | null => {
        if (!profileData.first_name.trim()) return 'First name is required';
        if (!profileData.last_name.trim()) return 'Last name is required';
        if (!profileData.gender) return 'Gender is required';
        if (!profileData.date_of_birth) return 'Birthdate is required';
        if (!profileData.phone_number.trim()) return 'Contact number is required';
        if (!profileData.province) return 'Province is required';
        if (!profileData.city) return 'City/Municipality is required';
        if (!profileData.barangay) return 'Barangay is required';
        
        const phoneRegex = /^\d{11}$/;
        if (!phoneRegex.test(profileData.phone_number)) {
            return 'Phone number must be exactly 11 digits and contain numbers only';
        }
        
        return null;
    };

    const handleSubmit = async () => {
        const validationError = validateForm();
        if (validationError) {
            setError(validationError);
            if (!isWeb) {
                Alert.alert('Validation Error', validationError);
            }
            return;
        }

        setLoading(true);
        setError('');

        try {
            const formattedAddress = `${profileData.barangayName || ''}, ${profileData.cityName || ''}, ${profileData.provinceName || ''}`.replace(/^, |, ,/g, '').replace(/, $/, '');
            const response = await axios.post(getApiUrl('/auth/complete-profile'), {
                first_name: profileData.first_name,
                middle_name: profileData.middle_name,
                last_name: profileData.last_name,
                phone_number: profileData.phone_number,
                date_of_birth: profileData.date_of_birth,
                gender: profileData.gender,
                address: formattedAddress
            }, {
                headers: {
                    Authorization: `Bearer ${await getStoredToken()}`,
                },
            });

            const updatedUser = response.data.user;
            setUserState(updatedUser);

            // Mark that user has seen profile completion screen (since they completed it)
            if (user?.id) {
                const key = `profile_completion_seen_${user.id}`;
                await AsyncStorage.setItem(key, 'true');
                console.log('✅ Marked profile completion as seen for user:', user.id);
            }

            setShowSuccess(true);
            
            // Delay state update to allow success modal to show
            setTimeout(() => {
                setUserState(updatedUser);
            }, 2500);
        
        } catch (error: any) {
            const errorMessage = error.response?.data?.message || 'Failed to update profile';
            setError(errorMessage);
            if (!isWeb) {
                Alert.alert('Error', errorMessage);
            }
        } finally {
            setLoading(false);
        }
    };

    const getStoredToken = async (): Promise<string> => {
        if (Platform.OS === 'web') {
            return localStorage.getItem('access_token') || '';
        } else {
            const { secureStorage } = require('../../../utils/secureStorage');
            return await secureStorage.getItem('access_token') || '';
        }
    };

    const formatDateForDisplay = (dateString: string): string => {
        if (!dateString) return '';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    };

    const allowedGenders: ProfileData['gender'][] = ["MALE", "FEMALE", "OTHER", "NON_BINARY", "PREFER_NOT_TO_SAY"];
    const typedGender = allowedGenders.includes(profileData.gender) ? profileData.gender : "MALE";

  return (
    <ScreenLayout variant="auth">
      <View style={styles.headerContainer}>
        <View style={styles.headerIconContainer}>
          <Text style={styles.headerIcon}>✨</Text>
        </View>
        <Typography variant="h1" align="center" style={styles.headerTitle}>
          Complete Profile
        </Typography>
        <Typography variant="body" align="center" style={styles.headerSubtitle}>
          Please provide your details so we can personalize your GSY Pharma experience.
        </Typography>
      </View>
      
      <View style={styles.formWrapper}>
          {/* Full Name */}
          <View style={styles.inputGroup}>
            <View style={{ gap: 14 }}>
              <View>
                <Typography variant="caption" style={styles.subLabel}>First Name *</Typography>
                <Input
                  placeholder="e.g. Juan"
                  value={profileData.first_name}
                  onChangeText={(value: string) => updateField('first_name', value)}
                />
              </View>
              <View>
                <Typography variant="caption" style={styles.subLabel}>Middle Name <Text style={{fontWeight: '400', color: '#94A3B8'}}>(Optional)</Text></Typography>
                <Input
                  placeholder="e.g. Dela Cruz"
                  value={profileData.middle_name}
                  onChangeText={(value: string) => updateField('middle_name', value)}
                />
              </View>
              <View>
                <Typography variant="caption" style={styles.subLabel}>Last Name *</Typography>
                <Input
                  placeholder="e.g. Santos"
                  value={profileData.last_name}
                  onChangeText={(value: string) => updateField('last_name', value)}
                />
              </View>
            </View>
          </View>

          {/* Gender */}
          <View style={styles.inputGroup}>
            <Typography variant="caption" style={styles.label}>Gender *</Typography>
            <GenderPicker 
                selectedValue={typedGender}
                onValueChange={value => updateField('gender', value as ProfileData['gender'])}
            />
          </View>

          {/* Birthdate */}
          <View style={styles.inputGroup}>
            <Typography variant="caption" style={styles.label}>Birthdate *</Typography>
            <TouchableOpacity
              style={styles.pickerTouchable}
              onPress={() => setShowDatePicker(true)}
            >
              <Typography variant="body" color={profileData.date_of_birth ? 'primary' : 'secondary'}>
                {profileData.date_of_birth ? formatDateForDisplay(profileData.date_of_birth) : 'Select Birthdate'}
              </Typography>
            </TouchableOpacity>
            
            <Modal
              visible={showDatePicker}
              transparent
              animationType="fade"
              onRequestClose={() => setShowDatePicker(false)}
            >
              <DatePickerInputs
                selectedDate={profileData.date_of_birth}
                onDateChange={(date) => updateField('date_of_birth', date)}
                onClose={() => setShowDatePicker(false)}
              />
            </Modal>
          </View>

          {/* Contact Number */}
          <View style={styles.inputGroup}>
            <Typography variant="caption" style={styles.label}>Contact Number *</Typography>
            <Input
              placeholder="09xx xxx xxxx"
              value={profileData.phone_number}
              onChangeText={(value: string) => {
                const numericValue = value.replace(/[^0-9]/g, '').slice(0, 11);
                updateField('phone_number', numericValue);
              }}
              keyboardType="numeric"
              maxLength={11}
            />
          </View>

          {/* Address */}
          <View style={{ marginBottom: 24 }}>
            <Typography variant="caption" style={styles.label}>Address *</Typography>
            <PhilippineAddressSelector 
              onAddressChange={handleAddressChange}
              initialAddress={{ province: profileData.province, city: profileData.city, barangay: profileData.barangay, region: '' }}
              initialAddressNames={{ provinceName: profileData.provinceName, cityName: profileData.cityName, barangayName: profileData.barangayName }}
            />
          </View>

          {/* Submit Button */}
          <TouchableOpacity 
            style={[styles.submitButton, loading && styles.submitButtonDisabled]} 
            onPress={handleSubmit} 
            disabled={loading}
            activeOpacity={0.8}
          >
            <Text style={styles.submitButtonText}>
              {loading ? 'Saving...' : 'Complete Profile'}
            </Text>
          </TouchableOpacity>

        {error ? (
          <View style={styles.errorText}>
            <Typography variant="caption" color="secondary" align="center" style={{ color: '#EF4444' }}>{error}</Typography>
          </View>
        ) : null}
      </View>

      {/* Success Modal */}
      <Modal visible={showSuccess} transparent animationType="fade">
        <View style={styles.successModalContainer}>
          <View style={styles.successModalContent}>
            <View style={styles.successIconWrapper}>
              <Text style={styles.successEmoji}>🎉</Text>
            </View>
            <Typography variant="h2" style={styles.successTitle}>Welcome to GSY Pharma!</Typography>
            <Typography variant="body" style={styles.successMessage}>
              Your profile has been completed successfully. We are preparing your personalized dashboard...
            </Typography>
          </View>
        </View>
      </Modal>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  headerContainer: {
    paddingBottom: 24,
    alignItems: 'center',
  },
  headerIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#E0F2FE',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerIcon: {
    fontSize: 28,
  },
  headerTitle: {
    marginBottom: 12,
    color: '#0F172A',
    fontWeight: '800',
    fontSize: 28,
  },
  headerSubtitle: {
    color: '#64748B',
    lineHeight: 22,
    maxWidth: '90%',
  },
  formWrapper: {
    width: '100%',
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    marginBottom: 8,
    color: '#334155',
    fontWeight: '700',
    fontSize: 14,
  },
  subLabel: {
    marginBottom: 6,
    color: '#475569',
    fontWeight: '600',
    fontSize: 13,
  },
  pickerTouchable: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 16,
    backgroundColor: '#F8FAFC',
    minHeight: 54,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
  },
  pickerModalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 12,
    width: '85%',
    maxWidth: 340,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 10,
  },
  pickerOption: {
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F7FF',
  },
  submitButton: {
    backgroundColor: '#2563EB',
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
    marginTop: 16,
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
  submitButtonDisabled: {
    backgroundColor: '#94A3B8',
    shadowOpacity: 0,
    elevation: 0,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
    letterSpacing: 0.5,
  },
  errorText: {
    marginTop: 20,
    paddingHorizontal: 20,
    backgroundColor: '#FEF2F2',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  // Success Modal Styles
  successModalContainer: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  successModalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    padding: 32,
    alignItems: 'center',
    width: '100%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.2,
    shadowRadius: 32,
    elevation: 10,
  },
  successIconWrapper: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#F0FDF4',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  successEmoji: {
    fontSize: 40,
  },
  successTitle: {
    color: '#0F172A',
    fontWeight: '800',
    fontSize: 24,
    marginBottom: 12,
    textAlign: 'center',
  },
  successMessage: {
    color: '#475569',
    textAlign: 'center',
    lineHeight: 24,
    fontSize: 16,
  },
  // Date Picker Styles
  datePickerModal: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
  },
  datePickerContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    width: '90%',
    maxWidth: 400,
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 10,
  },
  datePickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  datePickerTitle: {
    color: '#0F172A',
    fontWeight: '700',
  },
  datePickerClose: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  datePickerCloseText: {
    fontSize: 16,
    color: '#64748B',
  },
  datePickerBody: {
    flexDirection: 'row',
    padding: 24,
    maxHeight: 320,
  },
  datePickerColumn: {
    flex: 1,
    marginHorizontal: 8,
  },
  datePickerLabel: {
    textAlign: 'center',
    marginBottom: 12,
    color: '#475569',
    fontWeight: '600',
  },
  datePickerScroll: {
    maxHeight: 220,
  },
  datePickerOption: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginVertical: 2,
    alignItems: 'center',
  },
  datePickerOptionSelected: {
    backgroundColor: '#EFF6FF',
  },
  datePickerFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 24,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  datePickerCancel: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    marginRight: 10,
  },
  datePickerConfirm: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    marginLeft: 10,
  },
});