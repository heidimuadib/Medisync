import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { useWindowDimensions } from 'react-native';

// Import screens
import DoctorDashboard from '../screens/docmobscreen/DoctorDashboard';
import DoctorScheduleScreen from '../screens/docmobscreen/DoctorScheduleScreen';
import DoctorMessagesScreen from '../screens/docwebscreen/messagescreen/DoctorMessagesScreen.web';
import PatientListScreen from '../screens/docwebscreen/PatientListScreen';
import ProfileScreen from '../screens/ProfileScreen';

interface MenuItem {
  id: string;
  label: string;
  icon: string;
  component: React.ComponentType;
}

const menuItems: MenuItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: '📊', component: DoctorDashboard },
  { id: 'schedule', label: 'Schedule', icon: '🗓️', component: DoctorScheduleScreen },
  { id: 'messages', label: 'Messages', icon: '💬', component: DoctorMessagesScreen },
  { id: 'patients', label: 'Patients', icon: '👥', component: PatientListScreen },
  { id: 'profile', label: 'Profile', icon: '👤', component: ProfileScreen },
];

export default function DoctorWebNavigator() {
  const [activeScreen, setActiveScreen] = useState('dashboard');
  const [isChatActive, setIsChatActive] = useState(false);
  const { width } = useWindowDimensions();
  const isMobile = width < 768;

  const ActiveComponent = menuItems.find(item => item.id === activeScreen)?.component || DoctorDashboard;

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

  return (
    <View style={styles.container}>
      {/* Sidebar - Only show on desktop */}
      {!isMobile && (
        <View style={styles.sidebar}>
          <View style={styles.sidebarHeader}>
            <Text style={styles.appTitle}>MediSync</Text>
            <Text style={styles.appSubtitle}>Doctor Portal</Text>
          </View>
          
          <View style={styles.menu}>
            {menuItems.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={[
                  styles.menuItem,
                  activeScreen === item.id && styles.activeMenuItem
                ]}
                onPress={() => setActiveScreen(item.id)}
              >
                <Text style={styles.menuIcon}>{item.icon}</Text>
                <Text style={[
                  styles.menuLabel,
                  activeScreen === item.id && styles.activeMenuLabel
                ]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {/* Main Content */}
      <View style={[
        styles.main, 
        isMobile && styles.mobileMain,
        isMobile && isChatActive && styles.mobileMainChat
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
          {menuItems.map((item) => (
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
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#f8f9fa',
    position: 'relative',
  },
  sidebar: {
    width: 250,
    backgroundColor: '#2c3e50',
    paddingVertical: 20,
  },
  sidebarHeader: {
    paddingHorizontal: 20,
    paddingBottom: 30,
    borderBottomWidth: 1,
    borderBottomColor: '#34495e',
    marginBottom: 20,
  },
  appTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 4,
  },
  appSubtitle: {
    fontSize: 14,
    color: '#bdc3c7',
  },
  menu: {
    paddingHorizontal: 10,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 4,
    cursor: 'pointer',
  },
  activeMenuItem: {
    backgroundColor: '#27ae60',
  },
  menuIcon: {
    fontSize: 18,
    marginRight: 12,
    width: 20,
    textAlign: 'center',
  },
  menuLabel: {
    fontSize: 16,
    color: '#ecf0f1',
    fontWeight: '500',
  },
  activeMenuLabel: {
    color: '#ffffff',
    fontWeight: '600',
  },
  main: {
    flex: 1,
    backgroundColor: '#ffffff',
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
});
