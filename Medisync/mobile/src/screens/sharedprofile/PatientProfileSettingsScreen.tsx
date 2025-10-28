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
import { useAppointmentSocket } from '../shared_appointments/hooks';
import Input from '../lsmobileandweb/sharedUI/components/Input';
import Button from '../lsmobileandweb/sharedUI/components/Button';
import PhilippineAddressSelector from '../lsmobileandweb/sharedUI/components/PhilippineAddressSelector';
import axios from 'axios';
import { getApiUrl } from '../../utils/networkConfig';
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
  return (
    <View style={styles.completionContainer}>
      <View style={[styles.completionBar, { width: `${percent}%` }]} />
      <Text style={styles.completionText}>Profile Completion: {percent}%</Text>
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

export default function PatientProfileSettingsScreen() {
  const navigation = useNavigation();
  const route = useRoute();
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
    setProfile(prev => ({ ...prev, [field]: value }));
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
    setSaving(true);
    try {
      const formattedAddress = `${profile.barangayName || ''}, ${profile.cityName || ''}, ${profile.provinceName || ''}`.replace(/^, |, ,/g, '').replace(/, $/, '');
      
      if (addNew) {
        // Creating a new dependent patient
        const patientData = {
          first_name: profile.first_name,
          middle_name: profile.middle_name,
          last_name: profile.last_name,
          phone_number: profile.phone_number,
          date_of_birth: profile.date_of_birth,
          gender: profile.gender,
          address: formattedAddress,
          relationship_to_user: (profile.relationship_to_user as any) || 'DEPENDENT'
        };

        await addPatient(patientData);
        Alert.alert('Success', 'Dependent patient added successfully!');
        navigation.goBack();
      } else if (patientId) {
        // 🔥 FIX: Updating existing patient (dependent)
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
        navigation.goBack();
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
        navigation.goBack();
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
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
              <Text style={styles.backButtonText}>← Back</Text>
            </TouchableOpacity>
            <Text style={styles.title}>{addNew ? '👶 Add Dependent Patient' : '👤 Profile Information'}</Text>
          </View>
        
        <ProfileCompletionBar percent={completionPercent} />
        
        <View style={styles.card}>
          {/* Name */}
          <TouchableOpacity style={styles.row} onPress={() => handleExpand('name')}>
            <Text style={styles.label}>Name</Text>
            <Text style={styles.value} numberOfLines={1}>{getDisplayName()}</Text>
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
                placeholder="Middle Name"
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
{addNew && (
  <View style={{ marginVertical: 12 }}>
    <Text style={{ marginBottom: 6, fontWeight: 'bold', color: '#22223b' }}>Relationship to user</Text>
    <TouchableOpacity
      style={styles.relationshipPickerTouchable}
      onPress={() => setShowRelationshipPicker(true)}
    >
      <Text style={[
        styles.relationshipPickerText,
        profile.relationship_to_user ? styles.relationshipPickerTextSelected : styles.relationshipPickerTextPlaceholder
      ]}>
        {profile.relationship_to_user 
          ? relationshipOptions.find(opt => opt.value === profile.relationship_to_user)?.label || 'Select Relationship'
          : 'Select Relationship'
        }
      </Text>
      <Text style={styles.relationshipPickerArrow}>▼</Text>
    </TouchableOpacity>
    
    <RelationshipPickerModal
      visible={showRelationshipPicker}
      selectedValue={profile.relationship_to_user || ''}
      onClose={() => setShowRelationshipPicker(false)}
      onSelect={(value) => setProfile(prev => ({ ...prev, relationship_to_user: value }))}
    />
  </View>
)}
          <View style={styles.separator} />

          {/* Contact */}
          <TouchableOpacity style={styles.row} onPress={() => handleExpand('contact')}>
            <Text style={styles.label}>Contact</Text>
            <Text style={styles.value} numberOfLines={1}>{getDisplayContact()}</Text>
          </TouchableOpacity>
          {expanded === 'contact' && (
            <View style={styles.expandedContent}>
              <Input
                placeholder="Phone Number (09XXXXXXXXX)"
                value={profile.phone_number}
                onChangeText={(val: string) => handleInput('phone_number', val)}
                style={styles.input}
                keyboardType="phone-pad"
                autoFocus
              />
            </View>
          )}
          <View style={styles.separator} />

          {/* Address */}
          <TouchableOpacity style={styles.row} onPress={() => setAddressModal(true)}>
            <Text style={styles.label}>Address</Text>
            <Text style={styles.value} numberOfLines={1}>{getDisplayAddress()}</Text>
          </TouchableOpacity>
          <View style={styles.separator} />

          {/* Date of Birth */}
          <TouchableOpacity style={styles.row} onPress={() => setShowDatePicker(true)}>
            <Text style={styles.label}>Date of Birth</Text>
            <Text style={styles.value} numberOfLines={1}>
              {profile.date_of_birth ? formatDateForDisplay(profile.date_of_birth) : 'Select Birthdate'}
            </Text>
          </TouchableOpacity>
          {showDatePicker && (
            <DatePickerModal
              visible={showDatePicker}
              initialDate={profile.date_of_birth}
              onClose={() => setShowDatePicker(false)}
              onConfirm={(date) => setProfile(prev => ({ ...prev, date_of_birth: date }))}
            />
          )}
          <View style={styles.separator} />

          {/* Gender */}
          <TouchableOpacity style={styles.row} onPress={() => handleExpand('gender')}>
            <Text style={styles.label}>Gender</Text>
            <Text style={styles.value} numberOfLines={1}>{getDisplayGender()}</Text>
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
        
        <Button
          title={saving ? 'Saving...' : (addNew ? 'Add Dependent Patient' : 'Save Changes')}
          style={styles.saveButton}
          onPress={handleSaveChanges}
          disabled={saving}
          loading={saving}
        />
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
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  backButton: {
    marginRight: 16,
  },
  backButtonText: {
    fontSize: 16,
    color: '#2563eb',
    fontWeight: '600',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1e293b',
    flex: 1,
  },
  completionContainer: {
    backgroundColor: '#dbeafe',
    borderRadius: 12,
    height: 48,
    margin: 20,
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  completionBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: '#2563eb',
    borderRadius: 12,
    zIndex: 1,
  },
  completionText: {
    color: '#1e40af',
    alignSelf: 'center',
    fontWeight: '700',
    fontSize: 14,
    zIndex: 2,
  },
  card: {
    backgroundColor: '#ffffff',
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 16,
    paddingVertical: 20,
    paddingHorizontal: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    minHeight: 56,
  },
  label: {
    color: '#374151',
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
  value: {
    color: '#6b7280',
    fontSize: 15,
    flex: 1,
    textAlign: 'right',
  },
  expandedContent: {
    paddingTop: 8,
    paddingBottom: 8,
  },
  input: {
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    marginBottom: 12,
    fontSize: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    color: '#374151',
  },
  separator: {
    height: 1,
    backgroundColor: '#f3f4f6',
    marginVertical: 4,
  },
  genderContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  genderBtn: {
    borderColor: '#d1d5db',
    borderWidth: 2,
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    minWidth: 80,
    alignItems: 'center',
  },
  genderSelected: {
    backgroundColor: '#2563eb',
    borderColor: '#2563eb',
  },
  genderText: {
    color: '#6b7280',
    fontWeight: '600',
    fontSize: 14,
  },
  genderTextSelected: {
    color: '#ffffff',
  },
  saveButton: {
    marginHorizontal: 20,
    marginBottom: 32,
    borderRadius: 12,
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