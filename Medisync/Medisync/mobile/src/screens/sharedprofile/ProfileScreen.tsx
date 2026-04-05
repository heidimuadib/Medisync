import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  Dimensions,
  Platform,
} from 'react-native';
import useProfileLogic from './logic/useProfileLogic';
import ProfileAvatar from '../../components/ProfileAvatar';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import LogoutModal from '../../components/LogoutModal';
import { useWebNav } from '../../navigation/web/WebNavContext';
import { useAuth } from '../../context/AuthContext';
import { usePatient } from '../../context/PatientContext';
import { useAppointmentSocket } from '../shared_appointments/hooks';

// Safe gradient wrapper - falls back to solid color on native if LinearGradient fails
let LinearGradientComponent: React.ComponentType<any> | null = null;
try {
  LinearGradientComponent = require('expo-linear-gradient').LinearGradient;
} catch (e) {
  LinearGradientComponent = null;
}

// Fallback gradient component
const SafeGradient = ({ colors, style, children, ...props }: any) => {
  if (Platform.OS === 'web' && LinearGradientComponent) {
    return (
      <LinearGradientComponent colors={colors} style={style} {...props}>
        {children}
      </LinearGradientComponent>
    );
  }
  // Fallback to solid color on native
  return (
    <View style={[style, { backgroundColor: colors[0] || '#1e40af' }]}>
      {children}
    </View>
  );
};

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface ProfileScreenProps {
  onClose?: () => void;
}

// Animated Progress Ring Component
const ProgressRing = ({ progress, size = 60, strokeWidth = 6 }: { progress: number; size?: number; strokeWidth?: number }) => {
  const animatedValue = useRef(new Animated.Value(0)).current;
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;

  useEffect(() => {
    Animated.timing(animatedValue, {
      toValue: progress,
      duration: 1000,
      useNativeDriver: false,
    }).start();
  }, [progress]);

  const strokeDashoffset = animatedValue.interpolate({
    inputRange: [0, 100],
    outputRange: [circumference, 0],
  });

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {/* Background Circle */}
      <View style={{
        position: 'absolute',
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: strokeWidth,
        borderColor: 'rgba(255,255,255,0.3)',
      }} />
      {/* Progress Circle - simplified for RN compatibility */}
      <View style={{
        position: 'absolute',
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: strokeWidth,
        borderColor: '#10b981',
        borderTopColor: 'transparent',
        borderRightColor: progress > 25 ? '#10b981' : 'transparent',
        borderBottomColor: progress > 50 ? '#10b981' : 'transparent',
        borderLeftColor: progress > 75 ? '#10b981' : 'transparent',
        transform: [{ rotate: '-90deg' }],
      }} />
      <Text style={{ fontSize: 14, fontWeight: '700', color: '#fff' }}>{progress}%</Text>
    </View>
  );
};

// Modern Card Section Component
const ProfileSection = ({
  title,
  icon,
  iconBgColor = '#EEF2FF',
  iconColor = '#6366f1',
  children
}: {
  title: string;
  icon: string;
  iconBgColor?: string;
  iconColor?: string;
  children: React.ReactNode;
}) => (
  <View style={styles.sectionCard}>
    <View style={styles.sectionHeader}>
      <View style={[styles.sectionIconWrap, { backgroundColor: iconBgColor }]}>
        <Ionicons name={icon as any} size={18} color={iconColor} />
      </View>
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
    <View style={styles.sectionContent}>
      {children}
    </View>
  </View>
);

