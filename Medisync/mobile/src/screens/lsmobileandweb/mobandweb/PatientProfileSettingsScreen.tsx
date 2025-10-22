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
  StatusBar
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../../context/AuthContext';
import Input from '../sharedUI/components/Input';
import Button from '../sharedUI/components/Button';
import PhilippineAddressSelector from '../sharedUI/components/PhilippineAddressSelector';
import axios from 'axios';
import { getApiUrl } from '../../../utils/networkConfig';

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
}

const genderOptions = [
  { label: 'Male', value: 'MALE' },
  { label: 'Female', value: 'FEMALE' },
  { label: 'Other', value: 'OTHER' },
  { label: 'Non-binary', value: 'NON_BINARY' },
  { label: 'Prefer not to say', value: 'PREFER_NOT_TO_SAY' },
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
  const { user, setUserState, refreshUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [addressModal, setAddressModal] = useState(false);
  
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
    region: ''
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

  // Load user data on mount
  useEffect(() => {
    if (user) {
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
  }, [user]);

  const getStoredToken = async (): Promise<string> => {
    if (Platform.OS === 'web') {
      return localStorage.getItem('access_token') || '';
    } else {
      const { secureStorage } = require('../../../utils/secureStorage');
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
            <Text style={styles.title}>👤 Profile Information</Text>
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
                onChangeText={val => handleInput('first_name', val)}
                style={styles.input}
                autoFocus
              />
              <Input
                placeholder="Middle Name"
                value={profile.middle_name}
                onChangeText={val => handleInput('middle_name', val)}
                style={styles.input}
              />
              <Input
                placeholder="Last Name"
                value={profile.last_name}
                onChangeText={val => handleInput('last_name', val)}
                style={styles.input}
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
                onChangeText={val => handleInput('phone_number', val)}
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
          <TouchableOpacity style={styles.row} onPress={() => handleExpand('dob')}>
            <Text style={styles.label}>Date of Birth</Text>
            <Text style={styles.value} numberOfLines={1}>{getDisplayDob()}</Text>
          </TouchableOpacity>
          {expanded === 'dob' && (
            <View style={styles.expandedContent}>
              <Input
                placeholder="YYYY-MM-DD"
                value={profile.date_of_birth}
                onChangeText={val => handleInput('date_of_birth', val)}
                style={styles.input}
                autoFocus
              />
            </View>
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
          title={saving ? 'Saving...' : 'Save Changes'}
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
              onAddressChange={addr => setLocalAddress({ 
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
});