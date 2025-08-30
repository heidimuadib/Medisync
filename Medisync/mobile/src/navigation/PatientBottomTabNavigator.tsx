import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text, View } from 'react-native';

// Import screens
import PatientDashboard from '../screens/patientscreen/dashboardtab/PatientDashboard';
import QueueScreen from '../screens/patientscreen/queuetab/QueueScreen';
import MessagesScreen from '../screens/patientscreen/messagestab/MessagesScreen';
import AppointmentsScreen from '../screens/patientscreen/appointmentstab/AppointmentsScreen';
import PaymentsScreen from '../screens/patientscreen/paymentstab/PaymentsScreen';

const Tab = createBottomTabNavigator();

// Enhanced icon component with better styling
const TabIcon = ({ name, focused }: { name: string; focused: boolean }) => (
  <View style={{ 
    alignItems: 'center', 
    justifyContent: 'center',
    paddingVertical: 2
  }}>
    <Text style={{ 
      fontSize: 20, 
      color: focused ? '#3b82f6' : '#64748b',
      marginBottom: 2,
      opacity: focused ? 1 : 0.7
    }}>
      {name}
    </Text>
  </View>
);

const tabBarStyle = {
  backgroundColor: '#ffffff',
  borderTopWidth: 1,
  borderTopColor: '#e2e8f0',
  paddingBottom: 16,
  paddingTop: 12,
  height: 85,
  shadowColor: '#000',
  shadowOffset: { width: 0, height: -2 },
  shadowOpacity: 0.1,
  shadowRadius: 3,
  elevation: 8,
};

export default function PatientBottomTabNavigator() {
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
    </Tab.Navigator>
  );
}
