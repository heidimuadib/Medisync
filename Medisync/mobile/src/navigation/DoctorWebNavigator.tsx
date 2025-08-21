import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

// Import screens
import DoctorDashboard from '../screens/DoctorDashboard';
import DoctorScheduleScreen from '../screens/DoctorScheduleScreen';
import DoctorChatScreen from '../screens/DoctorChatScreen';
import PatientListScreen from '../screens/PatientListScreen';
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
  { id: 'chat', label: 'Chat', icon: '💬', component: DoctorChatScreen },
  { id: 'patients', label: 'Patients', icon: '👥', component: PatientListScreen },
  { id: 'profile', label: 'Profile', icon: '👤', component: ProfileScreen },
];

export default function DoctorWebNavigator() {
  const [activeScreen, setActiveScreen] = useState('dashboard');

  const ActiveComponent = menuItems.find(item => item.id === activeScreen)?.component || DoctorDashboard;

  return (
    <View style={styles.container}>
      {/* Sidebar */}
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

      {/* Main Content */}
      <View style={styles.main}>
        <ActiveComponent />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#f8f9fa',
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
});
