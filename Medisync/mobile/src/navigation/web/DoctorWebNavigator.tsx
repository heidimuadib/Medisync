import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions, Alert, Platform } from 'react-native';
import { useWindowDimensions } from 'react-native';
import { Home, Ticket, Calendar, Users, MessageCircle, LogOut } from 'lucide-react-native';
import { LucideIcon } from 'lucide-react-native';
import { DoctorWebNavProvider, useDoctorWebNav } from './DoctorWebNavContext';
import { useAuth } from '../../context/AuthContext.web';

// Import screens
import DoctorDashboard from '../../screens/doctorscreen/dashboardtab/DoctorDashboard';
import DoctorScheduleScreen from '../../screens/doctorscreen/appointmentsTab/AppointmentsScreen';
import DoctorMessagesScreen from '../../screens/doctorscreen/messagesTab/MessagesScreen';
import PatientListScreen from '../../screens/doctorscreen/patientstab/PatientListScreen';
import DoctorQueueScreen from '../../screens/doctorscreen/queuetab/QueueScreen.web';
import ProfileScreen from '../../screens/sharedprofile/ProfileScreen';

interface MenuItem {
  id: 'dashboard' | 'queue' | 'appointments' | 'patients' | 'messages' | 'profile';
  label: string;
  icon: LucideIcon;
  component: React.ComponentType;
}

const allMenuItems: MenuItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: Home, component: DoctorDashboard },
  { id: 'queue', label: 'Queue', icon: Ticket, component: DoctorQueueScreen },
  { id: 'appointments', label: 'Appointments', icon: Calendar, component: DoctorScheduleScreen },
  { id: 'patients', label: 'Patients', icon: Users, component: PatientListScreen },
  { id: 'messages', label: 'Messages', icon: MessageCircle, component: DoctorMessagesScreen },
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
            {allMenuItems.map((item) => {
              const Icon = item.icon;
              return (
              <TouchableOpacity
                key={item.id}
                style={[
                  styles.topNavItem,
                  activeScreen === item.id && styles.activeTopNavItem
                ]}
                onPress={() => setActiveScreen(item.id)}
              >
                  <Icon 
                    size={14} 
                    {...({ color: activeScreen === item.id ? '#16a34a' : '#94a3b8' } as any)}
                    style={styles.topNavIcon}
                  />
                <Text style={[
                  styles.topNavLabel,
                  activeScreen === item.id && styles.activeTopNavLabel
                ]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
              );
            })}
          </View>

          {/* Logout button on top nav for desktop */}
          <View style={styles.topNavActions}>
            <TouchableOpacity
              style={styles.logoutButton}
              onPress={handleLogout}
            >
              <LogOut size={14} {...({ color: '#e74c3c' } as any)} style={styles.logoutIcon} />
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
          {bottomNavItems.map((item) => {
            const Icon = item.icon;
            return (
            <TouchableOpacity
              key={item.id}
              style={[
                styles.bottomNavItem,
                activeScreen === item.id && styles.activeBottomNavItem
              ]}
              onPress={() => setActiveScreen(item.id)}
            >
                <Icon 
                  size={20} 
                  {...({ color: activeScreen === item.id ? '#3b82f6' : '#94a3b8' } as any)}
                  style={styles.bottomNavIcon}
                />
              <Text style={[
                styles.bottomNavLabel,
                activeScreen === item.id && styles.activeBottomNavLabel
              ]}>
                {item.label}
              </Text>
            </TouchableOpacity>
            );
          })}
          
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
    backgroundColor: '#f8fafc',
    position: 'relative',
  },
  topNav: {
    backgroundColor: '#ffffff',
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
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
    color: '#0f172a',
  },
  appSubtitle: {
    fontSize: 12,
    color: '#64748b',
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
    marginRight: 6,
  },
  topNavLabel: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
  },
  activeTopNavLabel: {
    color: '#16a34a',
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
    boxShadow: '0px -2px 8px rgba(0,0,0,0.1)',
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
    marginBottom: 2,
  },
  bottomNavLabel: {
    fontSize: 12,
    color: '#94a3b8',
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 4,
  },
  activeBottomNavLabel: {
    color: '#3b82f6',
  },
});



