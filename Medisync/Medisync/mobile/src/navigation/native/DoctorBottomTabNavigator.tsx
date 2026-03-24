import React, { memo } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Home, Ticket, Calendar, Users, MessageCircle } from 'lucide-react-native';
import { TabIcon } from '../shared';
import { useChatContext } from '../../context/ChatContext';
import { useAppointmentBadge } from '../../screens/shared_appointments/hooks/useAppointmentBadge';

// Import screens
import DoctorDashboard from '../../screens/doctorscreen/dashboardtab/DoctorDashboard';
import DoctorQueueScreen from '../../screens/doctorscreen/queuetab/QueueScreen';
import DoctorScheduleScreen from '../../screens/doctorscreen/appointmentsTab/AppointmentsScreen';
import PatientListScreen from '../../screens/doctorscreen/patientstab/PatientListScreen';
import DoctorMessagesScreen from '../../screens/doctorscreen/messagesTab/MessagesScreen';

const Tab = createBottomTabNavigator();

const tabBarStyle = {
  backgroundColor: '#ffffff',
  borderTopWidth: 1,
  borderTopColor: '#e9ecef',
  paddingBottom: 8,
  paddingTop: 8,
  height: 70,
};

export default function DoctorBottomTabNavigator() {
  const { totalUnreadCount } = useChatContext();
  const approvedCount = useAppointmentBadge();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#3b82f6',
        tabBarInactiveTintColor: '#94a3b8',
        tabBarStyle,
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
          marginTop: 4,
        },
        tabBarHideOnKeyboard: false,
        lazy: false, // Disable lazy loading for instant navigation
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DoctorDashboard}
        options={{
          tabBarIcon: ({ focused }: { focused: boolean }) => (
            <TabIcon icon={Home} focused={focused} color="#3b82f6" inactiveColor="#94a3b8" />
          ),
          tabBarLabel: 'Dashboard',
        }}
      />
      <Tab.Screen
        name="Queue"
        component={DoctorQueueScreen}
        options={{
          tabBarIcon: ({ focused }: { focused: boolean }) => (
            <TabIcon icon={Ticket} focused={focused} color="#3b82f6" inactiveColor="#94a3b8" />
          ),
          tabBarLabel: 'Queue',
        }}
      />
      <Tab.Screen
        name="Appointments"
        component={DoctorScheduleScreen}
        options={{
          tabBarIcon: ({ focused }: { focused: boolean }) => (
            <TabIcon icon={Calendar} focused={focused} color="#3b82f6" inactiveColor="#94a3b8" />
          ),
          tabBarLabel: 'Appointments',
          tabBarBadge: approvedCount > 0 ? approvedCount : undefined,
          tabBarBadgeStyle: {
            backgroundColor: '#ef4444',
            color: 'white',
            fontSize: 10,
            fontWeight: 'bold',
          }
        }}
      />
      <Tab.Screen
        name="Patients"
        component={PatientListScreen}
        options={{
          tabBarIcon: ({ focused }: { focused: boolean }) => (
            <TabIcon icon={Users} focused={focused} color="#3b82f6" inactiveColor="#94a3b8" />
          ),
          tabBarLabel: 'Patients',
        }}
      />
      <Tab.Screen
        name="Messages"
        component={DoctorMessagesScreen}
        options={{
          tabBarIcon: ({ focused }: { focused: boolean }) => (
            <TabIcon icon={MessageCircle} focused={focused} color="#3b82f6" inactiveColor="#94a3b8" />
          ),
          tabBarLabel: 'Messages',
          tabBarBadge: totalUnreadCount > 0 ? totalUnreadCount : undefined,
          tabBarBadgeStyle: {
            backgroundColor: '#ef4444',
            color: 'white',
            fontSize: 10,
            fontWeight: 'bold',
          }
        }}
      />
    </Tab.Navigator>
  );
}


