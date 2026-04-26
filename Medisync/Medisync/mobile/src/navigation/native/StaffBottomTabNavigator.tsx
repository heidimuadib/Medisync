import React, { useMemo } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text, View } from 'react-native';
// @ts-ignore - getFocusedRouteNameFromRoute is deprecated but still used
import { getFocusedRouteNameFromRoute } from '@react-navigation/native';
import { Ticket, Calendar, Users, MessageCircle, User, LayoutDashboard } from 'lucide-react-native';
import { TabIcon } from '../shared';
import { usePendingAppointments } from '../../screens/shared_appointments/hooks/useAppointments';
import { useChatContext } from '../../context/ChatContext';

// Import STAFF screens
import { StaffDashboard, StaffAppointmentScreen } from '../../screens/STAFF';
import { StaffMessagesScreen, StaffChatScreen } from '../../screens/STAFF/messages';
import { StaffChangePasswordScreen, StaffPersonalInformationScreen, StaffProfileScreen } from '../../screens/STAFF/profile';
import { StaffQueueScreen } from '../../screens/STAFF/queueing';
import PatientListScreen from '../../screens/doctorscreen/patientstab/PatientListScreen';
import StaffPatientVitalsScreen from '../../screens/STAFF/patients/StaffPatientVitalsScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const tabBarStyle = {
  backgroundColor: '#ffffff',
  borderTopWidth: 1,
  borderTopColor: '#e5e7eb',
  paddingTop: 8,
  paddingBottom: 8,
  height: 70,
  shadowColor: '#000',
  shadowOffset: { width: 0, height: -2 },
  shadowOpacity: 0.1,
  shadowRadius: 3,
  elevation: 8,
};

export default function StaffBottomTabNavigator() {
  const MessagesStack = useMemo(() => () => (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen
        name="StaffMessagesHome"
        component={StaffMessagesScreen}
      />
      <Stack.Screen
        name="StaffChat"
        component={StaffChatScreen}
      />
    </Stack.Navigator>
  ), []);

  const PatientsStack = useMemo(() => () => (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen
        name="StaffPatientsHome"
        component={PatientListScreen}
      />
      <Stack.Screen
        name="StaffPatientVitals"
        component={StaffPatientVitalsScreen}
      />
    </Stack.Navigator>
  ), []);

  const ProfilesStack = useMemo(() => () => (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen
        name="StaffProfileHome"
        component={StaffProfileScreen}
      />
      <Stack.Screen
        name="StaffChangePassword"
        component={StaffChangePasswordScreen}
      />
      <Stack.Screen
        name="StaffPersonalInformation"
        component={StaffPersonalInformationScreen}
      />
    </Stack.Navigator>
  ), []);

  const { appointments: pendingAppointments } = usePendingAppointments();
  const pendingCount = pendingAppointments?.length ?? 0;
  const { totalUnreadCount } = useChatContext();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#3b82f6',
        tabBarInactiveTintColor: '#64748b',
        tabBarStyle,
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600',
          marginTop: 1,
          letterSpacing: 0.5,
        },
        tabBarIconStyle: {
          marginTop: 2,
        },
        tabBarHideOnKeyboard: false,
        lazy: false, // Disable lazy loading for instant navigation
      }}
    >
      <Tab.Screen 
        name="Dashboard" 
        component={StaffDashboard}
        options={{
          tabBarIcon: ({ focused }: { focused: boolean }) => <TabIcon icon={LayoutDashboard} focused={focused} />,
          tabBarLabel: 'Dashboard',
        }}
      />
      <Tab.Screen 
        name="Queue" 
        component={StaffQueueScreen}
        options={{
          tabBarIcon: ({ focused }: { focused: boolean }) => <TabIcon icon={Ticket} focused={focused} />,
          tabBarLabel: 'Queue',
        }}
      />
      <Tab.Screen 
        name="Appointments" 
        component={StaffAppointmentScreen}
        options={{
          tabBarIcon: ({ focused }: { focused: boolean }) => (
            <TabIcon icon={Calendar} focused={focused} badgeCount={pendingCount} />
          ),
          tabBarLabel: 'Appointments',
        }}
      />
      <Tab.Screen 
        name="Patients" 
        component={PatientsStack}
        options={{
          tabBarIcon: ({ focused }: { focused: boolean }) => <TabIcon icon={Users} focused={focused} />,
          tabBarLabel: 'Patients',
        }}
      />
      <Tab.Screen 
        name="Messages" 
        component={MessagesStack}
        options={({ route }: { route: any }) => {
          const routeName = getFocusedRouteNameFromRoute(route) ?? 'StaffMessagesHome';
          const shouldHide = routeName === 'StaffChat';
          return {
            tabBarIcon: ({ focused }: { focused: boolean }) => (
              <TabIcon icon={MessageCircle} focused={focused} badgeCount={totalUnreadCount} />
            ),
            tabBarLabel: 'Messages',
            tabBarBadge: totalUnreadCount > 0 ? totalUnreadCount : undefined,
            tabBarBadgeStyle: {
              backgroundColor: '#ef4444',
              color: 'white',
              fontSize: 10,
              fontWeight: 'bold',
            },
            tabBarStyle: shouldHide ? { display: 'none' } as any : tabBarStyle,
          };
        }}
      />
      <Tab.Screen 
        name="Profile" 
        component={ProfilesStack}
        options={{
          tabBarIcon: ({ focused }: { focused: boolean }) => <TabIcon icon={User} focused={focused} />,
          tabBarLabel: 'Profile',
        }}
      />
    </Tab.Navigator>
  );
}
