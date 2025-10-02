import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal, ScrollView, SafeAreaView } from 'react-native';
import { useAuth } from '../../../../context/AuthContext';
import NotificationsSettings from './notifications/NotificationsSettings';
import AppearanceSettings from './chatappearance/AppearanceSettings';
// import SettingsLayout from './SettingsLayout'; // Removed
// import ProfileView from './ProfileView'; // Already deleted

interface Props {
  visible: boolean;
  onClose: () => void;
}

export default function ChatSettingsModal({ visible, onClose }: Props) {
  const { user, logout } = useAuth();
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [showOnlineStatus, setShowOnlineStatus] = useState(true);
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>('system');

  const handleLogout = async () => {
    try {
      await logout();
      onClose();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Text style={styles.closeButtonText}>✕</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Settings</Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Profile Section (removed) */}

          {/* Account Settings */}
          <View style={styles.sectionBox}>
            <Text style={styles.sectionTitle}>Account</Text>
            {/* Profile, Edit Profile, Change Password, Blocked Users, etc. can go here if needed */}
          </View>

          {/* Chat Settings */}
          <View style={styles.sectionBox}>
            <Text style={styles.sectionTitle}>Chat Preferences</Text>
            {/* Message History, Media Auto-Download, Font Size, etc. can go here if needed */}
          </View>

          {/* Notifications */}
          <View style={styles.sectionBox}>
            <NotificationsSettings
              enabled={notificationsEnabled}
              onToggle={() => setNotificationsEnabled(!notificationsEnabled)}
            />
          </View>

          {/* Appearance */}
          <View style={styles.sectionBox}>
            <AppearanceSettings
              theme={theme}
              onThemeChange={setTheme}
            />
          </View>

          {/* Help & Support */}
          <View style={styles.sectionBox}>
            <Text style={styles.sectionTitle}>Help & Support</Text>
            {/* Help Center, Contact Support, About, etc. can go here if needed */}
          </View>

          {/* Logout */}
          <View style={styles.sectionBox}>
            <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
              <Text style={styles.logoutText}>Sign Out</Text>
            </TouchableOpacity>
          </View>

          {/* Bottom spacing */}
          <View style={styles.bottomSpacer} />
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    backgroundColor: '#ffffff',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    fontSize: 16,
    color: '#64748b',
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1f2937',
  },
  headerSpacer: {
    width: 32,
  },
  content: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1f2937',
    marginBottom: 12,
    paddingHorizontal: 8,
  },
  sectionBox: {
    margin: 8,
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderRadius: 18,
    padding: 16,
  },
  logoutButton: {
    backgroundColor: '#ef4444',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  logoutText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  bottomSpacer: {
    height: 32,
  },
});

