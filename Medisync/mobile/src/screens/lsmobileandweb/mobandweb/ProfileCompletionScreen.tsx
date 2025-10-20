import React, { useState, useEffect, useRef } from 'react';
import { Platform, Alert, View, Text, ScrollView, TouchableOpacity, Modal } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
// Conditional import for web-only
const useNavigate = Platform.OS === 'web' ? require('react-router-dom').useNavigate : () => null;
import { 
  Typography, 
  Input, 
  Button
} from '../sharedUI';
import PhilippineAddressSelector from '../sharedUI/components/PhilippineAddressSelector';
import { useAuth } from '../../../context/AuthContext';
import axios from 'axios';
import { getApiUrl } from '../../../utils/networkConfig';

type RootStackParamList = {
  ProfileCompletion: undefined;
  PatientTabs: undefined;
  DoctorTabs: undefined;
  StaffTabs: undefined;
};

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

// Platform-specific imports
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

// Custom Date Picker Component
const DatePickerInputs = ({ 
  initialDate, 
  onDateChange, 
  onCancel 
}: { 
  initialDate: Date; 
  onDateChange: (year: number, month: number, day: number) => void; 
  onCancel: () => void; 
}) => {
  const [year, setYear] = useState(initialDate.getFullYear());
  const [month, setMonth] = useState(initialDate.getMonth() + 1);
  const [day, setDay] = useState(initialDate.getDate());

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 100 }, (_, i) => currentYear - i);
  const months = Array.from({ length: 12 }, (_, i) => i + 1);
  const daysInMonth = new Date(year, month, 0).getDate();
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const handleConfirm = () => {
    onDateChange(year, month, day);
  };

  return (
    <View>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 20 }}>
        {/* Year Picker */}
        <View style={{ flex: 1 }}>
           <Typography variant="caption" color="primary" style={{ marginBottom: 6 }}>
             Year
           </Typography>
          <ScrollView style={{ maxHeight: 100, borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 6 }}>
            {years.map((y) => (
              <TouchableOpacity
                key={y}
                style={{
                  padding: 8,
                  backgroundColor: year === y ? '#eff6ff' : '#ffffff',
                  borderBottomWidth: 1,
                  borderBottomColor: '#e0e0e0',
                }}
                onPress={() => setYear(y)}
              >
                <Typography variant="caption" color={year === y ? 'primary' : 'secondary'} align="center">
                  {y}
                </Typography>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Month Picker */}
        <View style={{ flex: 1 }}>
           <Typography variant="caption" color="primary" style={{ marginBottom: 6 }}>
             Month
           </Typography>
          <ScrollView style={{ maxHeight: 100, borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 6 }}>
            {months.map((m) => (
              <TouchableOpacity
                key={m}
                style={{
                  padding: 8,
                  backgroundColor: month === m ? '#eff6ff' : '#ffffff',
                  borderBottomWidth: 1,
                  borderBottomColor: '#e0e0e0',
                }}
                onPress={() => setMonth(m)}
              >
                <Typography variant="caption" color={month === m ? 'primary' : 'secondary'} align="center">
                  {m.toString().padStart(2, '0')}
                </Typography>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Day Picker */}
        <View style={{ flex: 1 }}>
           <Typography variant="caption" color="primary" style={{ marginBottom: 6 }}>
             Day
           </Typography>
          <ScrollView style={{ maxHeight: 100, borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 6 }}>
            {days.map((d) => (
              <TouchableOpacity
                key={d}
                style={{
                  padding: 8,
                  backgroundColor: day === d ? '#eff6ff' : '#ffffff',
                  borderBottomWidth: 1,
                  borderBottomColor: '#e0e0e0',
                }}
                onPress={() => setDay(d)}
              >
                <Typography variant="caption" color={day === d ? 'primary' : 'secondary'} align="center">
                  {d.toString().padStart(2, '0')}
                </Typography>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Button
          title="Cancel"
          variant="secondary"
          onPress={onCancel}
          style={{ flex: 1 }}
        />
        <Button
          title="Confirm"
          variant="primary"
          onPress={handleConfirm}
          style={{ flex: 1 }}
        />
      </View>
    </View>
  );
};

export default function ProfileCompletionScreen() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  
  // Form data
  const [profileData, setProfileData] = useState<ProfileData>({
    first_name: '',
    middle_name: '',
    last_name: '',
    gender: 'MALE',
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

  // Platform-specific navigation
  const navigation = isWeb ? null : useNavigation();
  const navigate = isWeb ? useNavigate() : null;

  useEffect(() => {
    if (!user || didPrefill.current) return;

    const loadPendingPatientData = async () => {
      try {
        let pendingData = null;
        if (Platform.OS === 'web') {
          const stored = localStorage.getItem('pendingPatientData');
          if (stored) {
            pendingData = JSON.parse(stored);
            localStorage.removeItem('pendingPatientData'); // Clean up
          }
        } else {
          const { secureStorage } = require('../../../utils/secureStorage');
          const stored = await secureStorage.getItem('pendingPatientData');
          if (stored) {
            pendingData = JSON.parse(stored);
            await secureStorage.removeItem('pendingPatientData'); // Clean up
          }
        }
        if (pendingData) {
          setProfileData(prev => ({
            ...prev,
            first_name: pendingData.firstName || '',
            last_name: pendingData.lastName || '',
            phone_number: pendingData.phone || '',
            ...(pendingData.address ? parseAddress(pendingData.address) : {})
          }));
          didPrefill.current = true;
        }
      } catch (error) {
        console.error('Error loading pending patient data:', error);
      }
    };
    loadPendingPatientData();
  }, [user]);
  
  // Helper function to parse address string into components
  const parseAddress = (address: string) => {
    // Simple parsing - you might want to improve this based on your address format
    const parts = address.split(',').map(part => part.trim());
    return {
      province: parts[2] || '',
      city: parts[1] || '',
      barangay: parts[0] || ''
    };
  };

  const updateField = (field: keyof ProfileData, value: string) => {
    setProfileData(prev => ({ ...prev, [field]: value }));
  };

  // Handle address changes from cascading dropdown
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
    if (!profileData.date_of_birth) return 'Birthdate is required';
    if (!profileData.phone_number.trim()) return 'Contact number is required';
    if (!profileData.province) return 'Province is required';
    if (!profileData.city) return 'City/Municipality is required';
    if (!profileData.barangay) return 'Barangay is required';
    
    // Validate phone number format (basic validation)
    const phoneRegex = /^[\+]?[0-9\s\-\(\)]{10,}$/;
    if (!phoneRegex.test(profileData.phone_number)) {
      return 'Please enter a valid phone number';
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
      console.log('🔍 Profile completion - Current profileData:', {
        first_name: profileData.first_name,
        last_name: profileData.last_name,
        phone_number: profileData.phone_number
      });
      
      // Save: "Barangay Name, City Name, Province Name"
      const formattedAddress = `${profileData.barangayName || ''}, ${profileData.cityName || ''}, ${profileData.provinceName || ''}`.replace(/^, |, ,/g, '').replace(/, $/, '');
      // Update user profile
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

      // Update auth context with new user data from backend response
      const updatedUser = response.data.user;
      setUserState(updatedUser);

      // Show success message
      if (!isWeb) {
        Alert.alert('Success', 'Profile completed successfully! Welcome to MediSync!');
      }

      // Navigation will happen automatically when auth context updates
      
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
    return date.toLocaleDateString();
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#f8f9fa' }}>
      <ScrollView 
        contentContainerStyle={{ flexGrow: 1, paddingBottom: 20 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        style={{ paddingHorizontal: 20 }}
      >
        <View style={{ paddingTop: 20 }}>
          <Typography variant="h2" color="primary" align="center" style={{ marginBottom: 8 }}>
            Complete Your Profile
          </Typography>
          <Typography variant="body" color="secondary" align="center" style={{ marginBottom: 20 }}>
            Help us personalize your MediSync experience
          </Typography>
          
          {/* Logout option for users who want to start over */}
          <TouchableOpacity
            style={{
              alignSelf: 'center',
              marginBottom: 20,
              paddingHorizontal: 16,
              paddingVertical: 8,
              borderRadius: 6,
              borderWidth: 1,
              borderColor: '#e0e0e0',
              backgroundColor: '#ffffff',
            }}
            onPress={async () => {
              try {
                await logout();
                if (isWeb) {
                  navigate?.('/login');
                } else {
                  navigation?.navigate('Login');
                }
              } catch (error) {
                console.error('Logout error:', error);
              }
            }}
          >
            <Typography variant="caption" color="secondary">
              Sign out and start over
            </Typography>
          </TouchableOpacity>
        </View>
        
        <View style={{ paddingHorizontal: 0 }}>
          {/* Full Name */}
          <View style={{ marginBottom: 12 }}>
             <Typography variant="caption" color="primary" style={{ marginBottom: 6 }}>
               Full Name *
             </Typography>
            <View style={{ gap: 8 }}>
              <Input
                placeholder="First Name"
                value={profileData.first_name}
                onChangeText={(value) => updateField('first_name', value)}
                style={{ width: '100%' }}
              />
              <Input
                placeholder="Middle Name"
                value={profileData.middle_name}
                onChangeText={(value) => updateField('middle_name', value)}
                style={{ width: '100%' }}
              />
              <Input
                placeholder="Last Name"
                value={profileData.last_name}
                onChangeText={(value) => updateField('last_name', value)}
                style={{ width: '100%' }}
              />
            </View>
          </View>

          {/* Gender */}
          <View style={{ marginBottom: 12 }}>
             <Typography variant="caption" color="primary" style={{ marginBottom: 6 }}>
               Gender *
             </Typography>
            <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
              {['MALE', 'FEMALE', 'OTHER', 'NON_BINARY', 'PREFER_NOT_TO_SAY'].map((gender) => (
                <TouchableOpacity
                  key={gender}
                  style={{
                    flex: 1,
                    minWidth: '30%',
                    paddingVertical: 12,
                    paddingHorizontal: 16,
                    borderRadius: 12,
                    borderWidth: 1.5,
                    borderColor: profileData.gender === gender ? '#2563eb' : '#e5e7eb',
                    backgroundColor: profileData.gender === gender ? '#f8fafc' : '#ffffff',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 8,
                    shadowColor: profileData.gender === gender ? '#2563eb' : '#000',
                    shadowOffset: { width: 0, height: 1 },
                    shadowOpacity: profileData.gender === gender ? 0.1 : 0.05,
                    shadowRadius: 2,
                    elevation: profileData.gender === gender ? 2 : 1,
                  }}
                  onPress={() => updateField('gender', gender)}
                >
                  <Typography 
                    variant="body" 
                    color={profileData.gender === gender ? 'primary' : 'secondary'}
                    style={{ 
                      fontWeight: profileData.gender === gender ? '600' : '500',
                      fontSize: 14,
                    }}
                  >
                    {gender === 'MALE' ? 'Male' : 
                     gender === 'FEMALE' ? 'Female' : 
                     gender === 'OTHER' ? 'Other' :
                     gender === 'NON_BINARY' ? 'Non-binary' :
                     'Prefer not to say'}
                  </Typography>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Birthdate */}
          <View style={{ marginBottom: 12 }}>
             <Typography variant="caption" color="primary" style={{ marginBottom: 6 }}>
               Birthdate *
             </Typography>
            <TouchableOpacity
              style={{
                borderWidth: 1,
                borderColor: '#e0e0e0',
                borderRadius: 8,
                padding: 12,
                backgroundColor: '#ffffff',
                minHeight: 48,
                justifyContent: 'center',
              }}
              onPress={() => setShowDatePicker(true)}
            >
              <Typography variant="body" color={profileData.date_of_birth ? 'primary' : 'secondary'}>
                {profileData.date_of_birth ? formatDateForDisplay(profileData.date_of_birth) : 'Select Birthdate'}
              </Typography>
            </TouchableOpacity>
            
            {/* Custom Date Picker Modal */}
            <Modal
              visible={showDatePicker}
              transparent
              animationType="slide"
              onRequestClose={() => setShowDatePicker(false)}
            >
              <View style={{
                flex: 1,
                justifyContent: 'center',
                alignItems: 'center',
                backgroundColor: 'rgba(0, 0, 0, 0.5)',
                padding: 16,
              }}>
                <View style={{
                  backgroundColor: '#ffffff',
                  borderRadius: 12,
                  padding: 20,
                  width: '100%',
                  maxWidth: 400,
                  maxHeight: '90%',
                }}>
                  <Typography variant="h3" color="primary" align="center" style={{ marginBottom: 20 }}>
                    Select Birthdate
                  </Typography>
                  
                  <DatePickerInputs 
                    initialDate={profileData.date_of_birth ? new Date(profileData.date_of_birth) : new Date()}
                    onDateChange={handleDateChange}
                    onCancel={() => setShowDatePicker(false)}
                  />
                </View>
              </View>
            </Modal>
          </View>

          {/* Contact Number */}
          <View style={{ marginBottom: 12 }}>
             <Typography variant="caption" color="primary" style={{ marginBottom: 6 }}>
               Contact Number *
             </Typography>
            <Input
              placeholder="Enter your phone number"
              value={profileData.phone_number}
              onChangeText={(value) => updateField('phone_number', value)}
              keyboardType="phone-pad"
            />
          </View>

          {/* Address - Cascading Dropdown */}
          <View style={{ marginBottom: 20 }}>
             <Typography variant="caption" color="primary" style={{ marginBottom: 6 }}>
               Address *
             </Typography>
            <PhilippineAddressSelector 
              onAddressChange={handleAddressChange}
              initialAddress={{
                province: profileData.province,
                city: profileData.city,
                barangay: profileData.barangay
              }}
            />
          </View>

          {/* Submit Button */}
          <Button
            title={loading ? 'Completing Profile...' : 'Complete Profile'}
            variant="primary"
            onPress={handleSubmit}
            disabled={loading}
          />
        </View>

        {error && (
          <View style={{ marginTop: 16, paddingHorizontal: 0 }}>
             <Typography variant="caption" color="secondary" align="center">
               {error}
             </Typography>
          </View>
        )}
      </ScrollView>
    </View>
  );
}
