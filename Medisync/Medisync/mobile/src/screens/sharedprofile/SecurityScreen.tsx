import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Modal,
  Alert,
  Platform,
  Switch,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Input from '../lsmobileandweb/sharedUI/components/Input';
import { useAuth } from '../../context/AuthContext';
import { useWebNav } from '../../navigation/web/WebNavContext';
import { useToast } from '../../context/ToastContext';
import axios from 'axios';
import { getApiUrl } from '../../utils/networkConfig';
import * as SecureStore from 'expo-secure-store';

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

// Security Status Component
const SecurityStatus = ({ score }: { score: number }) => {
  const getStatusColor = () => {
    if (score >= 80) return '#22c55e';
    if (score >= 50) return '#f59e0b';
    return '#ef4444';
  };
  
  const getStatusText = () => {
    if (score >= 80) return 'Strong';
    if (score >= 50) return 'Moderate';
    return 'Weak';
  };

  return (
    <View style={styles.securityStatusCard}>
      <View style={styles.securityStatusHeader}>
        <View style={[styles.securityStatusIcon, { backgroundColor: `${getStatusColor()}15` }]}>
          <Ionicons name="shield-checkmark" size={24} color={getStatusColor()} />
        </View>
        <View style={styles.securityStatusInfo}>
          <Text style={styles.securityStatusTitle}>Security Score</Text>
          <Text style={[styles.securityStatusValue, { color: getStatusColor() }]}>
            {getStatusText()} • {score}%
          </Text>
        </View>
        <View style={styles.securityScoreCircle}>
          <Text style={[styles.securityScoreText, { color: getStatusColor() }]}>{score}</Text>
        </View>
      </View>
      <View style={styles.securityStatusBar}>
        <View style={[styles.securityStatusFill, { width: `${score}%`, backgroundColor: getStatusColor() }]} />
      </View>
      <Text style={styles.securityStatusHint}>
        {score < 80 ? 'Enable 2FA and update your password to improve security' : 'Your account is well protected!'}
      </Text>
    </View>
  );
};

// Setting Row Component
const SettingRow = ({ 
  icon, 
  iconBgColor, 
  iconColor, 
  title, 
  subtitle, 
  onPress, 
  rightElement,
  showChevron = true,
  danger = false
}: {
  icon: string;
  iconBgColor: string;
  iconColor: string;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  rightElement?: React.ReactNode;
  showChevron?: boolean;
  danger?: boolean;
}) => (
  <TouchableOpacity 
    style={styles.settingRow} 
    onPress={onPress}
    activeOpacity={onPress ? 0.7 : 1}
    disabled={!onPress && !rightElement}
  >
    <View style={[styles.settingIcon, { backgroundColor: iconBgColor }]}>
      <Ionicons name={icon as any} size={18} color={iconColor} />
    </View>
    <View style={styles.settingContent}>
      <Text style={[styles.settingTitle, danger && styles.dangerText]}>{title}</Text>
      {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
    </View>
    {rightElement || (showChevron && <Ionicons name="chevron-forward" size={20} color="#94a3b8" />)}
  </TouchableOpacity>
);

// Section Component
const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <View style={styles.section}>
    <Text style={styles.sectionTitle}>{title}</Text>
    <View style={styles.sectionCard}>
      {children}
    </View>
  </View>
);