// Enhanced Navigation Row
const NavRow = ({
  label,
  subtitle,
  icon,
  iconBgColor = '#F3F4F6',
  iconColor = '#6B7280',
  onPress,
  showBadge,
  badgeText,
  badgeColor = '#ef4444',
  isDestructive = false,
  rightElement,
}: {
  label: string;
  subtitle?: string;
  icon?: string;
  iconBgColor?: string;
  iconColor?: string;
  onPress: () => void;
  showBadge?: boolean;
  badgeText?: string;
  badgeColor?: string;
  isDestructive?: boolean;
  rightElement?: React.ReactNode;
}) => (
  <TouchableOpacity
    style={styles.navRow}
    onPress={onPress}
    activeOpacity={0.7}
  >
    <View style={styles.navRowLeft}>
      {icon && (
        <View style={[styles.navRowIcon, { backgroundColor: iconBgColor }]}>
          <Ionicons name={icon as any} size={18} color={iconColor} />
        </View>
      )}
      <View style={styles.navRowTextWrap}>
        <Text style={[styles.navRowLabel, isDestructive && styles.destructiveLabel]}>
          {label}
        </Text>
        {subtitle && <Text style={styles.navRowSubtitle}>{subtitle}</Text>}
      </View>
    </View>
    <View style={styles.navRowRight}>
      {showBadge && (
        <View style={[styles.badge, { backgroundColor: badgeColor }]}>
          <Text style={styles.badgeText}>{badgeText || 'New'}</Text>
        </View>
      )}
      {rightElement}
      <Ionicons name="chevron-forward" size={20} color="#CBD5E1" />
    </View>
  </TouchableOpacity>
);

// Quick Action Button Component
const QuickAction = ({
  icon,
  label,
  color,
  onPress
}: {
  icon: string;
  label: string;
  color: string;
  onPress: () => void;
}) => (
  <TouchableOpacity style={styles.quickAction} onPress={onPress} activeOpacity={0.8}>
    <View style={[styles.quickActionIcon, { backgroundColor: color + '15' }]}>
      <Ionicons name={icon as any} size={22} color={color} />
    </View>
    <Text style={styles.quickActionLabel}>{label}</Text>
  </TouchableOpacity>
);

