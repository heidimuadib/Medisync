import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  ScrollView, 
  Modal, 
  Alert,
  Platform,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { usePatient } from '../../context/PatientContext';
import { useWebNav } from '../../navigation/web/WebNavContext';
import { useAppointmentSocket } from '../shared_appointments/hooks';
import Input from '../lsmobileandweb/sharedUI/components/Input';
import Button from '../lsmobileandweb/sharedUI/components/Button';
import PhilippineAddressSelector from '../lsmobileandweb/sharedUI/components/PhilippineAddressSelector';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import { getApiUrl } from '../../utils/networkConfig';

// Safe gradient wrapper
let LinearGradientComponent: React.ComponentType<any> | null = null;
try {
  LinearGradientComponent = require('expo-linear-gradient').LinearGradient;
} catch (e) {
  LinearGradientComponent = null;
}

const SafeGradient = ({ colors, style, children, ...props }: any) => {
  if (Platform.OS === 'web' && LinearGradientComponent) {
    return (
      <LinearGradientComponent colors={colors} style={style} {...props}>
        {children}
      </LinearGradientComponent>
    );
  }
  return (
    <View style={[style, { backgroundColor: colors[0] || '#1e40af' }]}>
      {children}
    </View>
  );
};
// Remove Picker import - we'll use a custom modal instead

interface ProfileData {
  first_name: string;
  middle_name: string;
  last_name: string;
  phone_number: string;
  date_of_birth: string;
  gender: 'MALE' | 'FEMALE' | 'OTHER' | 'NON_BINARY' | 'PREFER_NOT_TO_SAY';
  address: string;
  province?: string;
  city?: string;
  barangay?: string;
  provinceName?: string;
  cityName?: string;
  barangayName?: string;
  region?: string;
  relationship_to_user?: string; // Added for new dependent
}

const genderOptions = [
  { label: 'Male', value: 'MALE' },
  { label: 'Female', value: 'FEMALE' },
  { label: 'Other', value: 'OTHER' },
  { label: 'Non-binary', value: 'NON_BINARY' },
  { label: 'Prefer not to say', value: 'PREFER_NOT_TO_SAY' },
];

const relationshipOptions = [
  { label: 'Son', value: 'SON' },
  { label: 'Daughter', value: 'DAUGHTER' },
  { label: 'Spouse', value: 'SPOUSE' },
  { label: 'Father', value: 'FATHER' },
  { label: 'Mother', value: 'MOTHER' },
  { label: 'Brother', value: 'BROTHER' },
  { label: 'Sister', value: 'SISTER' },
  { label: 'Grandfather', value: 'GRANDFATHER' },
  { label: 'Grandmother', value: 'GRANDMOTHER' },
  { label: 'Uncle', value: 'UNCLE' },
  { label: 'Aunt', value: 'AUNT' },
  { label: 'Cousin', value: 'COUSIN' },
  { label: 'Other', value: 'OTHER' },
];

function ProfileCompletionBar({ percent }: { percent: number }) {
  const getCompletionColor = () => {
    if (percent >= 80) return '#22c55e';
    if (percent >= 50) return '#f59e0b';
    return '#3b82f6';
  };
  
  return (
    <View style={styles.completionCard}>
      <View style={styles.completionHeader}>
        <View style={styles.completionIconWrap}>
          <Ionicons name="checkmark-circle" size={20} color={getCompletionColor()} />
        </View>
        <View style={styles.completionInfo}>
          <Text style={styles.completionTitle}>Profile Completion</Text>
          <Text style={styles.completionSubtitle}>
            {percent >= 100 ? 'All done!' : `${100 - percent}% remaining`}
          </Text>
        </View>
        <Text style={[styles.completionPercent, { color: getCompletionColor() }]}>{percent}%</Text>
      </View>
      <View style={styles.completionBarBg}>
        <View style={[styles.completionBarFill, { width: `${percent}%`, backgroundColor: getCompletionColor() }]} />
      </View>
    </View>
  );
}