export default function SecurityScreen() {
  const navigation = Platform.OS !== 'web' ? (useNavigation() as any) : null;
  const webNav = useWebNav();
  const { user } = useAuth();
  const { showToast } = useToast();
  
  // State
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [loginAlertsEnabled, setLoginAlertsEnabled] = useState(true);
  
  // Modals
  const [passwordModalVisible, setPasswordModalVisible] = useState(false);
  const [sessionModalVisible, setSessionModalVisible] = useState(false);
  const [twoFAModalVisible, setTwoFAModalVisible] = useState(false);
  
  // Password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  // Calculate security score
  const calculateSecurityScore = () => {
    let score = 40; // Base score
    if (twoFactorEnabled) score += 30;
    if (biometricEnabled) score += 15;
    if (loginAlertsEnabled) score += 15;
    return Math.min(score, 100);
  };

  // Password strength checker
  const getPasswordStrength = (password: string) => {
    if (!password) return { label: '', color: '#e2e8f0', score: 0 };
    let score = 0;
    if (password.length >= 8) score += 25;
    if (password.length >= 12) score += 15;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 20;
    if (/\d/.test(password)) score += 20;
    if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) score += 20;
    
    if (score >= 80) return { label: 'Strong', color: '#22c55e', score };
    if (score >= 50) return { label: 'Moderate', color: '#f59e0b', score };
    return { label: 'Weak', color: '#ef4444', score };
  };

  const passwordStrength = getPasswordStrength(newPassword);

  // Handle password change
  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Error', 'New passwords do not match');
      return;
    }
    if (newPassword.length < 8) {
      Alert.alert('Error', 'Password must be at least 8 characters');
      return;
    }

    setChangingPassword(true);
    try {
      const token = Platform.OS === 'web' 
        ? localStorage.getItem('access_token')
        : await SecureStore.getItemAsync('access_token');
        
      await axios.post(
        getApiUrl('/auth/change-password'),
        { currentPassword, newPassword },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      showToast('Password changed successfully!', 'success');
      setPasswordModalVisible(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'Failed to change password');
    } finally {
      setChangingPassword(false);
    }
  };

  // Handle 2FA toggle
  const handleTwoFactorToggle = (value: boolean) => {
    if (value) {
      setTwoFAModalVisible(true);
    } else {
      Alert.alert(
        'Disable 2FA',
        'Are you sure you want to disable two-factor authentication? This will make your account less secure.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Disable', style: 'destructive', onPress: () => setTwoFactorEnabled(false) }
        ]
      );
    }
  };

  // Mock sessions data
  const sessions = [
    { id: 1, device: 'iPhone 14 Pro', location: 'Cebu City, PH', current: true, lastActive: 'Now' },
    { id: 2, device: 'Chrome on Windows', location: 'Cebu City, PH', current: false, lastActive: '2 hours ago' },
    { id: 3, device: 'Safari on MacBook', location: 'Manila, PH', current: false, lastActive: '1 day ago' },
  ];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#1e40af" />
      
      {/* Header */}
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
            <Text style={styles.headerTitle}>Security & Privacy</Text>
            <Text style={styles.headerSubtitle}>Protect your account</Text>
          </View>
          <View style={styles.headerIconWrap}>
            <Ionicons name="shield-checkmark" size={24} color="rgba(255,255,255,0.9)" />
          </View>
        </View>
      </SafeGradient>

      <ScrollView style={styles.container} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Security Status - Hide for patients */}
        {user?.role !== 'PATIENT' && <SecurityStatus score={calculateSecurityScore()} />}

        {/* Authentication Section */}
        <Section title="Authentication">
          <SettingRow
            icon="lock-closed-outline"
            iconBgColor="#E0E7FF"
            iconColor="#4f46e5"
            title="Change Password"
            subtitle="Last changed 30 days ago"
            onPress={() => setPasswordModalVisible(true)}
          />
          {user?.role !== 'PATIENT' && (
            <>
              <SettingRow
                icon="key-outline"
                iconBgColor="#D1FAE5"
                iconColor="#059669"
                title="Two-Factor Authentication"
                subtitle={twoFactorEnabled ? 'Enabled • Authenticator App' : 'Add extra security'}
                rightElement={
                  <Switch
                    value={twoFactorEnabled}
                    onValueChange={handleTwoFactorToggle}
                    trackColor={{ false: '#e2e8f0', true: '#86efac' }}
                    thumbColor={twoFactorEnabled ? '#22c55e' : '#f4f4f5'}
                  />
                }
                showChevron={false}
              />
              <SettingRow
                icon="finger-print-outline"
                iconBgColor="#FCE7F3"
                iconColor="#db2777"
                title="Biometric Login"
                subtitle={biometricEnabled ? 'Enabled' : 'Use Face ID or fingerprint'}
                rightElement={
                  <Switch
                    value={biometricEnabled}
                    onValueChange={setBiometricEnabled}
                    trackColor={{ false: '#e2e8f0', true: '#fbcfe8' }}
                    thumbColor={biometricEnabled ? '#db2777' : '#f4f4f5'}
                  />
                }
                showChevron={false}
              />
            </>
          )}
        </Section>

        {/* Hide these sections for patients */}
        {user?.role !== 'PATIENT' && (
          <>
            {/* Activity Section */}
            <Section title="Activity">
              <SettingRow
                icon="phone-portrait-outline"
                iconBgColor="#DBEAFE"
                iconColor="#3b82f6"
                title="Active Sessions"
                subtitle={`${sessions.length} devices logged in`}
                onPress={() => setSessionModalVisible(true)}
              />
              <SettingRow
                icon="notifications-outline"
                iconBgColor="#FEF3C7"
                iconColor="#d97706"
                title="Login Alerts"
                subtitle="Get notified of new logins"
                rightElement={
                  <Switch
                    value={loginAlertsEnabled}
                    onValueChange={setLoginAlertsEnabled}
                    trackColor={{ false: '#e2e8f0', true: '#fde68a' }}
                    thumbColor={loginAlertsEnabled ? '#d97706' : '#f4f4f5'}
                  />
                }
                showChevron={false}
              />
              <SettingRow
                icon="time-outline"
                iconBgColor="#F3E8FF"
                iconColor="#9333ea"
                title="Login History"
                subtitle="View past login attempts"
                onPress={() => Alert.alert('Login History', 'Coming soon!')}
              />
            </Section>

            {/* Privacy Section */}
            <Section title="Privacy">
              <SettingRow
                icon="eye-off-outline"
                iconBgColor="#E0E7FF"
                iconColor="#4f46e5"
                title="Data Privacy"
                subtitle="Control how your data is used"
                onPress={() => Alert.alert('Data Privacy', 'Coming soon!')}
              />
              <SettingRow
                icon="download-outline"
                iconBgColor="#D1FAE5"
                iconColor="#059669"
                title="Download My Data"
                subtitle="Export your account data"
                onPress={() => Alert.alert('Download Data', 'Coming soon!')}
              />
            </Section>

            {/* Danger Zone */}
            <Section title="Danger Zone">
              <SettingRow
                icon="log-out-outline"
                iconBgColor="#FEE2E2"
                iconColor="#dc2626"
                title="Sign Out All Devices"
                subtitle="Log out from all sessions"
                onPress={() => Alert.alert(
                  'Sign Out All Devices',
                  'This will log you out from all devices except this one.',
                  [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Sign Out All', style: 'destructive', onPress: () => Alert.alert('Success', 'All other sessions have been terminated.') }
                  ]
                )}
                danger
              />
              <SettingRow
                icon="trash-outline"
                iconBgColor="#FEE2E2"
                iconColor="#dc2626"
                title="Delete Account"
                subtitle="Permanently delete your account"
                onPress={() => Alert.alert(
                  'Delete Account',
                  'This action is irreversible. All your data will be permanently deleted.',
                  [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Delete', style: 'destructive', onPress: () => Alert.alert('Contact Support', 'Please contact support to delete your account.') }
                  ]
                )}
                danger
              />
            </Section>
          </>
        )}

        {/* Footer */}
        <View style={styles.footer}>
          <Ionicons name="information-circle" size={14} color="#94a3b8" />
          <Text style={styles.footerText}>Last security check: Today</Text>
        </View>
      </ScrollView>

      {/* Password Change Modal */}
      <Modal visible={passwordModalVisible} transparent animationType="slide" onRequestClose={() => setPasswordModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Change Password</Text>
              <TouchableOpacity onPress={() => setPasswordModalVisible(false)}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              {/* Current Password */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Current Password</Text>
                <View style={styles.passwordInput}>
                  <Input
                    placeholder="Enter current password"
                    value={currentPassword}
                    onChangeText={setCurrentPassword}
                    secureTextEntry={!showCurrentPassword}
                    style={styles.input}
                  />
                  <TouchableOpacity 
                    style={styles.eyeBtn}
                    onPress={() => setShowCurrentPassword(!showCurrentPassword)}
                  >
                    <Ionicons name={showCurrentPassword ? 'eye-off' : 'eye'} size={20} color="#64748b" />
                  </TouchableOpacity>
                </View>
              </View>

              {/* New Password */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>New Password</Text>
                <View style={styles.passwordInput}>
                  <Input
                    placeholder="Enter new password"
                    value={newPassword}
                    onChangeText={setNewPassword}
                    secureTextEntry={!showNewPassword}
                    style={styles.input}
                  />
                  <TouchableOpacity 
                    style={styles.eyeBtn}
                    onPress={() => setShowNewPassword(!showNewPassword)}
                  >
                    <Ionicons name={showNewPassword ? 'eye-off' : 'eye'} size={20} color="#64748b" />
                  </TouchableOpacity>
                </View>
                {newPassword.length > 0 && (
                  <View style={styles.strengthBar}>
                    <View style={[styles.strengthFill, { width: `${passwordStrength.score}%`, backgroundColor: passwordStrength.color }]} />
                    <Text style={[styles.strengthText, { color: passwordStrength.color }]}>{passwordStrength.label}</Text>
                  </View>
                )}
              </View>

              {/* Confirm Password */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Confirm New Password</Text>
                <Input
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry
                  style={styles.input}
                />
                {confirmPassword.length > 0 && newPassword !== confirmPassword && (
                  <Text style={styles.errorText}>Passwords do not match</Text>
                )}
              </View>
            </View>

            <TouchableOpacity 
              style={[styles.modalBtn, changingPassword && styles.modalBtnDisabled]}
              onPress={handleChangePassword}
              disabled={changingPassword}
            >
              {changingPassword ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.modalBtnText}>Update Password</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Sessions Modal */}
      <Modal visible={sessionModalVisible} transparent animationType="slide" onRequestClose={() => setSessionModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Active Sessions</Text>
              <TouchableOpacity onPress={() => setSessionModalVisible(false)}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.sessionsList}>
              {sessions.map((session) => (
                <View key={session.id} style={styles.sessionItem}>
                  <View style={[styles.sessionIcon, session.current && styles.sessionIconCurrent]}>
                    <Ionicons 
                      name={session.device.includes('iPhone') ? 'phone-portrait' : 'desktop'} 
                      size={20} 
                      color={session.current ? '#3b82f6' : '#64748b'} 
                    />
                  </View>
                  <View style={styles.sessionInfo}>
                    <View style={styles.sessionHeader}>
                      <Text style={styles.sessionDevice}>{session.device}</Text>
                      {session.current && (
                        <View style={styles.currentBadge}>
                          <Text style={styles.currentBadgeText}>Current</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.sessionLocation}>{session.location}</Text>
                    <Text style={styles.sessionTime}>{session.lastActive}</Text>
                  </View>
                  {!session.current && (
                    <TouchableOpacity 
                      style={styles.logoutSessionBtn}
                      onPress={() => Alert.alert('Session Terminated', `Logged out from ${session.device}`)}
                    >
                      <Ionicons name="log-out-outline" size={18} color="#ef4444" />
                    </TouchableOpacity>
                  )}
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* 2FA Setup Modal */}
      <Modal visible={twoFAModalVisible} transparent animationType="slide" onRequestClose={() => setTwoFAModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Enable 2FA</Text>
              <TouchableOpacity onPress={() => setTwoFAModalVisible(false)}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <View style={styles.twoFAContent}>
              <View style={styles.twoFAIconWrap}>
                <Ionicons name="shield-checkmark" size={48} color="#22c55e" />
              </View>
              <Text style={styles.twoFATitle}>Two-Factor Authentication</Text>
              <Text style={styles.twoFADesc}>
                Add an extra layer of security to your account. You'll need to enter a code from your authenticator app when signing in.
              </Text>
              
              <View style={styles.twoFASteps}>
                <View style={styles.twoFAStep}>
                  <View style={styles.twoFAStepNum}><Text style={styles.twoFAStepNumText}>1</Text></View>
                  <Text style={styles.twoFAStepText}>Download an authenticator app (Google Authenticator, Authy)</Text>
                </View>
                <View style={styles.twoFAStep}>
                  <View style={styles.twoFAStepNum}><Text style={styles.twoFAStepNumText}>2</Text></View>
                  <Text style={styles.twoFAStepText}>Scan the QR code with your app</Text>
                </View>
                <View style={styles.twoFAStep}>
                  <View style={styles.twoFAStepNum}><Text style={styles.twoFAStepNumText}>3</Text></View>
                  <Text style={styles.twoFAStepText}>Enter the verification code</Text>
                </View>
              </View>
            </View>

            <TouchableOpacity 
              style={styles.modalBtn}
              onPress={() => {
                setTwoFactorEnabled(true);
                setTwoFAModalVisible(false);
                Alert.alert('Success', '2FA has been enabled!');
              }}
            >
              <Text style={styles.modalBtnText}>Continue Setup</Text>
            </TouchableOpacity>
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
  
  // Header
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
  
  // Container
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 16,
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  
  // Security Status Card
  securityStatusCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#1e40af',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  securityStatusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  securityStatusIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  securityStatusInfo: {
    flex: 1,
  },
  securityStatusTitle: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 2,
  },
  securityStatusValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  securityScoreCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#f8fafc',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#e2e8f0',
  },
  securityScoreText: {
    fontSize: 16,
    fontWeight: '800',
  },
  securityStatusBar: {
    height: 6,
    backgroundColor: '#f1f5f9',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 12,
  },
  securityStatusFill: {
    height: '100%',
    borderRadius: 3,
  },
  securityStatusHint: {
    fontSize: 12,
    color: '#94a3b8',
    textAlign: 'center',
  },
  
  // Section
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
    marginLeft: 4,
  },
  sectionCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#1e40af',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  
  // Setting Row
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  settingContent: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1e293b',
  },
  settingSubtitle: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  dangerText: {
    color: '#dc2626',
  },
  
  // Footer
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    gap: 6,
  },
  footerText: {
    fontSize: 12,
    color: '#94a3b8',
  },
  
  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1e293b',
  },
  modalBody: {
    marginBottom: 20,
  },
  modalBtn: {
    backgroundColor: '#3b82f6',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
  },
  modalBtnDisabled: {
    backgroundColor: '#94a3b8',
  },
  modalBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
  
  // Input
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  passwordInput: {
    position: 'relative',
  },
  input: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    fontSize: 15,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    color: '#1e293b',
  },
  eyeBtn: {
    position: 'absolute',
    right: 14,
    top: 14,
  },
  strengthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 10,
  },
  strengthFill: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  strengthText: {
    fontSize: 12,
    fontWeight: '600',
  },
  errorText: {
    fontSize: 12,
    color: '#ef4444',
    marginTop: 6,
  },
  
  // Sessions
  sessionsList: {
    maxHeight: 300,
  },
  sessionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  sessionIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  sessionIconCurrent: {
    backgroundColor: '#DBEAFE',
  },
  sessionInfo: {
    flex: 1,
  },
  sessionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sessionDevice: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1e293b',
  },
  currentBadge: {
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  currentBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#059669',
  },
  sessionLocation: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  sessionTime: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 1,
  },
  logoutSessionBtn: {
    padding: 8,
  },
  
  // 2FA
  twoFAContent: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  twoFAIconWrap: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#D1FAE5',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  twoFATitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 8,
  },
  twoFADesc: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  twoFASteps: {
    width: '100%',
  },
  twoFAStep: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  twoFAStepNum: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#3b82f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  twoFAStepNumText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
  },
  twoFAStepText: {
    flex: 1,
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
    paddingTop: 4,
  },
});
