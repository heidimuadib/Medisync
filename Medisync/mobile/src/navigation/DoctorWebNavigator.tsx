import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions, Alert, Platform } from 'react-native';
import { useWindowDimensions } from 'react-native';
import { DoctorWebNavProvider, useDoctorWebNav } from './DoctorWebNavContext';
import { useAuth } from '../context/AuthContext';

// Import screens
import DoctorDashboard from '../screens/doctorscreen/dashboardtab/DoctorDashboard';
import DoctorScheduleScreen from '../screens/doctorscreen/appointmentsTab/AppointmentsScreen';
import DoctorMessagesScreen from '../screens/doctorscreen/messagesTab/MessagesScreen';
import PatientListScreen from '../screens/doctorscreen/patientstab/PatientListScreen';
import DoctorQueueScreen from '../screens/doctorscreen/queuetab/QueueScreen.web';
import ProfileScreen from '../screens/sharedprofile/ProfileScreen';

interface MenuItem {
  id: 'dashboard' | 'queue' | 'appointments' | 'patients' | 'messages' | 'profile';
  label: string;
  icon: string;
  component: React.ComponentType;
}

const allMenuItems: MenuItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: '🏠', component: DoctorDashboard },
  { id: 'queue', label: 'Queue', icon: '🎫', component: DoctorQueueScreen },
  { id: 'appointments', label: 'Appointments', icon: '📅', component: DoctorScheduleScreen },
  { id: 'patients', label: 'Patients', icon: '👨‍⚕️👩‍⚕️', component: PatientListScreen },
  { id: 'messages', label: 'Messages', icon: '💬', component: DoctorMessagesScreen },
];

// Bottom nav items (Profile is now only accessible via dashboard avatar)
const bottomNavItems: MenuItem[] = allMenuItems;

