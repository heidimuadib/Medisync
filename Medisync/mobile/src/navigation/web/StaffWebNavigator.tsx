import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, useWindowDimensions } from 'react-native';
import { Ticket, Calendar, MessageCircle, Users, User, LogOut } from 'lucide-react-native';
import { LucideIcon } from 'lucide-react-native';
import { useAuth } from '../../context/AuthContext.web';
import { StaffAppointmentScreen } from '../../screens/STAFF/appointment';
import { StaffMessagesScreen } from '../../screens/STAFF/messages';
import { StaffProfileScreen } from '../../screens/STAFF/profile';
import { StaffQueueScreen } from '../../screens/STAFF/queueing';
import PatientListScreen from '../../screens/doctorscreen/patientstab/PatientListScreen';

interface MenuItem {
  id: 'appointments' | 'queue' | 'messages' | 'profile' | 'patients';
  label: string;
  icon: LucideIcon;
  component: React.ComponentType;
}

const allMenuItems: MenuItem[] = [
  { id: 'queue', label: 'Queue', icon: Ticket, component: StaffQueueScreen },
  { id: 'appointments', label: 'Appointments', icon: Calendar, component: StaffAppointmentScreen },
  { id: 'messages', label: 'Messages', icon: MessageCircle, component: StaffMessagesScreen },
  { id: 'patients', label: 'Patients', icon: Users, component: PatientListScreen },
  { id: 'profile', label: 'Profile', icon: User, component: StaffProfileScreen },
];

function NavigatorInner() {
  const [activeScreen, setActiveScreen] = useState<MenuItem['id']>('queue');
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const { user, logout } = useAuth();

  const ActiveComponent = allMenuItems.find(item => item.id === activeScreen)?.component || StaffAppointmentScreen;

  const handleLogout = async () => {
    const confirmed = window.confirm('Are you sure you want to logout?');
    if (!confirmed) return;
    try {
      await logout();
    } catch (error) {
      console.error('Logout error:', error);
      alert('Logout failed. Please try again.');
    }
  };

  return (
    <View style={styles.container}>
      {/* Top Navigation Bar - Only show on desktop */}
      {!isMobile && (
        <View style={styles.topNav}>
          <View style={styles.topNavHeader}>
            <Text style={styles.appTitle}>MediSync</Text>
            <Text style={styles.appSubtitle}>Staff Portal</Text>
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
                    {...({ color: activeScreen === item.id ? '#ffffff' : '#e2e8f0' } as any)}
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

          <View style={styles.topNavActions}>
            <TouchableOpacity
              style={styles.logoutButton}
              onPress={handleLogout}
            >
              <LogOut size={14} {...({ color: '#ef4444' } as any)} style={styles.logoutIcon} />
              <Text style={styles.logoutText}>Logout</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Main Content */}
      <View style={[
        styles.main, 
        isMobile && styles.mobileMain,
        !isMobile && styles.desktopMain
      ]}>
        <ActiveComponent />
      </View>

      {/* Bottom Navigation Bar - Only show on mobile */}
      {isMobile && (
        <View style={styles.bottomNav}>
          {allMenuItems.map((item) => {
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
                  {...({ color: activeScreen === item.id ? '#f59e0b' : '#64748b' } as any)}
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

export default function StaffWebNavigator() {
  return <NavigatorInner />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  topNav: {
    backgroundColor: '#1e293b',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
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
    color: '#cbd5e1',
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
    backgroundColor: '#f59e0b',
  },
  topNavIcon: {
    marginRight: 6,
  },
  topNavLabel: {
    fontSize: 13,
    color: '#e2e8f0',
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
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  logoutIcon: {
    marginRight: 6,
  },
  logoutText: {
    fontSize: 13,
    color: '#ef4444',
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
  bottomNav: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    paddingBottom: 8,
    paddingTop: 8,
    height: 70,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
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
    color: '#64748b',
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 4,
  },
  activeBottomNavLabel: {
    color: '#f59e0b',
  },
});