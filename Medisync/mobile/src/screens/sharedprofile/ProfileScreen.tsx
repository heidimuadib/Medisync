import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import useProfileLogic from './logic/useProfileLogic';
import ProfileImage from './component/sharedcomponents/ProfileImage';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

interface ProfileScreenProps {
  onClose?: () => void;
}

export default function ProfileScreen({ onClose }: ProfileScreenProps) {
  const navigation = useNavigation();
  const {
    user,
    displayName,
    isDoctor,
    isPatient,
    profilePictureUrl,
    changeProfilePicture,
    handleLogout,
    // Prefs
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
    // Contact
    phoneNumber,
    setPhoneNumber,
    messengerHandle,
    setMessengerHandle,
    // Security
    twoFactorEnabled,
    setTwoFactorEnabled,
    onChangePassword,
    onViewLoginHistory,
    // Role stubs
    managePatientMedicalInfo,
    managePatientInsurance,
    managePatientLifestyle,
    manageDoctorProfessionalInfo,
    manageDoctorPracticeManagement,
    manageDoctorFinancials,
  } = useProfileLogic();

  // Helper row component
  const NavRow = ({ label, onPress, labelStyle }: { label: string; onPress: () => void; labelStyle?: any }) => (
    <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={0.75}>
      <Text style={[styles.rowLabel, labelStyle]}>{label}</Text>
      <Ionicons name="chevron-forward" size={20} color="#ADB5BD" style={styles.rowArrow} />
    </TouchableOpacity>
  );

  // Handler for back
  const handleBack = () => {
    if (onClose) {
      onClose();
    } else if (typeof navigation.goBack === 'function') {
      navigation.goBack();
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Always render header bar */}
      <View style={styles.headerBar}>
        <TouchableOpacity style={styles.headerBackBtn} onPress={handleBack}>
          <Ionicons name="arrow-back" size={24} color="#222" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profile</Text>
        <View style={{ width: 40 }} />
      </View>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Minimal Profile Card */}
        <View style={styles.profileCardWrap}>
          {/* Avatar with floating edit button */}
          <View style={styles.avatarOuterWrap}>
            <ProfileImage
              user={user}
              size={90}
              backgroundColor="#3498db"
              textColor="#fff"
              showBorder
              style={styles.avatar}
            />
            <TouchableOpacity
              style={styles.avatarEditBtn}
              onPress={changeProfilePicture}
              activeOpacity={0.7}
            >
              <Ionicons name="camera" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{displayName}</Text>
            <Text style={styles.profileEmail}>{user?.email}</Text>
            <View style={styles.roleBadge}>
              <Text style={styles.roleText}>{user?.role}</Text>
            </View>
          </View>
        </View>
        {/* My Account Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>My Account</Text>
          <NavRow
            label="Profile Information"
            onPress={() => navigation.navigate('ProfileInformation')}
          />
          <NavRow
            label="Account Security"
            onPress={() => {/* TODO: navigate or show modal */}}
          />
          {/* Add/remove/modify rows as needed */}
          <NavRow
            label="Logout"
            onPress={handleLogout}
            labelStyle={styles.logoutLabel}
          />
        </View>

        {/* Medical Benefits Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Medical Benefits</Text>
          <NavRow label="Providers" onPress={() => {}} />
          <NavRow label="Memberships" onPress={() => {}} />
        </View>

        {/* Files Section - optional placeholder as in screenshot */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>My Files</Text>
          <NavRow label="All Files" onPress={() => {}} />
          <NavRow label="Prescriptions" onPress={() => {}} />
          <NavRow label="Lab Tests" onPress={() => {}} />
          <NavRow label="Other Notes" onPress={() => {}} />
        </View>
        {/* Add more sections as your app requires */}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FAFAFB',
  },
  scrollView: {
    backgroundColor: '#FAFAFB',
  },
  scrollContent: {
    paddingBottom: 36,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingTop: 6,
    paddingBottom: 8,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F1F3',
    justifyContent: 'space-between'
  },
  headerBackBtn: {
    height: 40,
    width: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#222',
    flex: 1,
    textAlign: 'center',
  },
  profileCardWrap: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.98)',
    marginTop: 12,
    paddingTop: 10,
    paddingBottom: 20,
    paddingHorizontal: 80,
    marginBottom: 15,
    borderBottomColor: '#F0F1F3',
    borderBottomWidth: 1,
    borderRadius: 24,
    maxWidth: 420,
    alignSelf: 'center',
    // Modern shadow
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.10,
    shadowRadius: 18,
    elevation: 7,
  },
  avatarOuterWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  avatar: {
    borderWidth: 3,
    borderColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.14,
    shadowRadius: 8,
    elevation: 4,
  },
  avatarEditBtn: {
    position: 'absolute',
    bottom: 6,
    right: 10,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#3b82f6',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.13,
    shadowRadius: 3,
    elevation: 7,
    borderWidth: 2,
    borderColor: '#fff',
    zIndex: 10,
  },
  profileInfo: {
    alignItems: 'center',
  },
  profileName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#23272F',
    marginBottom: 2,
  },
  profileEmail: {
    fontSize: 14,
    color: '#878D94',
    marginBottom: 8,
  },
  roleBadge: {
    backgroundColor: '#e8f5e8',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 3,
  },
  roleText: {
    fontSize: 12,
    color: '#27ae60',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  section: {
    backgroundColor: '#fff',
    paddingHorizontal: 0,
    marginBottom: 20,
    borderRadius: 0,
    borderBottomWidth: 0,
    // subtle drop shadow if needed: elevation: 1
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#23272F',
    marginVertical: 21,
    marginLeft: 20,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 22,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F1F3',
  },
  rowLabel: {
    flex: 1,
    fontSize: 17,
    color: '#222',
  },
  rowArrow: {
    marginLeft: 8,
    marginTop: 1,
  },
  settingsWrap: {
    gap: 8 as any,
  },
  settingsWrapWide: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  settingItem: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 8,
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  settingItemCompact: {
    width: '48%',
  },
  settingContent: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 2,
  },
  settingSubtitle: {
    fontSize: 14,
    color: '#7f8c8d',
  },
  navigationArrow: {
    fontSize: 18,
    color: '#7f8c8d',
    marginLeft: 12,
  },
  logoutButton: {
    backgroundColor: '#e74c3c',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  logoutButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  appInfo: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  appInfoText: {
    fontSize: 12,
    color: '#7f8c8d',
    marginBottom: 4,
  },
  logoutLabel: {
    color: '#e74c3c',
    fontWeight: 'bold',
  },
});

