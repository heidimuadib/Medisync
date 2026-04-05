import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  useWindowDimensions,
  Platform,
  StatusBar,
  Switch,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../../context/AuthContext';
import { useWebNav } from '../../../navigation/web/WebNavContext';
import { StaffTheme, LoadingState } from '../shared';
import ProfileAvatar from '../../../components/ProfileAvatar';
import LogoutModal from '../../../components/LogoutModal';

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
    <View style={[style, { backgroundColor: colors[0] || '#3b82f6' }]}>
      {children}
    </View>
  );
};

// NavRow Component
const NavRow = ({
  icon,
  iconBgColor,
  iconColor,
  label,
  subtitle,
  onPress,
  rightElement,
  showChevron = true,
  danger = false
}: {
  icon: string;
  iconBgColor: string;
  iconColor: string;
  label: string;
  subtitle?: string;
  onPress?: () => void;
  rightElement?: React.ReactNode;
  showChevron?: boolean;
  danger?: boolean;
}) => (
  <TouchableOpacity
    style={styles.navRow}
    onPress={onPress}
    activeOpacity={onPress ? 0.7 : 1}
    disabled={!onPress && !rightElement}
  >
    <View style={[styles.navIcon, { backgroundColor: iconBgColor }]}>
      <Ionicons name={icon as any} size={18} color={iconColor} />
    </View>
    <View style={styles.navContent}>
      <Text style={[styles.navLabel, danger && styles.dangerText]}>{label}</Text>
      {subtitle && <Text style={styles.navSubtitle}>{subtitle}</Text>}
    </View>
    {rightElement || (showChevron && onPress && <Ionicons name="chevron-forward" size={20} color="#94a3b8" />)}
  </TouchableOpacity>
);

// Section Component
const ProfileSection = ({
  title,
  icon,
  iconBgColor,
  iconColor,
  children
}: {
  title: string;
  icon: string;
  iconBgColor: string;
  iconColor: string;
  children: React.ReactNode;
}) => (
  <View style={styles.section}>
    <View style={styles.sectionHeader}>
      <View style={[styles.sectionIcon, { backgroundColor: iconBgColor }]}>
        <Ionicons name={icon as any} size={16} color={iconColor} />
      </View>
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
    <View style={styles.sectionCard}>
      {children}
    </View>
  </View>
);

