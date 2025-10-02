import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  useWindowDimensions,
  Platform,
  Image,
} from 'react-native';
import useProfileLogic, { ProfileSetting } from './logic/useProfileLogic';
import { getProfilePictureUrl } from '../../services/userService';
import ProfileHeader from './component/sharedcomponents/ProfileHeader';
import ContactInfo from './component/sharedcomponents/ContactInfo';
import AccountSecurity from './component/sharedcomponents/AccountSecurity';
import ThemeToggle from './component/sharedcomponents/ThemeToggle';
import NotificationPreferences from './component/sharedcomponents/NotificationPreferences';
import LanguageSelector from './component/sharedcomponents/LanguageSelector';
import MedicalInformation from './component/patient/MedicalInformation';
import InsuranceBilling from './component/patient/InsuranceBilling';
import LifestyleVitals from './component/patient/LifestyleVitals';
import ProfessionalInformation from './component/doctor/ProfessionalInformation';
import PracticeManagement from './component/doctor/PracticeManagement';
import Financials from './component/doctor/Financials';

function SettingItem({ setting, compact }: { setting: ProfileSetting; compact: boolean }) {
  return (
    <TouchableOpacity
      key={setting.id}
      style={[styles.settingItem, compact ? styles.settingItemCompact : null]}
      onPress={setting.onPress}
      disabled={setting.type === 'switch'}
    >
      <View style={styles.settingContent}>
        <Text style={styles.settingTitle}>{setting.title}</Text>
        {setting.subtitle ? (
          <Text style={styles.settingSubtitle}>{setting.subtitle}</Text>
        ) : null}
      </View>

      {setting.type === 'switch' && setting.onToggle ? (
        <Switch
          value={!!setting.value}
          onValueChange={setting.onToggle}
          trackColor={{ false: '#e9ecef', true: '#27ae60' }}
          thumbColor={setting.value ? '#ffffff' : '#ffffff'}
        />
      ) : null}

      {setting.type === 'navigation' ? (
        <Text style={styles.navigationArrow}>→</Text>
      ) : null}
    </TouchableOpacity>
  );
}

export default function ProfileScreen() {
  const {
    user,
    initials,
    displayName,
    isDoctor,
    isPatient,
    isWeb,
    profilePictureUrl,
    changeProfilePicture,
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
    handleLogout,
  } = useProfileLogic();

  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const wide = isWeb && width >= 900;
  const compact = isWeb && width >= 700;

  const renderList = (settings: ProfileSetting[]) => (
    <View style={[styles.settingsWrap, wide ? styles.settingsWrapWide : null]}>
      {settings.map((s) => (
        <SettingItem key={s.id} setting={s} compact={wide} />
      ))}
    </View>
  );

  return (
    <View style={styles.container}>
      <ProfileHeader title="Profile" subtitle="Manage your account settings" />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={[styles.contentInner, isWeb ? styles.webCentered : null, wide ? styles.webMax : null]}>
          <View style={[styles.profileSection, compact ? styles.profileSectionWide : null]}>
            <TouchableOpacity style={styles.profileImageWrap} onPress={changeProfilePicture} activeOpacity={1.0}>
              {profilePictureUrl ? (
                <Image 
                  source={{ 
                    uri: getProfilePictureUrl(profilePictureUrl) || ''
                  }} 
                  style={styles.profileImage}
                  resizeMode="cover" 
                />
              ) : (
                <View style={[styles.profileImage, styles.profileImagePlaceholder]}>
                  <Text style={styles.profileImageText}>{initials}</Text>
                </View>
              )}
              <View style={styles.changeBadge}>
                <Text style={styles.changeBadgeText}>Change</Text>
              </View>
            </TouchableOpacity>
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>{displayName}</Text>
              <Text style={styles.profileEmail}>{user?.email}</Text>
              <View style={styles.roleBadge}>
                <Text style={styles.roleText}>{user?.role}</Text>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Preferences</Text>
            <ThemeToggle darkModeEnabled={darkModeEnabled} setDarkModeEnabled={setDarkModeEnabled} />
            <NotificationPreferences
              pushEnabled={pushEnabled}
              setPushEnabled={setPushEnabled}
              smsEnabled={smsEnabled}
              setSmsEnabled={setSmsEnabled}
            />
            {isDoctor ? (
              <SettingItem
                setting={{
                  id: 'availability',
                  title: 'Available for Appointments',
                  subtitle: 'Allow patients to book appointments',
                  type: 'switch',
                  value: availabilityEnabled,
                  onToggle: setAvailabilityEnabled,
                }}
                compact={wide}
              />
            ) : null}
            <LanguageSelector
              selectedLanguage={selectedLanguage}
              setSelectedLanguage={setSelectedLanguage}
              languageOptions={languageOptions}
            />
          </View>

          <ContactInfo
            email={user?.email}
            phoneNumber={phoneNumber}
            setPhoneNumber={setPhoneNumber}
            messengerHandle={messengerHandle}
            setMessengerHandle={setMessengerHandle}
          />

          <AccountSecurity
            twoFactorEnabled={twoFactorEnabled}
            setTwoFactorEnabled={setTwoFactorEnabled}
            onChangePassword={onChangePassword}
            onViewLoginHistory={onViewLoginHistory}
          />

          {isPatient ? (
            <>
              <MedicalInformation onManage={managePatientMedicalInfo} />
              <InsuranceBilling onManage={managePatientInsurance} />
              <LifestyleVitals onManage={managePatientLifestyle} />
            </>
          ) : null}

          {isDoctor ? (
            <>
              <ProfessionalInformation onManage={manageDoctorProfessionalInfo} />
              <PracticeManagement onManage={manageDoctorPracticeManagement} />
              <Financials onManage={manageDoctorFinancials} />
            </>
          ) : null}

          {/* Only show logout button on mobile screens */}
          {isMobile && (
            <View style={styles.section}>
              <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
                <Text style={styles.logoutButtonText}>Logout</Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.appInfo}>
            <Text style={styles.appInfoText}>Medisync Mobile v1.0.0</Text>
            <Text style={styles.appInfoText}>Built with ❤️ for healthcare</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  content: {
    flex: 1,
  },
  contentInner: {
    padding: 20,
  },
  webCentered: {
    alignSelf: 'center',
    width: '100%',
  },
  webMax: {
    maxWidth: 1000,
  },
  profileSection: {
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 12,
    marginBottom: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  profileSectionWide: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    gap: 16 as any,
  },
  profileImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
    marginBottom: 12,
  },
  profileImagePlaceholder: {
    backgroundColor: '#3498db',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileImageWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileImageText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  changeBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    backgroundColor: '#2c3e50',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  changeBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
  },
  profileInfo: {
    alignItems: 'center',
  },
  profileName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 4,
  },
  profileEmail: {
    fontSize: 14,
    color: '#7f8c8d',
    marginBottom: 12,
  },
  roleBadge: {
    backgroundColor: '#e8f5e8',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  roleText: {
    fontSize: 12,
    color: '#27ae60',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 16,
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
});

