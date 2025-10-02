import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, useWindowDimensions } from 'react-native';
import { useAuth } from '../../../context/AuthContext';
import { 
  StaffTheme, 
  StaffCard, 
  SectionHeader, 
  LoadingState 
} from '../shared';

export default function StaffProfileScreen() {
  const { user, logout } = useAuth();
  const { width } = useWindowDimensions();
  const isWide = width > 768;
  const [loading, setLoading] = useState(false);

  const handleLogout = useCallback(async () => {
    setLoading(true);
    try {
      await logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setLoading(false);
    }
  }, [logout]);

  const handleEditProfile = useCallback(() => {
    // TODO: Implement profile editing
    console.log('Edit profile pressed');
  }, []);

  const handleChangePassword = useCallback(() => {
    // TODO: Implement password change
    console.log('Change password pressed');
  }, []);

  const getInitials = (firstName?: string, lastName?: string) => {
    return `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase();
  };

  if (!user) {
    return <LoadingState message="Loading profile..." />;
  }

  return (
    <View style={styles.container}>
      <ScrollView 
        style={styles.content}
        contentContainerStyle={[
          styles.contentInner,
          isWide && styles.webCentered,
          isWide && styles.webMax
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Header */}
        <StaffCard style={[styles.profileSection, isWide && styles.profileSectionWide]}>
          <View style={styles.profileImageWrap}>
            <View style={[styles.profileImage, styles.profileImagePlaceholder]}>
              <Text style={styles.profileImageText}>
                {getInitials(user.first_name, user.last_name)}
              </Text>
            </View>
            <TouchableOpacity style={styles.changeBadge} onPress={() => console.log('Change photo')}>
              <Text style={styles.changeBadgeText}>📷</Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>
              {user.first_name} {user.last_name}
            </Text>
            <Text style={styles.profileEmail}>{user.email}</Text>
            <View style={styles.roleBadge}>
              <Text style={styles.roleText}>Staff Member</Text>
            </View>
          </View>
        </StaffCard>

        {/* Account Information */}
        <View style={styles.section}>
          <SectionHeader 
            title="Account Information" 
            subtitle="Manage your account details"
          />
          
          <StaffCard>
            <View style={styles.infoGrid}>
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>First Name</Text>
                <Text style={styles.infoValue}>{user.first_name || 'Not set'}</Text>
              </View>
              
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Last Name</Text>
                <Text style={styles.infoValue}>{user.last_name || 'Not set'}</Text>
              </View>
              
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Email Address</Text>
                <Text style={styles.infoValue}>{user.email}</Text>
              </View>
              
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Role</Text>
                <Text style={styles.infoValue}>Staff</Text>
              </View>
              
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Member Since</Text>
                <Text style={styles.infoValue}>
                  {user.created_at ? new Date(user.created_at).toLocaleDateString() : 'Unknown'}
                </Text>
              </View>
            </View>
          </StaffCard>
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <SectionHeader 
            title="Quick Actions" 
            subtitle="Manage your account settings"
          />
          
          <View style={styles.actionsGrid}>
            <TouchableOpacity style={styles.actionCard} onPress={handleEditProfile}>
              <View style={styles.actionIcon}>
                <Text style={styles.actionIconText}>✏️</Text>
              </View>
              <Text style={styles.actionTitle}>Edit Profile</Text>
              <Text style={styles.actionSubtitle}>Update your information</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.actionCard} onPress={handleChangePassword}>
              <View style={styles.actionIcon}>
                <Text style={styles.actionIconText}>🔒</Text>
              </View>
              <Text style={styles.actionTitle}>Change Password</Text>
              <Text style={styles.actionSubtitle}>Update your password</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.actionCard} onPress={() => console.log('Notifications')}>
              <View style={styles.actionIcon}>
                <Text style={styles.actionIconText}>🔔</Text>
              </View>
              <Text style={styles.actionTitle}>Notifications</Text>
              <Text style={styles.actionSubtitle}>Manage preferences</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.actionCard} onPress={() => console.log('Help')}>
              <View style={styles.actionIcon}>
                <Text style={styles.actionIconText}>❓</Text>
              </View>
              <Text style={styles.actionTitle}>Help & Support</Text>
              <Text style={styles.actionSubtitle}>Get assistance</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Logout Section */}
        <View style={styles.section}>
          <StaffCard>
            <View style={styles.logoutSection}>
              <View style={styles.logoutInfo}>
                <Text style={styles.logoutTitle}>Sign Out</Text>
                <Text style={styles.logoutSubtitle}>
                  You'll need to sign in again to access your account
                </Text>
              </View>
              <TouchableOpacity 
                style={styles.logoutButton} 
                onPress={handleLogout}
                disabled={loading}
              >
                <Text style={styles.logoutButtonText}>
                  {loading ? 'Signing Out...' : 'Sign Out'}
                </Text>
              </TouchableOpacity>
            </View>
          </StaffCard>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: StaffTheme.colors.background,
  },
  
  content: {
    flex: 1,
  },
  
  contentInner: {
    padding: StaffTheme.spacing.xl,
    paddingBottom: StaffTheme.spacing.xxxl,
  },
  
  webCentered: {
    alignSelf: 'center',
    width: '100%',
  },
  
  webMax: {
    maxWidth: 800,
  },
  
  profileSection: {
    alignItems: 'center',
    paddingVertical: StaffTheme.spacing.xxl,
  },
  
  profileSectionWide: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'center',
    gap: StaffTheme.spacing.xl,
  },
  
  profileImageWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  profileImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    marginBottom: StaffTheme.spacing.md,
  },
  
  profileImagePlaceholder: {
    backgroundColor: StaffTheme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  profileImageText: {
    fontSize: 36,
    fontWeight: '800',
    color: '#ffffff',
  },
  
  changeBadge: {
    position: 'absolute',
    bottom: 8,
    right: -4,
    backgroundColor: StaffTheme.colors.accent1,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#ffffff',
  },
  
  changeBadgeText: {
    fontSize: 14,
  },
  
  profileInfo: {
    alignItems: 'center',
  },
  
  profileName: {
    ...StaffTheme.typography.h2,
    marginBottom: StaffTheme.spacing.xs,
  },
  
  profileEmail: {
    ...StaffTheme.typography.bodySmall,
    color: StaffTheme.colors.textSecondary,
    marginBottom: StaffTheme.spacing.md,
  },
  
  roleBadge: {
    backgroundColor: StaffTheme.colors.accent3,
    paddingHorizontal: StaffTheme.spacing.md,
    paddingVertical: StaffTheme.spacing.sm,
    borderRadius: StaffTheme.borderRadius.full,
  },
  
  roleText: {
    ...StaffTheme.typography.caption,
    color: StaffTheme.colors.primary,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  
  section: {
    marginBottom: StaffTheme.spacing.xxl,
  },
  
  infoGrid: {
    gap: StaffTheme.spacing.lg,
  },
  
  infoItem: {
    borderBottomWidth: 1,
    borderBottomColor: StaffTheme.colors.border,
    paddingBottom: StaffTheme.spacing.md,
  },
  
  infoLabel: {
    ...StaffTheme.typography.caption,
    color: StaffTheme.colors.textSecondary,
    marginBottom: StaffTheme.spacing.xs,
    textTransform: 'uppercase',
    fontWeight: '600',
  },
  
  infoValue: {
    ...StaffTheme.typography.body,
    color: StaffTheme.colors.textPrimary,
  },
  
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: StaffTheme.spacing.md,
  },
  
  actionCard: {
    flex: 1,
    minWidth: 150,
    backgroundColor: StaffTheme.colors.cardBackground,
    borderRadius: StaffTheme.borderRadius.lg,
    padding: StaffTheme.spacing.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.1)',
    ...StaffTheme.shadows.sm,
  },
  
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: StaffTheme.colors.accent3,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: StaffTheme.spacing.md,
  },
  
  actionIconText: {
    fontSize: 20,
  },
  
  actionTitle: {
    ...StaffTheme.typography.h4,
    fontSize: 14,
    marginBottom: StaffTheme.spacing.xs,
    textAlign: 'center',
  },
  
  actionSubtitle: {
    ...StaffTheme.typography.caption,
    textAlign: 'center',
    color: StaffTheme.colors.textSecondary,
  },
  
  logoutSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  
  logoutInfo: {
    flex: 1,
    marginRight: StaffTheme.spacing.lg,
  },
  
  logoutTitle: {
    ...StaffTheme.typography.h4,
    marginBottom: StaffTheme.spacing.xs,
  },
  
  logoutSubtitle: {
    ...StaffTheme.typography.bodySmall,
    color: StaffTheme.colors.textSecondary,
  },
  
  logoutButton: {
    backgroundColor: StaffTheme.colors.error,
    paddingHorizontal: StaffTheme.spacing.xl,
    paddingVertical: StaffTheme.spacing.md,
    borderRadius: StaffTheme.borderRadius.lg,
  },
  
  logoutButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});