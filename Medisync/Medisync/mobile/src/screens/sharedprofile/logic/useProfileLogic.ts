import { useEffect, useMemo, useState } from 'react';
import { Alert, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as SecureStore from 'expo-secure-store';
import { useAuth } from '../../../context/AuthContext';
import { uploadProfilePicture, getProfilePictureUrl } from '../../../services/userService';

export type SettingType = 'navigation' | 'switch' | 'info';

export interface ProfileSetting {
  id: string;
  title: string;
  subtitle?: string;
  type: SettingType;
  value?: boolean;
  onPress?: () => void;
  onToggle?: (value: boolean) => void;
}

export interface UseProfileLogicResult {
  user: ReturnType<typeof useAuth>['user'];
  initials: string;
  displayName: string;
  isDoctor: boolean;
  isPatient: boolean;
  isWeb: boolean;
  profilePictureUrl?: string;
  changeProfilePicture: () => Promise<void>;
  // Preferences & toggles
  pushEnabled: boolean;
  setPushEnabled: (value: boolean) => void;
  smsEnabled: boolean;
  setSmsEnabled: (value: boolean) => void;
  availabilityEnabled: boolean;
  setAvailabilityEnabled: (value: boolean) => void;
  darkModeEnabled: boolean;
  setDarkModeEnabled: (value: boolean) => void;
  selectedLanguage: string;
  setSelectedLanguage: (lang: string) => void;
  languageOptions: string[];
  // Contact info
  phoneNumber: string;
  setPhoneNumber: (phone: string) => void;
  messengerHandle: string;
  setMessengerHandle: (handle: string) => void;
  // Security
  twoFactorEnabled: boolean;
  setTwoFactorEnabled: (value: boolean) => void;
  onChangePassword: () => void;
  onViewLoginHistory: () => void;
  // Section stubs for role-specific editors
  managePatientMedicalInfo: () => void;
  managePatientInsurance: () => void;
  managePatientLifestyle: () => void;
  manageDoctorProfessionalInfo: () => void;
  manageDoctorPracticeManagement: () => void;
  manageDoctorFinancials: () => void;
  handleLogout: () => Promise<void>;
}

export default function useProfileLogic(): UseProfileLogicResult {
  const { user, logout, setUserState } = useAuth();

  // Preferences
  const [pushEnabled, setPushEnabled] = useState(true);
  const [smsEnabled, setSmsEnabled] = useState(true);
  const [availabilityEnabled, setAvailabilityEnabled] = useState(true);
  const [darkModeEnabled, setDarkModeEnabled] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState<string>('English');
  const languageOptions = ['English', 'Tagalog', 'Cebuano', 'Ilocano'];

  // Contact
  const [phoneNumber, setPhoneNumber] = useState('');
  const [messengerHandle, setMessengerHandle] = useState('');

  // Security
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);

  const isWeb = Platform.OS === 'web';
  const isDoctor = user?.role === 'DOCTOR';
  const isPatient = user?.role === 'PATIENT';

  const initials = useMemo(() => {
    const first = user?.first_name?.charAt(0) || '';
    const last = user?.last_name?.charAt(0) || '';
    const chars = `${first}${last}`.trim();
    if (chars.length > 0) return chars;
    // Fallback to email initial
    const emailInitial = user?.email?.charAt(0)?.toUpperCase() || '?';
    return emailInitial;
  }, [user?.first_name, user?.last_name, user?.email]);

  const displayName = useMemo(() => {
    const base = `${user?.first_name || ''} ${user?.last_name || ''}`.trim();
    // If name is available, use it
    if (base) {
      // Don't add Dr. prefix if already present
      if (isDoctor && !base.toLowerCase().startsWith('dr.') && !base.toLowerCase().startsWith('dr ')) {
        return `Dr. ${base}`;
      }
      return base;
    }
    // Fallback: use email username or 'User'
    const emailName = user?.email?.split('@')[0] || '';
    const formattedEmail = emailName
      .split(/[._-]/)
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
    if (formattedEmail) {
      // Check if email-derived name already starts with Dr
      if (isDoctor && !formattedEmail.toLowerCase().startsWith('dr ')) {
        return `Dr. ${formattedEmail}`;
      }
      return formattedEmail;
    }
    return isDoctor ? 'Doctor' : 'User';
  }, [user?.first_name, user?.last_name, user?.email, isDoctor]);

  const profilePictureUrl = user?.profile_picture_url;

  const handleLogout = async () => {
    if (isWeb) {
      // Simple confirm dialog on web to avoid RN Alert limitations
      const confirmed = typeof window !== 'undefined' ? window.confirm('Are you sure you want to logout?') : true;
      if (confirmed) {
        await logout();
      }
      return;
    }

    return new Promise<void>((resolve) => {
      Alert.alert(
        'Confirm Logout',
        'Are you sure you want to logout?',
        [
          { text: 'Cancel', style: 'cancel', onPress: () => resolve() },
          { text: 'Logout', style: 'destructive', onPress: async () => { await logout(); resolve(); } },
        ]
      );
    });
  };

  const showFeatureComingSoon = (feature: string) => {
    if (isWeb && typeof window !== 'undefined') {
      window.alert(`${feature} feature coming soon!`);
      return;
    }
    Alert.alert(feature, `${feature} feature coming soon!`);
  };

  const requestMediaPermissions = async () => {
    if (Platform.OS === 'web') return true;
    const lib = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (lib.status !== 'granted') {
      Alert.alert('Permission required', 'We need access to your photos to update your profile picture.');
      return false;
    }
    return true;
  };

  const pickImageWeb = (): Promise<string | null> => {
    return new Promise((resolve) => {
      if (typeof window === 'undefined') {
        resolve(null);
        return;
      }

      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.style.display = 'none';
      
      input.onchange = (event) => {
        const file = (event.target as HTMLInputElement).files?.[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = (e) => {
            const result = e.target?.result as string;
            resolve(result);
          };
          reader.readAsDataURL(file);
        } else {
          resolve(null);
        }
        document.body.removeChild(input);
      };

      input.oncancel = () => {
        resolve(null);
        document.body.removeChild(input);
      };

      document.body.appendChild(input);
      input.click();
    });
  };

  const changeProfilePicture = async () => {
    try {
      let uri: string | undefined;

      if (Platform.OS === 'web') {
        // Use HTML file input for web
        const webUri = await pickImageWeb();
        if (!webUri) return;
        uri = webUri;
      } else {
        // Use expo-image-picker for mobile
        const allowed = await requestMediaPermissions();
        if (!allowed) return;

        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.8,
        });

        // Expo SDK 50+: result.canceled flag
        // @ts-ignore
        if ((result as any).canceled) return;

        const asset = (result as any).assets?.[0];
        uri = asset?.uri;
        if (!uri) return;
      }

      const { user: updatedUser } = await uploadProfilePicture(uri);

      // Update auth user with the response data
      if (updatedUser && user) {
        setUserState({ ...user, ...updatedUser });
      }

      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.alert('Profile picture updated');
      } else {
        Alert.alert('Success', 'Profile picture updated');
      }
    } catch (e: any) {
      console.warn('Failed to change profile picture:', e?.message || e);
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.alert(`Error: ${e?.response?.data?.message || e?.message || 'Failed to update profile picture'}`);
      } else {
        Alert.alert('Error', e?.response?.data?.message || e?.message || 'Failed to update profile picture');
      }
    }
  };

  // Persistence helpers
  const storage = {
    get: async (key: string) => {
      if (isWeb && typeof window !== 'undefined') return localStorage.getItem(key);
      try { 
        return await SecureStore.getItemAsync(key); 
      } catch (error) {
        console.warn('Failed to get from SecureStore:', error);
        return null;
      }
    },
    set: async (key: string, value: string) => {
      if (isWeb && typeof window !== 'undefined') { 
        localStorage.setItem(key, value); 
        return; 
      }
      try { 
        await SecureStore.setItemAsync(key, value); 
      } catch (error) {
        console.warn('Failed to set in SecureStore:', error);
      }
    }
  };

  // Load saved preferences
  useEffect(() => {
    (async () => {
      const theme = await storage.get('pref_dark_mode');
      const lang = await storage.get('pref_language');
      const push = await storage.get('pref_push_enabled');
      const sms = await storage.get('pref_sms_enabled');
      if (theme != null) setDarkModeEnabled(theme === 'true');
      if (lang) setSelectedLanguage(lang);
      if (push != null) setPushEnabled(push === 'true');
      if (sms != null) setSmsEnabled(sms === 'true');
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist when values change
  useEffect(() => { storage.set('pref_dark_mode', String(darkModeEnabled)); }, [darkModeEnabled]);
  useEffect(() => { storage.set('pref_language', selectedLanguage); }, [selectedLanguage]);
  useEffect(() => { storage.set('pref_push_enabled', String(pushEnabled)); }, [pushEnabled]);
  useEffect(() => { storage.set('pref_sms_enabled', String(smsEnabled)); }, [smsEnabled]);

  // Security actions
  const onChangePassword = () => showFeatureComingSoon('Change Password');
  const onViewLoginHistory = () => showFeatureComingSoon('Login History');

  // Role-specific manage stubs
  const managePatientMedicalInfo = () => showFeatureComingSoon('Edit Medical Information');
  const managePatientInsurance = () => showFeatureComingSoon('Edit Insurance & Billing');
  const managePatientLifestyle = () => showFeatureComingSoon('Edit Lifestyle & Vitals');
  const manageDoctorProfessionalInfo = () => showFeatureComingSoon('Edit Professional Information');
  const manageDoctorPracticeManagement = () => showFeatureComingSoon('Edit Practice Management');
  const manageDoctorFinancials = () => showFeatureComingSoon('Edit Financials');

  return {
    user,
    initials,
    displayName,
    isDoctor,
    isPatient,
    isWeb,
    profilePictureUrl,
    changeProfilePicture,
    pushEnabled,
    setPushEnabled,
    smsEnabled,
    setSmsEnabled,
    availabilityEnabled,
    setAvailabilityEnabled,
    darkModeEnabled,
    setDarkModeEnabled,
    selectedLanguage,
    setSelectedLanguage,
    languageOptions,
    phoneNumber,
    setPhoneNumber,
    messengerHandle,
    setMessengerHandle,
    twoFactorEnabled,
    setTwoFactorEnabled,
    onChangePassword,
    onViewLoginHistory,
    managePatientMedicalInfo,
    managePatientInsurance,
    managePatientLifestyle,
    manageDoctorProfessionalInfo,
    manageDoctorPracticeManagement,
    manageDoctorFinancials,
    handleLogout,
  };
}


