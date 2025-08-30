import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text, View } from 'react-native';

// Import screens
import DoctorDashboard from '../screens/doctorscreen/dashboardtab/DoctorDashboard';
import DoctorScheduleScreen from '../screens/doctorscreen/appointmentsTab/AppointmentsScreen';
import DoctorMessagesScreen from '../screens/doctorscreen/messagesTab/MessagesScreen';
import PatientListScreen from '../screens/doctorscreen/patientstab/PatientListScreen';
import DoctorQueueScreen from '../screens/doctorscreen/queuetab/QueueScreen';
import ProfileScreen from '../screens/sharedprofile/ProfileScreen';

const Tab = createBottomTabNavigator();

// Simple icon component since we're using text icons
const TabIcon = ({ name, focused }: { name: string; focused: boolean }) => (
  <View style={{ alignItems: 'center', justifyContent: 'center' }}>
    <Text style={{ 
      fontSize: 20, 
      color: focused ? '#27ae60' : '#7f8c8d',
      marginBottom: 2
    }}>
      {name}
    </Text>
  </View>
);

const tabBarStyle = {
  backgroundColor: '#ffffff',
  borderTopWidth: 1,
  borderTopColor: '#e9ecef',
  paddingBottom: 8,
  paddingTop: 8,
  height: 70,
};

export default function DoctorBottomTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#27ae60',
        tabBarInactiveTintColor: '#7f8c8d',
        tabBarStyle,
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
          marginTop: 4,
        },
      }}
    >
      <Tab.Screen 
        name="Dashboard" 
        component={DoctorDashboard}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon name="🏠" focused={focused} />,
          tabBarLabel: 'Dashboard',
        }}
      />
      <Tab.Screen 
        name="Queue" 
        component={DoctorQueueScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon name="🎫" focused={focused} />,
          tabBarLabel: 'Queue',
        }}
      />
      <Tab.Screen 
        name="Appointments" 
        component={DoctorScheduleScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon name="📅" focused={focused} />,
          tabBarLabel: 'Appointments',
        }}
      />
      <Tab.Screen 
        name="Patients" 
        component={PatientListScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon name="👨‍⚕️👩‍⚕️" focused={focused} />,
          tabBarLabel: 'Patients',
        }}
      />
      <Tab.Screen 
        name="Messages" 
        component={DoctorMessagesScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon name="💬" focused={focused} />,
          tabBarLabel: 'Messages',
        }}
      />
      <Tab.Screen 
        name="Profile" 
        component={ProfileScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon name="👤" focused={focused} />,
          tabBarLabel: 'Profile',
        }}
      />
    </Tab.Navigator>
  );
}
