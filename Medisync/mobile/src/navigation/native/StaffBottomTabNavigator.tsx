import React, { useMemo } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text, View } from 'react-native';
import { getFocusedRouteNameFromRoute } from '@react-navigation/native';

// Import STAFF screens
import { StaffAppointmentScreen } from '../../screens/STAFF/appointment';
import { StaffMessagesScreen, StaffChatScreen } from '../../screens/STAFF/messages';
import { StaffProfileScreen } from '../../screens/STAFF/profile';
import { StaffQueueScreen } from '../../screens/STAFF/queueing';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

// Tab icon component
function TabIcon({ name, focused }: { name: string; focused: boolean }) {
  return (
    <Text style={{
      fontSize: 20,
      opacity: focused ? 1 : 0.6,
    }}>
      {name}
    </Text>
  );
}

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
    <Stack.Navigator>
      <Stack.Screen
        name="StaffMessagesHome"
        component={StaffMessagesScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="StaffChat"
        component={StaffChatScreen}
        options={{ title: 'Chat' }}
      />
    </Stack.Navigator>
  ), []);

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
        lazy: true,
      }}
    >
      <Tab.Screen 
        name="Appointments" 
        component={StaffAppointmentScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon name="📅" focused={focused} />,
          tabBarLabel: 'Appointments',
        }}
      />
      <Tab.Screen 
        name="Queue" 
        component={StaffQueueScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon name="🎫" focused={focused} />,
          tabBarLabel: 'Queue',
        }}
      />
      <Tab.Screen 
        name="Messages" 
        component={MessagesStack}
        options={({ route }) => {
          const routeName = getFocusedRouteNameFromRoute(route) ?? 'StaffMessagesHome';
          const shouldHide = routeName === 'StaffChat';
          return {
            tabBarIcon: ({ focused }) => <TabIcon name="💬" focused={focused} />,
            tabBarLabel: 'Messages',
            tabBarStyle: shouldHide ? { display: 'none' } as any : tabBarStyle,
          };
        }}
      />
      <Tab.Screen 
        name="Profile" 
        component={StaffProfileScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon name="👤" focused={focused} />,
          tabBarLabel: 'Profile',
        }}
      />
    </Tab.Navigator>
  );
}