function calculateProfileCompletion(profile: ProfileData): number {
  let completed = 0;
  const total = 5; // Total fields to check
  
  // Name (first + last name required)
  if (profile.first_name?.trim() && profile.last_name?.trim()) completed++;
  
  // Contact
  if (profile.phone_number?.trim()) completed++;
  
  // Date of birth
  if (profile.date_of_birth?.trim()) completed++;
  
  // Gender
  if (profile.gender) completed++;
  
  // Address (either formatted address OR province/city/barangay)
  if (profile.address?.trim() || (profile.province && profile.city && profile.barangay)) completed++;
  
  return Math.round((completed / total) * 100);
}

function parseAddress(address: string) {
  if (!address) return { province: '', city: '', barangay: '', provinceName: '', cityName: '', barangayName: '', region: '' };
  
  const parts = address.split(',').map(part => part.trim());
  return {
    province: '',
    city: '',
    barangay: '',
    region: '',
    provinceName: parts[2] || '',
    cityName: parts[1] || '',
    barangayName: parts[0] || ''
  };
}

export default function PatientProfileSettingsScreen(props: any) {
  const navigation = Platform.OS !== 'web' ? (useNavigation() as any) : null;
  const webNav = useWebNav();
  const route = Platform.OS !== 'web' ? (useRoute() as any) : (props?.route || { params: {} });
  const { user, setUserState, refreshUser } = useAuth();
  const { addPatient, loadPatients, updatePatient } = usePatient();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [addressModal, setAddressModal] = useState(false);
  const [showRelationshipPicker, setShowRelationshipPicker] = useState(false);
  const [profile, setProfile] = useState<ProfileData>({
    first_name: '',
    middle_name: '',
    last_name: '',
    phone_number: '',
    date_of_birth: '',
    gender: 'MALE',
    address: '',
    province: '',
    city: '',
    barangay: '',
    provinceName: '',
    cityName: '',
    barangayName: '',
    region: '',
    relationship_to_user: relationshipOptions.find(opt => opt.label === 'Son')?.value || 'SON',
  });
  const [localAddress, setLocalAddress] = useState({
    province: '',
    city: '',
    barangay: '',
    provinceName: '',
    cityName: '',
    barangayName: '',
    region: '',
    formatted: ''
  });
  // Detect if we're adding a new dependent or editing
  const { addNew, relationship_to_user, patientId } = (route.params ?? {}) as { addNew?: boolean, relationship_to_user?: string, patientId?: string };
  const { patients } = usePatient();
  
  // 🔥 REAL-TIME: Set up socket listeners for patient updates
  useAppointmentSocket(() => {
    // Refresh patients when appointments/patients are updated
    console.log('🔥 Real-time event - refreshing patient list');
    // Don't reload when adding new - it will reset the form!
    if (!addNew) {
      loadPatients();
    }
  });

  // Load patients when component mounts - only once on mount
  useEffect(() => {
    loadPatients();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Set up initial profile - only when relevant params change, not on every patients update
  useEffect(() => {
    if (addNew) {
      setProfile({
        first_name: '',
        middle_name: '',
        last_name: '',
        phone_number: '',
        date_of_birth: '',
        gender: 'MALE',
        address: '',
        province: '',
        city: '',
        barangay: '',
        provinceName: '',
        cityName: '',
        barangayName: '',
        region: '',
        relationship_to_user: relationshipOptions.find(opt => opt.label === 'Son')?.value || 'SON',
      } as any);
      setLocalAddress({
        province: '',
        city: '',
        barangay: '',
        provinceName: '',
        cityName: '',
        barangayName: '',
        region: '',
        formatted: '',
      });
    } else if (patientId && patients.length > 0) {
      // 🔥 FIX: Load specific patient data when patientId is provided
      const selectedPatient = patients.find(p => p.id === patientId);
      if (selectedPatient) {
        const addressData = parseAddress(selectedPatient.address || '');
        setProfile({
          first_name: selectedPatient.first_name || '',
          middle_name: selectedPatient.middle_name || '',
          last_name: selectedPatient.last_name || '',
          phone_number: selectedPatient.phone_number || '',
          date_of_birth: selectedPatient.date_of_birth || '',
          gender: (selectedPatient.gender as ProfileData['gender']) || 'MALE',
          address: selectedPatient.address || '',
          relationship_to_user: selectedPatient.relationship_to_user || 'SON',
          ...addressData
        });
        setLocalAddress({
          ...addressData,
          formatted: selectedPatient.address || ''
        });
      }
    } else if (user) {
      // Existing logic for editing self
      const addressData = parseAddress(user.address || '');
      setProfile({
        first_name: user.first_name || '',
        middle_name: user.middle_name || '',
        last_name: user.last_name || '',
        phone_number: user.phone_number || '',
        date_of_birth: user.date_of_birth || '',
        gender: (user.gender as ProfileData['gender']) || 'MALE',
        address: user.address || '',
        ...addressData
      });
      setLocalAddress({
        ...addressData,
        formatted: user.address || ''
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, addNew, relationship_to_user, patientId]); // Removed 'patients' from deps to prevent re-triggering on every list update

  const getStoredToken = async (): Promise<string> => {
    if (Platform.OS === 'web') {
      return localStorage.getItem('access_token') || '';
    } else {
      const { secureStorage } = require('../../utils/secureStorage');
      return await secureStorage.getItem('access_token') || '';
    }
  };

  const handleExpand = (key: string) => setExpanded(expanded === key ? null : key);
  
  const handleInput = (field: keyof ProfileData, value: any) => {
    if (field === 'phone_number') {
      // Allow only numbers and restrict to 11 characters
      const numericValue = value.replace(/[^0-9]/g, '').slice(0, 11);
      setProfile(prev => ({ ...prev, [field]: numericValue }));
    } else {
      setProfile(prev => ({ ...prev, [field]: value }));
    }
  };

  const handleAddressSave = () => {
    const formattedAddress = `${localAddress.barangayName || ''}, ${localAddress.cityName || ''}, ${localAddress.provinceName || ''}`.replace(/^, |, ,/g, '').replace(/, $/, '');
    setProfile(prev => ({ 
      ...prev, 
      address: formattedAddress,
      province: localAddress.province,
      city: localAddress.city,
      barangay: localAddress.barangay,
      provinceName: localAddress.provinceName,
      cityName: localAddress.cityName,
      barangayName: localAddress.barangayName,
      region: localAddress.region
    }));
    setAddressModal(false);
  };

  const handleSaveChanges = async () => {
    // Validate phone number - must be exactly 11 digits
    if (profile.phone_number && !/^\d{11}$/.test(profile.phone_number)) {
      Alert.alert('Invalid Phone Number', 'Phone number must be exactly 11 digits (e.g. 09123456789)');
      setSaving(false);
      return;
    }

    setSaving(true);
    try {
      const formattedAddress = `${profile.barangayName || ''}, ${profile.cityName || ''}, ${profile.provinceName || ''}`.replace(/^, |, ,/g, '').replace(/, $/, '');
      
      if (addNew) {
        // Creating a new family member patient
        const patientData = {
          first_name: profile.first_name,
          middle_name: profile.middle_name,
          last_name: profile.last_name,
          phone_number: profile.phone_number,
          date_of_birth: profile.date_of_birth,
          gender: profile.gender,
          address: formattedAddress,
          relationship_to_user: (profile.relationship_to_user as any) || 'FAMILY'
        };

        await addPatient(patientData);
        Alert.alert('Success', 'Family member added successfully!');
        if (navigation && typeof navigation.goBack === 'function' && navigation.canGoBack()) {
          navigation.goBack();
        } else if (webNav) {
          webNav.setActiveScreen('profile-family');
        }
      } else if (patientId) {
        // 🔥 FIX: Updating existing patient (family member)
        const patientData = {
          first_name: profile.first_name,
          middle_name: profile.middle_name,
          last_name: profile.last_name,
          phone_number: profile.phone_number,
          date_of_birth: profile.date_of_birth,
          gender: profile.gender,
          address: formattedAddress,
          relationship_to_user: profile.relationship_to_user as any
        };

        await updatePatient(patientId, patientData);
        Alert.alert('Success', 'Patient information updated successfully!');
        if (navigation && typeof navigation.goBack === 'function' && navigation.canGoBack()) {
          navigation.goBack();
        } else if (webNav) {
          webNav.setActiveScreen('profile-family');
        }
      } else {
        // Updating existing user profile
        const response = await axios.post(getApiUrl('/auth/complete-profile'), {
          first_name: profile.first_name,
          middle_name: profile.middle_name,
          last_name: profile.last_name,
          phone_number: profile.phone_number,
          date_of_birth: profile.date_of_birth,
          gender: profile.gender,
          address: formattedAddress
        }, {
          headers: {
            Authorization: `Bearer ${await getStoredToken()}`,
          },
        });

        const updatedUser = response.data.user;
        setUserState(updatedUser);
        
        // Refresh user data from server to ensure profile_completed is updated
        try {
          await refreshUser();
        } catch (refreshError) {
          console.error('Error refreshing user data:', refreshError);
        }

        Alert.alert('Success', 'Profile updated successfully!');
        if (navigation && typeof navigation.goBack === 'function' && navigation.canGoBack()) {
          navigation.goBack();
        } else if (webNav) {
          webNav.setActiveScreen('profile');
        }
      }
    } catch (error: any) {
      console.error('Profile update error:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const getDisplayName = () => {
    const parts = [profile.first_name, profile.middle_name, profile.last_name].filter(Boolean);
    return parts.length > 0 ? parts.join(' ') : 'Not set';
  };

  const getDisplayContact = () => {
    return profile.phone_number || 'Not set';
  };

  const getDisplayAddress = () => {
    return profile.address || 'Not set';
  };

  const getDisplayDob = () => {
    if (!profile.date_of_birth) return 'Not set';
    try {
      const date = new Date(profile.date_of_birth);
      return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    } catch {
      return profile.date_of_birth;
    }
  };

  const getDisplayGender = () => {
    const option = genderOptions.find(opt => opt.value === profile.gender);
    return option ? option.label : 'Not set';
  };

  const completionPercent = calculateProfileCompletion(profile);

  // --- New local state for DoB picker ---
  const [showDatePicker, setShowDatePicker] = useState(false);

// Format the date for display
function formatDateForDisplay(dateString: string): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

// Modern Relationship Picker Modal Component
const RelationshipPickerModal = ({
  visible,
  selectedValue,
  onClose,
  onSelect
}: {
  visible: boolean;
  selectedValue: string;
  onClose: () => void;
  onSelect: (value: string) => void;
}) => {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.relationshipPickerModal}>
        <View style={styles.relationshipPickerContent}>
          <View style={styles.relationshipPickerHeader}>
            <Text style={styles.relationshipPickerTitle}>Select Relationship</Text>
            <TouchableOpacity onPress={onClose} style={styles.relationshipPickerClose}>
              <Text style={styles.relationshipPickerCloseText}>✕</Text>
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.relationshipPickerList} showsVerticalScrollIndicator={false}>
            {relationshipOptions.map((option) => (
              <TouchableOpacity
                key={option.value}
                style={[
                  styles.relationshipPickerOption,
                  selectedValue === option.value && styles.relationshipPickerOptionSelected
                ]}
                onPress={() => {
                  onSelect(option.value);
                  onClose();
                }}
              >
                <Text style={[
                  styles.relationshipPickerOptionText,
                  selectedValue === option.value && styles.relationshipPickerOptionTextSelected
                ]}>
                  {option.label}
                </Text>
                {selectedValue === option.value && (
                  <Text style={styles.relationshipPickerCheckmark}>✓</Text>
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

  // --- DatePickerModal component ---
  const DatePickerModal = ({
    visible,
    initialDate,
    onClose,
    onConfirm
  }: {
    visible: boolean;
    initialDate: string;
    onClose: () => void;
    onConfirm: (date: string) => void;
  }) => {
    const currentDate = initialDate ? new Date(initialDate) : new Date();
    const [year, setYear] = useState(currentDate.getFullYear());
    const [month, setMonth] = useState(currentDate.getMonth() + 1);
    const [day, setDay] = useState(currentDate.getDate());

    useEffect(() => {
      if (initialDate) {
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
    return (
      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={onClose}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center' }}>
          <View style={{ backgroundColor: '#fff', borderRadius: 14, width: 320, padding: 20, maxHeight: 400 }}>
            <Text style={{ fontSize: 17, fontWeight: 'bold', marginBottom: 10 }}>Select Birthdate</Text>
            <View style={{ flexDirection: 'row', height: 150, marginBottom: 10 }}>
              {/* Year column */}
              <View style={{ flex: 1 }}>
                <Text style={{ textAlign: 'center', fontWeight: 'bold', marginBottom: 4 }}>Year</Text>
                <ScrollView>
                  {years.map((y) => (
                    <TouchableOpacity key={y} onPress={() => setYear(y)} style={{ backgroundColor: year === y ? '#dbeafe' : undefined, padding: 8, borderRadius: 5 }}>
                      <Text style={{ textAlign: 'center', color: year === y ? '#2563eb' : '#22223b' }}>{y}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
              {/* Month column */}
              <View style={{ flex: 1, marginHorizontal: 4 }}>
                <Text style={{ textAlign: 'center', fontWeight: 'bold', marginBottom: 4 }}>Month</Text>
                <ScrollView>
                  {months.map((m) => (
                    <TouchableOpacity key={m} onPress={() => setMonth(m)} style={{ backgroundColor: month === m ? '#dbeafe' : undefined, padding: 8, borderRadius: 5 }}>
                      <Text style={{ textAlign: 'center', color: month === m ? '#2563eb' : '#22223b' }}>{m}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
              {/* Day column */}
              <View style={{ flex: 1 }}>
                <Text style={{ textAlign: 'center', fontWeight: 'bold', marginBottom: 4 }}>Day</Text>
                <ScrollView>
                  {days.map((d) => (
                    <TouchableOpacity key={d} onPress={() => setDay(d)} style={{ backgroundColor: day === d ? '#dbeafe' : undefined, padding: 8, borderRadius: 5 }}>
                      <Text style={{ textAlign: 'center', color: day === d ? '#2563eb' : '#22223b' }}>{d}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
              <TouchableOpacity onPress={onClose} style={{ flex: 1, padding: 12, borderRadius: 8, backgroundColor: '#e5e7eb', alignItems: 'center' }}>
                <Text style={{ color: '#64748b' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleConfirm} style={{ flex: 1, padding: 12, borderRadius: 8, backgroundColor: '#2563eb', alignItems: 'center' }}>
                <Text style={{ color: '#fff' }}>Confirm</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer} edges={['top', 'left', 'right', 'bottom']}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={styles.loadingText}>Loading profile...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#1e40af" />
      
      {/* Modern Header */}
      <SafeGradient
        colors={['#1e40af', '#3b82f6', '#60a5fa']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerGradient}
      >
        <View style={styles.headerBar}>
          <TouchableOpacity 
            style={styles.backBtn} 
            onPress={() => {
              if (navigation && typeof navigation.goBack === 'function' && navigation.canGoBack()) {
                navigation.goBack();
              } else if (webNav) {
                webNav.setActiveScreen('profile');
              }
            }}
          >
            <Ionicons name="arrow-back" size={22} color="#fff" />
          </TouchableOpacity>
          <View style={styles.headerTitleWrap}>
            <Text style={styles.headerTitle}>
              {addNew ? 'Add Family Member' : 'Edit Profile'}
            </Text>
            <Text style={styles.headerSubtitle}>
              {addNew ? 'Register a dependent' : 'Update your information'}
            </Text>
          </View>
          <View style={styles.headerIconWrap}>
            <Ionicons name={addNew ? 'person-add' : 'person'} size={24} color="rgba(255,255,255,0.9)" />
          </View>
        </View>
      </SafeGradient>

      <ScrollView style={styles.container} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <ProfileCompletionBar percent={completionPercent} />
        
        {/* Form Card */}
        <View style={styles.formCard}>
          <Text style={styles.sectionLabel}>Personal Details</Text>
          
          {/* Name Field */}
          <TouchableOpacity style={styles.fieldRow} onPress={() => handleExpand('name')} activeOpacity={0.7}>
            <View style={[styles.fieldIcon, { backgroundColor: '#EEF2FF' }]}>
              <Ionicons name="person-outline" size={18} color="#6366f1" />
            </View>
            <View style={styles.fieldContent}>
              <Text style={styles.fieldLabel}>Full Name</Text>
              <Text style={styles.fieldValue} numberOfLines={1}>{getDisplayName()}</Text>
            </View>
            <Ionicons name={expanded === 'name' ? 'chevron-up' : 'chevron-down'} size={20} color="#94a3b8" />
          </TouchableOpacity>
          
          {expanded === 'name' && (
            <View style={styles.expandedContent}>
              <Input
                placeholder="First Name"
                value={profile.first_name}
                onChangeText={(val: string) => handleInput('first_name', val)}
                style={styles.input}
                autoFocus
              />
              <Input
                placeholder="Middle Name (Optional)"
                value={profile.middle_name}
                onChangeText={(val: string) => handleInput('middle_name', val)}
                style={styles.input}
              />
              <Input
                placeholder="Last Name"
                value={profile.last_name}
                onChangeText={(val: string) => handleInput('last_name', val)}
                style={styles.input}
              />
            </View>
          )}

          {/* Relationship (only for new dependents) */}
          {addNew && (
            <>
              <TouchableOpacity 
                style={styles.fieldRow} 
                onPress={() => setShowRelationshipPicker(true)}
                activeOpacity={0.7}
              >
                <View style={[styles.fieldIcon, { backgroundColor: '#FEF3C7' }]}>
                  <Ionicons name="people-outline" size={18} color="#d97706" />
                </View>
                <View style={styles.fieldContent}>
                  <Text style={styles.fieldLabel}>Relationship</Text>
                  <Text style={styles.fieldValue}>
                    {profile.relationship_to_user 
                      ? relationshipOptions.find(opt => opt.value === profile.relationship_to_user)?.label 
                      : 'Select relationship'}
                  </Text>
                </View>
                <Ionicons name="chevron-down" size={20} color="#94a3b8" />
              </TouchableOpacity>
              
              <RelationshipPickerModal
                visible={showRelationshipPicker}
                selectedValue={profile.relationship_to_user || ''}
                onClose={() => setShowRelationshipPicker(false)}
                onSelect={(value) => setProfile(prev => ({ ...prev, relationship_to_user: value }))}
              />
            </>
          )}

          {/* Contact Field */}
          <TouchableOpacity style={styles.fieldRow} onPress={() => handleExpand('contact')} activeOpacity={0.7}>
            <View style={[styles.fieldIcon, { backgroundColor: '#D1FAE5' }]}>
              <Ionicons name="call-outline" size={18} color="#059669" />
            </View>
            <View style={styles.fieldContent}>
              <Text style={styles.fieldLabel}>Phone Number</Text>
              <Text style={styles.fieldValue} numberOfLines={1}>{getDisplayContact()}</Text>
            </View>
            <Ionicons name={expanded === 'contact' ? 'chevron-up' : 'chevron-down'} size={20} color="#94a3b8" />
          </TouchableOpacity>
          
          {expanded === 'contact' && (
            <View style={styles.expandedContent}>
              <Input
                placeholder="Phone Number (09XXXXXXXXX)"
                value={profile.phone_number}
                onChangeText={(val: string) => handleInput('phone_number', val)}
                style={styles.input}
                keyboardType="phone-pad"
                maxLength={11}
                autoFocus
              />
            </View>
          )}

          {/* Address Field */}
          <TouchableOpacity style={styles.fieldRow} onPress={() => setAddressModal(true)} activeOpacity={0.7}>
            <View style={[styles.fieldIcon, { backgroundColor: '#DBEAFE' }]}>
              <Ionicons name="location-outline" size={18} color="#3b82f6" />
            </View>
            <View style={styles.fieldContent}>
              <Text style={styles.fieldLabel}>Address</Text>
              <Text style={styles.fieldValue} numberOfLines={1}>{getDisplayAddress()}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
          </TouchableOpacity>

          {/* Date of Birth Field */}
          <TouchableOpacity style={styles.fieldRow} onPress={() => setShowDatePicker(true)} activeOpacity={0.7}>
            <View style={[styles.fieldIcon, { backgroundColor: '#FCE7F3' }]}>
              <Ionicons name="calendar-outline" size={18} color="#db2777" />
            </View>
            <View style={styles.fieldContent}>
              <Text style={styles.fieldLabel}>Date of Birth</Text>
              <Text style={styles.fieldValue} numberOfLines={1}>
                {profile.date_of_birth ? formatDateForDisplay(profile.date_of_birth) : 'Select date'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
          </TouchableOpacity>
          
          {showDatePicker && (
            <DatePickerModal
              visible={showDatePicker}
              initialDate={profile.date_of_birth}
              onClose={() => setShowDatePicker(false)}
              onConfirm={(date) => setProfile(prev => ({ ...prev, date_of_birth: date }))}
            />
          )}

          {/* Gender Field */}
          <TouchableOpacity style={styles.fieldRow} onPress={() => handleExpand('gender')} activeOpacity={0.7}>
            <View style={[styles.fieldIcon, { backgroundColor: '#F3E8FF' }]}>
              <Ionicons name="male-female-outline" size={18} color="#9333ea" />
            </View>
            <View style={styles.fieldContent}>
              <Text style={styles.fieldLabel}>Gender</Text>
              <Text style={styles.fieldValue} numberOfLines={1}>{getDisplayGender()}</Text>
            </View>
            <Ionicons name={expanded === 'gender' ? 'chevron-up' : 'chevron-down'} size={20} color="#94a3b8" />
          </TouchableOpacity>
          
          {expanded === 'gender' && (
            <View style={styles.expandedContent}>
              <View style={styles.genderContainer}>
                {genderOptions.map(opt => (
                  <TouchableOpacity
                    key={opt.value}
                    style={[styles.genderBtn, profile.gender === opt.value && styles.genderSelected]}
                    onPress={() => handleInput('gender', opt.value)}
                  >
                    <Text style={[styles.genderText, profile.gender === opt.value && styles.genderTextSelected]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
        </View>
        
        {/* Save Button */}
        <TouchableOpacity 
          style={[styles.saveButton, saving && styles.saveButtonDisabled]} 
          onPress={handleSaveChanges}
          disabled={saving}
          activeOpacity={0.85}
        >
          {saving ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <>
              <Ionicons name={addNew ? 'person-add' : 'checkmark-circle'} size={20} color="#fff" />
              <Text style={styles.saveButtonText}>
                {addNew ? 'Add Family Member' : 'Save Changes'}
              </Text>
            </>
          )}
        </TouchableOpacity>
        
        {/* Footer */}
        <View style={styles.footer}>
          <Ionicons name="shield-checkmark" size={14} color="#94a3b8" />
          <Text style={styles.footerText}>Your information is secure and private</Text>
        </View>
      </ScrollView>

      {/* Address Modal */}
      <Modal visible={addressModal} transparent animationType="slide" onRequestClose={() => setAddressModal(false)}>
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Address</Text>
              <TouchableOpacity onPress={() => setAddressModal(false)}>
                <Text style={styles.closeButton}>✕</Text>
              </TouchableOpacity>
            </View>
            
            <PhilippineAddressSelector
              onAddressChange={(addr) => setLocalAddress({ 
                ...addr, 
                formatted: `${addr.barangayName || ''}, ${addr.cityName || ''}, ${addr.provinceName || ''}`,
                region: addr.region || '',
                provinceName: addr.provinceName || '',
                cityName: addr.cityName || '',
                barangayName: addr.barangayName || ''
              })}
              initialAddress={localAddress}
              initialAddressNames={localAddress}
            />
            
            <View style={styles.modalButtons}>
              <Button title="Save Address" onPress={handleAddressSave} style={styles.modalSaveButton} />
              <Button title="Cancel" variant="secondary" onPress={() => setAddressModal(false)} style={styles.modalCancelButton} />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#64748b',
  },
  
  // Header Gradient
  headerGradient: {
    paddingBottom: 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitleWrap: {
    flex: 1,
    marginLeft: 12,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
  headerIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  // Scroll Container
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  scrollContent: {
    paddingTop: 16,
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  
  // Completion Card
  completionCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#1e40af',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  completionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  completionIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#f0fdf4',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  completionInfo: {
    flex: 1,
  },
  completionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1e293b',
  },
  completionSubtitle: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 1,
  },
  completionPercent: {
    fontSize: 20,
    fontWeight: '800',
  },
  completionBarBg: {
    height: 6,
    backgroundColor: '#f1f5f9',
    borderRadius: 3,
    overflow: 'hidden',
  },
  completionBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  
  // Form Card
  formCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#1e40af',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 16,
  },
  
  // Field Row
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  fieldIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  fieldContent: {
    flex: 1,
  },
  fieldLabel: {
    fontSize: 12,
    color: '#64748b',
    marginBottom: 2,
  },
  fieldValue: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1e293b',
  },
  
  // Expanded Content
  expandedContent: {
    paddingTop: 12,
    paddingBottom: 8,
    paddingLeft: 54,
  },
  input: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    marginBottom: 10,
    fontSize: 15,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    color: '#1e293b',
  },
  
  // Gender
  genderContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  genderBtn: {
    borderColor: '#e2e8f0',
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#f8fafc',
  },
  genderSelected: {
    backgroundColor: '#3b82f6',
    borderColor: '#3b82f6',
  },
  genderText: {
    color: '#64748b',
    fontWeight: '600',
    fontSize: 13,
  },
  genderTextSelected: {
    color: '#ffffff',
  },
  
  // Save Button
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3b82f6',
    paddingVertical: 16,
    borderRadius: 14,
    marginBottom: 16,
    gap: 8,
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  saveButtonDisabled: {
    backgroundColor: '#94a3b8',
    shadowOpacity: 0,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
  
  // Footer
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 6,
  },
  footerText: {
    fontSize: 12,
    color: '#94a3b8',
  },
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 24,
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  closeButton: {
    fontSize: 20,
    color: '#6b7280',
    fontWeight: 'bold',
  },
  modalButtons: {
    marginTop: 20,
    gap: 12,
  },
  modalSaveButton: {
    borderRadius: 12,
  },
  modalCancelButton: {
    borderRadius: 12,
  },
  // Relationship Picker Styles
  relationshipPickerTouchable: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#f9fafb',
    minHeight: 50,
  },
  relationshipPickerText: {
    fontSize: 16,
    flex: 1,
  },
  relationshipPickerTextSelected: {
    color: '#1f2937',
    fontWeight: '500',
  },
  relationshipPickerTextPlaceholder: {
    color: '#9ca3af',
  },
  relationshipPickerArrow: {
    fontSize: 12,
    color: '#6b7280',
    marginLeft: 8,
  },
  relationshipPickerModal: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  relationshipPickerContent: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    width: '100%',
    maxWidth: 400,
    maxHeight: '70%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
  },
  relationshipPickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  relationshipPickerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  relationshipPickerClose: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  relationshipPickerCloseText: {
    fontSize: 16,
    color: '#6b7280',
    fontWeight: 'bold',
  },
  relationshipPickerList: {
    maxHeight: 300,
  },
  relationshipPickerOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f9fafb',
  },
  relationshipPickerOptionSelected: {
    backgroundColor: '#eff6ff',
  },
  relationshipPickerOptionText: {
    fontSize: 16,
    color: '#374151',
    flex: 1,
  },
  relationshipPickerOptionTextSelected: {
    color: '#2563eb',
    fontWeight: '600',
  },
  relationshipPickerCheckmark: {
    fontSize: 16,
    color: '#2563eb',
    fontWeight: 'bold',
  },
});