function NavigatorInner() {
  const [isChatActive, setIsChatActive] = useState(false);
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const { activeScreen, setActiveScreen } = useDoctorWebNav();
  const { user, logout } = useAuth();

  const ActiveComponent = allMenuItems.find(item => item.id === activeScreen)?.component || DoctorDashboard;

  // Handle chat mode changes
  const handleChatModeChange = (chatActive: boolean) => {
    setIsChatActive(chatActive);
  };

  // Reset chat mode when navigating away from messages
  useEffect(() => {
    if (activeScreen !== 'messages') {
      setIsChatActive(false);
    }
  }, [activeScreen]);

  const handleLogout = async () => {
    // Use web-compatible confirmation dialog
    if (Platform.OS === 'web') {
      const confirmed = window.confirm('Are you sure you want to logout?');
      if (confirmed) {
        try {
          await logout();
        } catch (error) {
          console.error('Logout error:', error);
          // Still show a message to user even if logout fails
          alert('Logout failed. Please try again.');
        }
      }
    } else {
      Alert.alert(
        'Logout',
        'Are you sure you want to logout?',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Logout', style: 'destructive', onPress: logout }
        ]
      );
    }
  };

  return (
    <View style={styles.container}>
      {/* Top Navigation Bar - Only show on desktop */}
      {!isMobile && (
        <View style={styles.topNav}>
          <View style={styles.topNavHeader}>
            <Text style={styles.appTitle}>MediSync</Text>
            <Text style={styles.appSubtitle}>Doctor Portal</Text>
          </View>
          
          <View style={styles.topNavMenu}>
            {allMenuItems.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={[
                  styles.topNavItem,
                  activeScreen === item.id && styles.activeTopNavItem
                ]}
                onPress={() => setActiveScreen(item.id)}
              >
                <Text style={styles.topNavIcon}>{item.icon}</Text>
                <Text style={[
                  styles.topNavLabel,
                  activeScreen === item.id && styles.activeTopNavLabel
                ]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Logout button on top nav for desktop */}
          <View style={styles.topNavActions}>
            <TouchableOpacity
              style={styles.logoutButton}
              onPress={handleLogout}
            >
              <Text style={styles.logoutIcon}>🚪</Text>
              <Text style={styles.logoutText}>Logout</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Main Content */}
      <View style={[
        styles.main, 
        isMobile && styles.mobileMain,
        isMobile && isChatActive && styles.mobileMainChat,
        !isMobile && styles.desktopMain
      ]}>
        {activeScreen === 'messages' ? (
          <DoctorMessagesScreen onChatModeChange={handleChatModeChange} />
        ) : (
          <ActiveComponent />
        )}
      </View>

      {/* Bottom Navigation Bar - Only show on mobile and not during chat */}
      {isMobile && !isChatActive && (
        <View style={styles.bottomNav}>
          {bottomNavItems.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={[
                styles.bottomNavItem,
                activeScreen === item.id && styles.activeBottomNavItem
              ]}
              onPress={() => setActiveScreen(item.id)}
            >
              <Text style={[
                styles.bottomNavIcon,
                activeScreen === item.id && styles.activeBottomNavIcon
              ]}>
                {item.icon}
              </Text>
              <Text style={[
                styles.bottomNavLabel,
                activeScreen === item.id && styles.activeBottomNavLabel
              ]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
          
          {/* Logout button for mobile */}
          <TouchableOpacity
            style={[styles.bottomNavItem, styles.logoutBottomNavItem]}
            onPress={handleLogout}
          >
            <Text style={styles.logoutBottomNavIcon}>🚪</Text>
            <Text style={styles.logoutBottomNavLabel}>Logout</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

export default function DoctorWebNavigator() {
  return (
    <DoctorWebNavProvider>
      <NavigatorInner />
    </DoctorWebNavProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    position: 'relative',
  },
  topNav: {
    backgroundColor: '#2c3e50',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#34495e',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topNavHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  appTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  appSubtitle: {
    fontSize: 12,
    color: '#bdc3c7',
  },
  topNavMenu: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    flex: 1,
  },
  topNavItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    cursor: 'pointer',
  },
  activeTopNavItem: {
    backgroundColor: '#27ae60',
  },
  topNavIcon: {
    fontSize: 14,
    marginRight: 6,
    width: 14,
    textAlign: 'center',
  },
  topNavLabel: {
    fontSize: 13,
    color: '#ecf0f1',
    fontWeight: '500',
  },
  activeTopNavLabel: {
    color: '#ffffff',
    fontWeight: '600',
  },
  topNavActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: 'rgba(231, 76, 60, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(231, 76, 60, 0.3)',
  },
  logoutIcon: {
    fontSize: 14,
    marginRight: 6,
  },
  logoutText: {
    fontSize: 13,
    color: '#e74c3c',
    fontWeight: '500',
  },
  main: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  desktopMain: {
    paddingTop: 16,
  },
  mobileMain: {
    paddingBottom: 80, // Space for bottom nav
  },
  mobileMainChat: {
    paddingBottom: 0, // Remove bottom padding when chat is active
  },
  bottomNav: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e9ecef',
    paddingBottom: 8,
    paddingTop: 8,
    height: 70,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 8,
  },
  bottomNavItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 8,
  },
  activeBottomNavItem: {
    backgroundColor: 'transparent',
  },
  bottomNavIcon: {
    fontSize: 20,
    color: '#7f8c8d',
    marginBottom: 2,
  },
  activeBottomNavIcon: {
    color: '#27ae60',
  },
  bottomNavLabel: {
    fontSize: 12,
    color: '#7f8c8d',
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 4,
  },
  activeBottomNavLabel: {
    color: '#27ae60',
  },
  logoutBottomNavItem: {
    // Same as regular bottom nav item but with logout styling
  },
  logoutBottomNavIcon: {
    fontSize: 20,
    color: '#e74c3c',
    marginBottom: 2,
  },
  logoutBottomNavLabel: {
    fontSize: 12,
    color: '#e74c3c',
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 4,
  },
});
