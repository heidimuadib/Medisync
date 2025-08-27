import { useEffect, useMemo, useState } from 'react';
import { Alert, Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { useAuth } from '../../../context/AuthContext';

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
  const { user, logout } = useAuth();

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
    return chars.length > 0 ? chars : '?';
  }, [user?.first_name, user?.last_name]);

  const displayName = useMemo(() => {
    const base = `${user?.first_name || ''} ${user?.last_name || ''}`.trim();
    return isDoctor ? `Dr. ${base}` : base;
  }, [user?.first_name, user?.last_name, isDoctor]);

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

  // Persistence helpers
  const storage = {
    get: async (key: string) => {
      if (isWeb && typeof window !== 'undefined') return localStorage.getItem(key);
      try { return await SecureStore.getItemAsync(key); } catch { return null; }
    },
    set: async (key: string, value: string) => {
      if (isWeb && typeof window !== 'undefined') { localStorage.setItem(key, value); return; }
      try { await SecureStore.setItemAsync(key, value); } catch {}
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


