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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import { useAuth } from '../../../context/AuthContext';
import { useWebNav } from '../../../navigation/web/WebNavContext';
import { useToast } from '../../../context/ToastContext';
import { getApiUrl } from '../../../utils/networkConfig';

export default function StaffPersonalInformationScreen() {
  const navigation = useNavigation();
  const { navigateTo: webNavigate } = useWebNav();
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    first_name: '',
    middle_name: '',
    last_name: '',
    phone_number: '',
    date_of_birth: '',
    gender: '',
    address: '',
  });

  useEffect(() => {
    if (user) {
      setFormData({
        first_name: (user as any).first_name || '',
        middle_name: (user as any).middle_name || '',
        last_name: (user as any).last_name || '',
        phone_number: (user as any).phone_number || '',
        date_of_birth: (user as any).date_of_birth ? new Date((user as any).date_of_birth).toISOString().split('T')[0] : '',
        gender: (user as any).gender || 'PREFER_NOT_TO_SAY',
        address: (user as any).address || '',
      });
    }
  }, [user]);

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handlePhoneChange = (value: string) => {
    // Only allow numbers and limit to 11 digits
    const cleaned = value.replace(/[^0-9]/g, '').slice(0, 11);
    handleChange('phone_number', cleaned);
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
      const token = Platform.OS === 'web' 
        ? localStorage.getItem('authToken')
        : await SecureStore.getItemAsync('authToken');
        
      await axios.post(
        getApiUrl('/auth/complete-profile'),
        formData,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      await refreshUser();
      showToast('Personal information updated successfully!', 'success');
      
      setTimeout(() => {
        if (Platform.OS === 'web' && webNavigate) {
          webNavigate('profile');
        } else {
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
              } else {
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
              <View style={styles.inputWrap}>
                <Ionicons name="calendar-outline" size={20} color="#94a3b8" style={styles.fieldIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="YYYY-MM-DD"
                  value={formData.date_of_birth}
                  onChangeText={(val) => handleChange('date_of_birth', val)}
                  placeholderTextColor="#94a3b8"
                />
              </View>
            </View>

            {/* Gender */}
            <View style={styles.field}>
              <Text style={styles.label}>Gender <Text style={styles.required}>*</Text></Text>
              <View style={styles.inputWrap}>
                <Ionicons name="male-female-outline" size={20} color="#94a3b8" style={styles.fieldIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="MALE / FEMALE / OTHER"
                  value={formData.gender}
                  onChangeText={(val) => handleChange('gender', val)}
                  autoCapitalize="characters"
                  placeholderTextColor="#94a3b8"
                />
              </View>
            </View>

            {/* Address */}
            <View style={styles.field}>
              <Text style={styles.label}>Address <Text style={styles.required}>*</Text></Text>
              <View style={styles.inputWrap}>
                <Ionicons name="location-outline" size={20} color="#94a3b8" style={styles.fieldIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Full Address"
                  value={formData.address}
                  onChangeText={(val) => handleChange('address', val)}
                  placeholderTextColor="#94a3b8"
                />
              </View>
            </View>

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
});