export default function StaffProfileScreen({ navigation }: any) {
  const { user, logout } = useAuth();
  const { width } = useWindowDimensions();
  const [loading, setLoading] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const { navigateTo: webNavigate } = useWebNav();

  const safeNavigate = useCallback((routeName: string) => {
    if (Platform.OS === 'web' && webNavigate) {
      // Map screen names for web context if needed or use directly
      const mapping: Record<string, any> = {
        'StaffPersonalInformation': 'profile-info',
        'StaffChangePassword': 'security',
      };
      webNavigate(mapping[routeName] || routeName);
    } else if (navigation && typeof navigation.navigate === 'function') {
      navigation.navigate(routeName as never);
    } else {
      Alert.alert('Navigation unavailable', 'Navigation is not available from this screen.');
    }
  }, [navigation, webNavigate]);

  // Get display name with fallback
  const getDisplayName = () => {
    const base = `${user?.first_name || ''} ${user?.last_name || ''}`.trim();
    if (base) return base;
    // Fallback: use email username
    const emailName = user?.email?.split('@')[0] || '';
    const formattedEmail = emailName
      .split(/[._-]/)
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
    return formattedEmail || 'Staff Member';
  };

  const handleLogout = useCallback(() => {
    setShowLogoutModal(true);
  }, []);

  const confirmLogout = useCallback(async () => {
    setLoading(true);
    try {
      await logout();
    } catch (error) {
      console.error('Logout error:', error);
      alert('Logout failed. Please try again.');
    } finally {
      setLoading(false);
      setShowLogoutModal(false);
    }
  }, [logout]);

  if (!user) {
    return <LoadingState message="Loading profile..." />;
  }

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={['top']}
      {...(Platform.OS === 'web' ? { className: 'staff-profile-root' } as any : {})}
    >
      {Platform.OS === 'web' && (
        <style dangerouslySetInnerHTML={{
          __html: `
          .staff-profile-root {
            max-width: 1165px !important;
            width: 100% !important;
            margin-left: auto !important;
            margin-right: auto !important;
            display: flex !important;
            flex-direction: column !important;
          }
        ` }} />
      )}
      <StatusBar barStyle="light-content" backgroundColor="#2563eb" />
      <View style={Platform.OS === 'web' ? styles.webOuter : styles.nativeOuter}>
        <View style={Platform.OS === 'web' ? styles.webInner : styles.nativeInner}>

          {/* Compact Header with Gradient */}
          <SafeGradient
            colors={['#1e40af', '#3b82f6', '#60a5fa']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.headerGradient}
          >
            {/* Header Bar */}
            <View style={styles.headerBar}>
              <View style={styles.headerTitleWrap}>
                <Text style={styles.headerTitle}>My Profile</Text>
              </View>
              <TouchableOpacity
                style={styles.settingsBtn}
                onPress={() => safeNavigate('StaffChangePassword')}
              >
                <Ionicons name="settings-outline" size={20} color="#fff" />
              </TouchableOpacity>
            </View>

            {/* Compact Profile Row */}
            <View style={styles.profileRow}>
              {/* Avatar with default support */}
              <View style={styles.avatarWrap}>
                <ProfileAvatar avatarUrl={undefined} size={56} />
              </View>

              <View style={styles.profileInfo}>
                <View style={styles.nameRow}>
                  <Text style={styles.profileName} numberOfLines={1}>
                    {getDisplayName()}
                  </Text>
                  <Ionicons name="checkmark-circle" size={14} color="#22c55e" />
                </View>
                <Text style={styles.profileEmail} numberOfLines={1}>{user.email}</Text>
                <View style={styles.roleBadge}>
                  <Ionicons name="briefcase" size={10} color="#3b82f6" />
                  <Text style={styles.roleText}>Staff</Text>
                </View>
                {/* Assigned Doctor info - can be dynamic later */}
                <View style={styles.assignedDocWrap}>
                   <Text style={styles.assignedDocLabel}>Assisting: </Text>
                   <Text style={styles.assignedDocName}>Dr. {(user as any)?.assigned_doctor_name || 'No Doctor Assigned'}</Text>
                </View>
              </View>

            </View>
          </SafeGradient>

          <ScrollView
            style={styles.container}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Account Section */}
            <ProfileSection title="Account" icon="person-circle-outline" iconBgColor="#EEF2FF" iconColor="#6366f1">
              <NavRow
                label="Personal Information"
                subtitle="Name, email, contact details"
                icon="person-outline"
                iconBgColor="#DBEAFE"
                iconColor="#3b82f6"
                onPress={() => safeNavigate('StaffPersonalInformation')}
              />
            </ProfileSection>

            {/* Settings Section */}
            <ProfileSection title="Settings" icon="settings-outline" iconBgColor="#F1F5F9" iconColor="#475569">
              <NavRow
                label="Change Password"
                subtitle="Update your login credentials"
                icon="lock-closed-outline"
                iconBgColor="#E0E7FF"
                iconColor="#4f46e5"
                onPress={() => safeNavigate('StaffChangePassword')}
              />
            </ProfileSection>

            {/* Logout Section */}
            <View style={styles.logoutSection}>
              <TouchableOpacity
                style={styles.logoutButton}
                onPress={handleLogout}
                disabled={loading}
                activeOpacity={0.8}
              >
                {loading ? (
                  <ActivityIndicator color="#dc2626" size="small" />
                ) : (
                  <>
                    <Ionicons name="log-out-outline" size={20} color="#dc2626" />
                    <Text style={styles.logoutButtonText}>Sign Out</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            {/* Footer */}
            <View style={styles.footer}>
              <Text style={styles.footerText}>GSY Pharma Staff Portal v1.0.0</Text>
              <Text style={styles.footerSubtext}>© 2024 GSY Pharma Healthcare</Text>
            </View>
          </ScrollView>
        </View>
      </View>
      <LogoutModal 
        visible={showLogoutModal} 
        onClose={() => setShowLogoutModal(false)} 
        onConfirm={confirmLogout} 
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  webOuter: {
    flex: 1,
    alignItems: 'center',
    width: '100%',
  },
  webInner: {
    flex: 1,
    width: '100%',
    maxWidth: 1165,
  },
  nativeOuter: {
    flex: 1,
    width: '100%',
  },
  nativeInner: {
    flex: 1,
    width: '100%',
  },

  // Compact Header Gradient
  headerGradient: {
    paddingBottom: 16,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 8,
  },
  headerTitleWrap: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
  },
  settingsBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Compact Profile Row
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  avatarWrap: {
    marginRight: 12,
  },
  profileInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  profileName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
  profileEmail: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.75)',
    marginTop: 1,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.95)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    gap: 4,
    marginTop: 6,
    alignSelf: 'flex-start',
  },
  roleText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#3b82f6',
  },
  assignedDocWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    opacity: 0.9,
  },
  assignedDocLabel: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.7)',
  },
  assignedDocName: {
    fontSize: 11,
    fontWeight: '600',
    color: '#fff',
  },

  // Inline Stats
  statsInline: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 16,
    fontWeight: '800',
    color: '#fff',
  },
  statLabel: {
    fontSize: 9,
    color: 'rgba(255,255,255,0.75)',
    marginTop: 1,
  },

  // Container & Scroll
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  scrollContent: {
    paddingTop: 20,
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  webMax: {
    maxWidth: 600,
    alignSelf: 'center',
    width: '100%',
  },

  // Section
  section: {
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  sectionIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1e293b',
  },
  sectionCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },

  // Nav Row
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  navIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  navContent: {
    flex: 1,
  },
  navLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1e293b',
  },
  navSubtitle: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  dangerText: {
    color: '#dc2626',
  },

  // Logout
  logoutSection: {
    marginTop: 8,
    marginBottom: 20,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#fecaca',
    paddingVertical: 16,
    borderRadius: 14,
    gap: 8,
  },
  logoutButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#dc2626',
  },

  // Footer
  footer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  footerText: {
    fontSize: 13,
    color: '#94a3b8',
    marginBottom: 4,
  },
  footerSubtext: {
    fontSize: 11,
    color: '#cbd5e1',
  },
});