export default function ProfileScreen({ onClose }: ProfileScreenProps) {
  const navigation = Platform.OS !== 'web' ? (useNavigation() as any) : null;
  const webNav = useWebNav();
  const { user } = useAuth();
  const { patients, loadPatients } = usePatient();
  const {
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

  const scrollY = useRef(new Animated.Value(0)).current;

  // 🔥 REAL-TIME: Set up socket listeners for patient updates
  useAppointmentSocket(() => {
    // Refresh patients when appointments/patients are updated
    console.log('🔥 Real-time event - refreshing patient list in Profile');
    loadPatients();
  });

  useEffect(() => {
    if (isPatient) {
      loadPatients();
    }
  }, [isPatient]);

  const [showLogoutModal, setShowLogoutModal] = useState(false);

  // Calculate profile completion
  const calculateCompletion = () => {
    let completed = 0;
    if (user?.first_name && user?.last_name) completed += 25;
    if (user?.phone_number) completed += 25;
    if (user?.address) completed += 25;
    if (user?.date_of_birth) completed += 25;
    return completed;
  };

  const profileCompletion = calculateCompletion();

  // Handler for back
  const handleBack = () => {
    if (onClose) {
      onClose();
    } else if (navigation && typeof navigation.goBack === 'function') {
      navigation.goBack();
    } else if (webNav) {
      webNav.setActiveScreen('profile');
    }
  };

  // Get role display info
  const getRoleInfo = () => {
    const role = user?.role?.toUpperCase();
    if (role === 'DOCTOR') {
      return { label: 'Healthcare Provider', color: '#8b5cf6', bgColor: '#f3e8ff', icon: 'medical' };
    } else if (role === 'STAFF') {
      return { label: 'Medical Staff', color: '#0891b2', bgColor: '#e0f2fe', icon: 'people' };
    } else if (role === 'ADMIN') {
      return { label: 'Administrator', color: '#dc2626', bgColor: '#fee2e2', icon: 'shield-checkmark' };
    }
    return { label: 'Patient', color: '#059669', bgColor: '#d1fae5', icon: 'heart' };
  };

  const roleInfo = getRoleInfo();

  const RootView = Platform.OS === 'web' ? View : SafeAreaView;

  return (
    <RootView
      style={styles.safeArea}
      {...(Platform.OS === 'web' ? {
        className: 'shared-profile-root'
      } as any : { edges: ['top'] })}
    >
      {Platform.OS === 'web' && (
        <style dangerouslySetInnerHTML={{
          __html: `
          .shared-profile-root {
            max-width: 1165px !important;
            width: 100% !important;
            margin-left: auto !important;
            margin-right: auto !important;
            display: flex !important;
            flex-direction: column !important;
            background-color: #f1f5f9 !important;
          }
        ` }} />
      )}
      <View style={Platform.OS === 'web' ? styles.webOuter : styles.nativeOuter}>
        <View style={Platform.OS === 'web' ? styles.webInner : styles.nativeInner}>
          <View style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
            {/* Gradient Header Background */}
            <SafeGradient
              colors={['#1e40af', '#3b82f6', '#60a5fa']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.headerGradient}
            >
              {/* Header Bar - Hide back button for patients */}
              <View style={styles.headerBar}>
                {isPatient ? (
                  <View style={styles.headerSpacer} />
                ) : (
                  <TouchableOpacity style={styles.headerBackBtn} onPress={handleBack}>
                    <Ionicons name="arrow-back" size={22} color="#fff" />
                  </TouchableOpacity>
                )}
                <View style={styles.headerTitleWrap}>
                  <Text style={styles.headerTitle}>My Profile</Text>
                  <View style={styles.headerTitleUnderline} />
                </View>
                <TouchableOpacity style={styles.headerSettingsBtn} onPress={() => { }}>
                  <Ionicons name="ellipsis-vertical" size={20} color="#fff" />
                </TouchableOpacity>
              </View>

              {/* Enhanced Profile Hero Section */}
              <View style={styles.profileHero}>
                {/* Avatar - ProfileAvatar has built-in edit button */}
                <View style={styles.avatarWrapper}>
                  <ProfileAvatar avatarUrl={profilePictureUrl} size={80} />
                </View>

                {/* User Info - Enhanced */}
                <View style={styles.userInfoSection}>
                  <View style={styles.userNameRow}>
                    <Text style={styles.userName}>{displayName || 'Welcome!'}</Text>
                    <View style={styles.verifiedIcon}>
                      <Ionicons name="checkmark-circle" size={16} color="#22c55e" />
                    </View>
                  </View>
                  <Text style={styles.userEmail}>{user?.email || 'Set up your profile'}</Text>

                  {/* Enhanced Role Badge */}
                  <View style={[styles.roleBadge, { backgroundColor: 'rgba(255,255,255,0.18)' }]}>
                    <Ionicons name={roleInfo.icon as any} size={10} color="#fff" />
                    <Text style={styles.roleText}>{roleInfo.label}</Text>
                  </View>
                </View>
              </View>

              {/* Profile Stats Row */}
              <View style={styles.statsRow}>
                <View style={styles.statBox}>
                  <Text style={styles.statValue}>{profileCompletion}%</Text>
                  <Text style={styles.statLabel}>Complete</Text>
                </View>
                {!isPatient && (
                  <>
                    <View style={styles.statDivider} />
                    <View style={styles.statBox}>
                      <Text style={styles.statValue}>0</Text>
                      <Text style={styles.statLabel}>Visits</Text>
                    </View>
                  </>
                )}
                <View style={styles.statDivider} />
                {isPatient ? (
                  <View style={styles.statBox}>
                    <Text style={styles.statValue}>{Math.max(0, patients.length - 1)}</Text>
                    <Text style={styles.statLabel}>Family</Text>
                  </View>
                ) : (
                  <View style={styles.statBox}>
                    <Text style={styles.statValue}>Active</Text>
                    <Text style={styles.statLabel}>Status</Text>
                  </View>
                )}
                {isPatient && (
                  <>
                    <View style={styles.statDivider} />
                    <View style={styles.statBox}>
                      <Text style={styles.statValue}>Active</Text>
                      <Text style={styles.statLabel}>Status</Text>
                    </View>
                  </>
                )}
              </View>
            </SafeGradient>

            {/* Scrollable Content */}
            <Animated.ScrollView
              style={styles.scrollView}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
              onScroll={Animated.event(
                [{ nativeEvent: { contentOffset: { y: scrollY } } }],
                { useNativeDriver: false }
              )}
              scrollEventThrottle={16}
            >
              {/* Quick Actions Grid - Only for Doctors/Staff */}
              {!isPatient && (
                <View style={styles.quickActionsCard}>
                  <QuickAction
                    icon="document-text-outline"
                    label="Records"
                    color="#8b5cf6"
                    onPress={() => {
                      if (navigation && typeof navigation.navigate === 'function') {
                        navigation.navigate('MedicalRecords');
                      }
                    }}
                  />
                  <QuickAction
                    icon="medical-outline"
                    label="Prescriptions"
                    color="#10b981"
                    onPress={() => {
                      if (navigation && typeof navigation.navigate === 'function') {
                        navigation.navigate('Prescriptions');
                      }
                    }}
                  />
                </View>
              )}

              {/* Profile Completion Banner */}
              {profileCompletion < 100 && (
                <TouchableOpacity
                  style={styles.completionBanner}
                  activeOpacity={0.9}
                  onPress={() => {
                    if (navigation && typeof navigation.navigate === 'function') {
                      navigation.navigate('ProfileInformation');
                    } else if (webNav) {
                      webNav.setActiveScreen('profile-info');
                    }
                  }}
                >
                  <View style={styles.completionBannerLeft}>
                    <View style={styles.completionBannerIcon}>
                      <Ionicons name="sparkles" size={20} color="#f59e0b" />
                    </View>
                    <View>
                      <Text style={styles.completionBannerTitle}>Complete Your Profile</Text>
                      <Text style={styles.completionBannerSubtitle}>
                        {100 - profileCompletion}% remaining • Unlock all features
                      </Text>
                    </View>
                  </View>
                  <View style={styles.completionBannerProgress}>
                    <View style={[styles.completionBannerProgressFill, { width: `${profileCompletion}%` }]} />
                  </View>
                </TouchableOpacity>
              )}

              {/* Account Section */}
              <ProfileSection title="Account" icon="person-circle-outline" iconBgColor="#EEF2FF" iconColor="#6366f1">
                <NavRow
                  label="Personal Information"
                  subtitle="Name, contact, date of birth, address"
                  icon="person-outline"
                  iconBgColor="#DBEAFE"
                  iconColor="#3b82f6"
                  onPress={() => {
                    if (navigation && typeof navigation.navigate === 'function') {
                      navigation.navigate('PatientProfileSettingsScreen');
                    } else if (webNav) {
                      webNav.setActiveScreen('profile-info');
                    }
                  }}
                />
                <NavRow
                  label="Family Profiles"
                  subtitle="Add & manage family members"
                  icon="people-outline"
                  iconBgColor="#FEF3C7"
                  iconColor="#d97706"
                  onPress={() => {
                    if (navigation && typeof navigation.navigate === 'function') {
                      navigation.navigate('ProfileInformation');
                    } else if (webNav) {
                      webNav.setActiveScreen('profile-family');
                    }
                  }}
                />
              </ProfileSection>

              {/* Security Section */}
              <ProfileSection title="Security" icon="shield-checkmark-outline" iconBgColor="#D1FAE5" iconColor="#059669">
                <NavRow
                  label="Security & Privacy"
                  subtitle="Password, 2FA, sessions, privacy"
                  icon="shield-checkmark-outline"
                  iconBgColor="#D1FAE5"
                  iconColor="#059669"
                  onPress={() => {
                    if (navigation && typeof navigation.navigate === 'function') {
                      navigation.navigate('SecurityScreen');
                    } else if (webNav) {
                      webNav.setActiveScreen('security');
                    }
                  }}
                />
              </ProfileSection>

              {/* Medical Information Section - Only for Doctors/Staff (Patients manage this elsewhere now) */}
              {!isPatient && isDoctor && (
                <ProfileSection title="Health Profile" icon="heart-outline" iconBgColor="#FEE2E2" iconColor="#dc2626">
                  <NavRow
                    label="Medical History"
                    subtitle="Conditions, allergies, surgeries"
                    icon="medical-outline"
                    iconBgColor="#FEE2E2"
                    iconColor="#ef4444"
                    onPress={managePatientMedicalInfo}
                  />
                  <NavRow
                    label="Insurance & Benefits"
                    subtitle="Coverage details"
                    icon="card-outline"
                    iconBgColor="#DBEAFE"
                    iconColor="#2563eb"
                    onPress={managePatientInsurance}
                  />
                  <NavRow
                    label="Lifestyle & Wellness"
                    subtitle="Diet, exercise, habits"
                    icon="fitness-outline"
                    iconBgColor="#D1FAE5"
                    iconColor="#059669"
                    onPress={managePatientLifestyle}
                  />
                </ProfileSection>
              )}

              {/* Doctor-specific Section */}
              {isDoctor && (
                <ProfileSection title="Professional" icon="briefcase-outline" iconBgColor="#F3E8FF" iconColor="#8b5cf6">
                  <NavRow
                    label="Professional Information"
                    subtitle="Credentials, specializations"
                    icon="school-outline"
                    iconBgColor="#E0E7FF"
                    iconColor="#4f46e5"
                    onPress={manageDoctorProfessionalInfo}
                  />
                  <NavRow
                    label="Practice Management"
                    subtitle="Schedule, availability"
                    icon="calendar-outline"
                    iconBgColor="#DBEAFE"
                    iconColor="#2563eb"
                    onPress={manageDoctorPracticeManagement}
                  />
                  <NavRow
                    label="Financial Settings"
                    subtitle="Billing, payments"
                    icon="wallet-outline"
                    iconBgColor="#D1FAE5"
                    iconColor="#059669"
                    onPress={manageDoctorFinancials}
                  />
                </ProfileSection>
              )}

              {/* Documents Section - Only for non-patients */}
              {!isPatient && (
                <ProfileSection title="Documents" icon="folder-outline" iconBgColor="#FEF3C7" iconColor="#d97706">
                  <NavRow
                    label="All Documents"
                    subtitle="View all your files"
                    icon="documents-outline"
                    iconBgColor="#F3F4F6"
                    iconColor="#6B7280"
                    onPress={() => { }}
                  />
                  <NavRow
                    label="Prescriptions"
                    subtitle="Current & past prescriptions"
                    icon="receipt-outline"
                    iconBgColor="#DBEAFE"
                    iconColor="#3b82f6"
                    onPress={() => { }}
                  />
                  <NavRow
                    label="Lab Results"
                    subtitle="Test reports & diagnostics"
                    icon="flask-outline"
                    iconBgColor="#F3E8FF"
                    iconColor="#8b5cf6"
                    onPress={() => { }}
                  />
                </ProfileSection>
              )}

              {/* Preferences Section - Only for non-patients */}
              {!isPatient && (
                <ProfileSection title="Preferences" icon="options-outline" iconBgColor="#E0E7FF" iconColor="#4f46e5">
                  <NavRow
                    label="App Preferences"
                    subtitle="Notifications, language, theme"
                    icon="settings-outline"
                    iconBgColor="#E0E7FF"
                    iconColor="#6366f1"
                    onPress={() => {
                      if (navigation && typeof navigation.navigate === 'function') {
                        navigation.navigate('PreferencesScreen');
                      }
                    }}
                  />
                </ProfileSection>
              )}

              {/* Support Section - Only for non-patients */}
              {!isPatient && (
                <ProfileSection title="Support" icon="help-circle-outline" iconBgColor="#DBEAFE" iconColor="#3b82f6">
                  <NavRow
                    label="Help & Support"
                    subtitle="FAQs, contact us, about"
                    icon="help-buoy-outline"
                    iconBgColor="#DBEAFE"
                    iconColor="#3b82f6"
                    onPress={() => {
                      if (navigation && typeof navigation.navigate === 'function') {
                        navigation.navigate('SupportScreen');
                      }
                    }}
                  />
                </ProfileSection>
              )}

              {/* Logout Section */}
              <View style={styles.logoutSection}>
                <TouchableOpacity style={styles.logoutButton} onPress={() => setShowLogoutModal(true)} activeOpacity={0.8}>
                  <Ionicons name="log-out-outline" size={20} color="#dc2626" />
                  <Text style={styles.logoutButtonText}>Sign Out</Text>
                </TouchableOpacity>
              </View>

              {/* Footer */}
              <View style={styles.footer}>
                <Text style={styles.footerText}>GSY Pharma Healthcare v1.0.0</Text>
                <Text style={styles.footerSubtext}>Made with care for your health</Text>
              </View>
            </Animated.ScrollView>
          </View>
        </View>
      </View>
      <LogoutModal 
        visible={showLogoutModal} 
        onClose={() => setShowLogoutModal(false)} 
        onConfirm={handleLogout} 
      />
    </RootView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  webOuter: {
    flex: 1,
    alignItems: 'center',
    width: '100%',
    backgroundColor: '#F8FAFC',
  },
  webInner: {
    flex: 1,
    width: '100%',
    maxWidth: 1165,
    alignSelf: 'center',
  },
  nativeOuter: {
    flex: 1,
    width: '100%',
  },
  nativeInner: {
    flex: 1,
    width: '100%',
  },

  // Header Gradient Styles
  headerGradient: {
    paddingBottom: 20,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 8,
  },
  headerSpacer: {
    width: 40,
  },
  headerBackBtn: {
    height: 38,
    width: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.12)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitleWrap: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 0.5,
  },
  headerTitleUnderline: {
    width: 24,
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.5)',
    borderRadius: 2,
    marginTop: 4,
  },
  headerSettingsBtn: {
    height: 38,
    width: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.12)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Profile Hero Section - Enhanced
  profileHero: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },
  avatarWrapper: {
    // ProfileAvatar has built-in edit button
  },
  userInfoSection: {
    flex: 1,
    marginLeft: 16,
  },
  userNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  userName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 0.2,
  },
  verifiedIcon: {
    marginLeft: 6,
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 1,
  },
  userEmail: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.8)',
    marginBottom: 10,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    gap: 5,
  },
  roleText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#fff',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  // Stats Row
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    paddingHorizontal: 20,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.7)',
    fontWeight: '500',
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(255,255,255,0.25)',
  },

  // Scroll View
  scrollView: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    marginTop: -12,
    zIndex: 1,
  },
  scrollContent: {
    paddingTop: 20,
    paddingHorizontal: 16,
    paddingBottom: 40,
  },

  // Quick Actions
  quickActionsCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#1e40af',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  quickAction: {
    flex: 1,
    alignItems: 'center',
  },
  quickActionIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  quickActionLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
    textAlign: 'center',
  },

  // Completion Banner
  completionBanner: {
    backgroundColor: '#FFFBEB',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FEF3C7',
  },
  completionBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  completionBannerIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FEF3C7',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  completionBannerTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#92400e',
    marginBottom: 2,
  },
  completionBannerSubtitle: {
    fontSize: 12,
    color: '#b45309',
  },
  completionBannerProgress: {
    height: 6,
    backgroundColor: '#FDE68A',
    borderRadius: 3,
    overflow: 'hidden',
  },
  completionBannerProgressFill: {
    height: '100%',
    backgroundColor: '#f59e0b',
    borderRadius: 3,
  },

  // Section Card
  sectionCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#1e40af',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  sectionIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1e293b',
    letterSpacing: 0.2,
  },
  sectionContent: {
    paddingBottom: 4,
  },

  // Navigation Row
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  navRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  navRowIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  navRowTextWrap: {
    flex: 1,
  },
  navRowLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 2,
  },
  navRowSubtitle: {
    fontSize: 12,
    color: '#94a3b8',
  },
  navRowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  destructiveLabel: {
    color: '#dc2626',
  },

  // Badge
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#fff',
    textTransform: 'uppercase',
  },

  // Status Dot
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 4,
  },

  // Logout Section
  logoutSection: {
    marginTop: 8,
    marginBottom: 16,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF2F2',
    paddingVertical: 16,
    borderRadius: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  logoutButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#dc2626',
  },

  // Footer
  footer: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  footerText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94a3b8',
    marginBottom: 4,
  },
  footerSubtext: {
    fontSize: 11,
    color: '#cbd5e1',
  },
});