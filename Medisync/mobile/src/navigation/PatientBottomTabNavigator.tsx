import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text, View } from 'react-native';

// Import screens
import PatientDashboard from '../screens/patientscreen/dashboardtab/PatientDashboard';
import QueueScreen from '../screens/patientscreen/queuetab/QueueScreen';
import MessagesScreen from '../screens/patientscreen/messagestab/MessagesScreen';
import AppointmentsScreen from '../screens/patientscreen/appointmentstab/AppointmentsScreen';
import PaymentsScreen from '../screens/patientscreen/paymentstab/PaymentsScreen';
import ProfileScreen from '../screens/sharedprofile/ProfileScreen';

const Tab = createBottomTabNavigator();

// Simple icon component since we're using text icons
const TabIcon = ({ name, focused }: { name: string; focused: boolean }) => (
  <View style={{ alignItems: 'center', justifyContent: 'center' }}>
    <Text style={{ 
      fontSize: 20, 
      color: focused ? '#3498db' : '#7f8c8d',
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

export default function PatientBottomTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#3498db',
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
        component={PatientDashboard}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon name="🏠" focused={focused} />,
          tabBarLabel: 'Dashboard',
        }}
      />
      <Tab.Screen 
        name="Queue" 
        component={QueueScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon name="🎫" focused={focused} />,
          tabBarLabel: 'Queue',
        }}
      />
      <Tab.Screen 
        name="Messages" 
        component={MessagesScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon name="💬" focused={focused} />,
          tabBarLabel: 'Messages',
        }}
      />
      <Tab.Screen 
        name="Appointments" 
        component={AppointmentsScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon name="📅" focused={focused} />,
          tabBarLabel: 'Appointments',
        }}
      />
      <Tab.Screen 
        name="Payments" 
        component={PaymentsScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon name="💳" focused={focused} />,
          tabBarLabel: 'Payments',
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
