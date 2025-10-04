import React, { useMemo } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';

// Import screens
import PatientDashboard from '../../screens/patientscreen/dashboardtab/PatientDashboard';
import QueueScreen from '../../screens/patientscreen/queuetab/QueueScreen';
import MessagesScreen from '../../screens/patientscreen/messagestab/MessagesScreen';
import AppointmentsScreenBase from '../../screens/patientscreen/appointmentstab/AppointmentsScreenBase';
import { BookingFlow } from '../../screens/shared_appointments';
import { DoctorDetails } from '../../screens/shared_appointments';
import PaymentsScreen from '../../screens/patientscreen/paymentstab/PaymentsScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

// Inline booking component to replace BookingScreen
const PatientBookingScreen = () => {
  const navigation = useNavigation();
  return (
    <View style={{ flex: 1, backgroundColor: '#F9FAFB' }}>
      <BookingFlow
        onViewDoctor={(d) => navigation.navigate('DoctorDetails' as any, { doctorId: d.id, doctor: d } as any)}
        onSuccess={() => {
          // Close booking and return to appointments list; it will refresh on focus
          (navigation as any).goBack();
        }}
      />
    </View>
  );
};

// Enhanced icon component with better styling
const TabIcon = React.memo(({ name, focused }: { name: string; focused: boolean }) => (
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
));

const tabBarStyle = {
  backgroundColor: '#ffffff',
  borderTopWidth: 1,
  borderTopColor: '#e2e8f0',
  paddingBottom: 16,
  paddingTop: 12,
  height: 85,
  // boxShadow for web compatibility
  boxShadow: '0px -2px 6px rgba(0,0,0,0.1)',
  elevation: 8,
};

export default function PatientBottomTabNavigator() {
  const AppointmentsStack = useMemo(() => () => (
    <Stack.Navigator>
      <Stack.Screen
        name="AppointmentsHome"
        component={AppointmentsScreenBase}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="PatientBooking"
        component={PatientBookingScreen}
        options={{ title: 'Book Appointment' }}
      />
      <Stack.Screen
        name="DoctorDetails"
        component={DoctorDetails}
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
        component={AppointmentsStack}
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


