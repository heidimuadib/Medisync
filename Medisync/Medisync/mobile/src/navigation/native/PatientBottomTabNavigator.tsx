import React, { useMemo, useRef, useEffect, useState } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { View, Modal } from 'react-native';
import { Home, Ticket, MessageCircle, Calendar, User } from 'lucide-react-native';
import { TabIcon } from '../shared';
import { useChatContext } from '../../context/ChatContext';

// Import screens
import PatientDashboard from '../../screens/patientscreen/dashboardtab/PatientDashboard';
import QueueScreen from '../../screens/patientscreen/queuetab/QueueScreen';
import MessagesScreen from '../../screens/patientscreen/messagestab/MessagesScreen';
import AppointmentsScreenBase from '../../screens/patientscreen/appointmentstab/AppointmentsScreenBase';
import { BookingFlow } from '../../screens/shared_appointments';
import DoctorProfile from '../../screens/shared_appointments/ui/patient/DoctorProfile';
import ProfileScreen from '../../screens/sharedprofile/ProfileScreen';
import { Doctor } from '../../screens/shared_appointments/types';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

// Inline booking component to replace BookingScreen
type PatientBookingScreenProps = {
  route?: {
    params?: {
      onBookingSuccess?: () => void;
      selectedPatient?: any;
      initialDoctor?: Doctor;
      fromDashboard?: boolean;
    };
  };
};

const PatientProfileTab = () => <ProfileScreen />;

const PatientBookingScreen = ({ route }: PatientBookingScreenProps) => {
  const navigation = useNavigation();
  const onBookingSuccess = route?.params?.onBookingSuccess;
  const selectedPatient = route?.params?.selectedPatient;
  const initialDoctor = route?.params?.initialDoctor;
  const fromDashboard = route?.params?.fromDashboard;

  const [viewingDoctor, setViewingDoctor] = useState<any>(null);

  // Ref-based API for native back coordination
  interface StepRef {
    getCurrentStep: () => string;
    goBackStep: () => void;
  }
  const stepRef = useRef<StepRef>({ getCurrentStep: () => 'doctor', goBackStep: () => { } });
  useEffect(() => {
    let preventBack = true;

    const unsubscribe = navigation.addListener('beforeRemove', (e: any) => {
      // If we started with initialDoctor, our first step is 'datetime', so we should allow back on 'datetime'
      // if we want to go back to the previous screen.
      // But the BookingFlow logic might handle 'back' to go to 'doctor' step if the user wants to change doctor?
      // useBookingStepper's back() goes to previous step.
      // If currentStep is 'doctor' (or first step), allow back.
      const currentStep = stepRef.current.getCurrentStep();
      if (currentStep !== 'doctor' && (!initialDoctor || currentStep !== 'datetime')) {
        e.preventDefault();
        stepRef.current.goBackStep();
      } else if (fromDashboard && preventBack && e.data.action.type === 'GO_BACK') {
        e.preventDefault();
        preventBack = false;
        // Instantly switch tab to Dashboard
        navigation.navigate('Dashboard' as never);
        // Dispatch the pop silently in the background after tab switch
        setTimeout(() => {
          navigation.dispatch(e.data.action);
        }, 100);
      }
    });
    return unsubscribe;
  }, [navigation, initialDoctor, fromDashboard]);

  return (
    <View style={{ flex: 1, backgroundColor: '#F9FAFB' }}>
      <BookingFlow
        setNativeBackHelper={(api) => { stepRef.current = api; }}
        onViewDoctor={setViewingDoctor}
        onBack={() => {
          if (fromDashboard) {
            // Instantly switch to Dashboard
            navigation.navigate('Dashboard' as never);
            // Silently pop in background so the stack is clean
            setTimeout(() => {
              if (navigation.canGoBack()) {
                 navigation.goBack();
              }
            }, 100);
          } else {
            navigation.goBack();
          }
        }} // ONLY called for first step
        onSuccess={() => {
          if (typeof onBookingSuccess === 'function') {
            onBookingSuccess();
          }
          // Explicitly navigate to AppointmentsHome to ensure we're on the main screen
          navigation.navigate('AppointmentsHome');
        }}
        selectedPatient={selectedPatient}
        initialDoctor={initialDoctor}
      />
      {viewingDoctor && (
        <Modal
          visible={!!viewingDoctor}
          onRequestClose={() => setViewingDoctor(null)}
          animationType="slide"
          transparent={false}
        >
          <DoctorProfile
            doctor={viewingDoctor}
            onBook={() => {
              // Optionally handle booking from here - or just close modal
              setViewingDoctor(null);
            }}
            onClose={() => setViewingDoctor(null)}
          />
        </Modal>
      )}
    </View>
  );
};

const tabBarStyle = {
  backgroundColor: '#ffffff',
  borderTopWidth: 1,
  borderTopColor: '#e2e8f0',
  paddingBottom: 10,
  paddingTop: 8,
  height: 64,
  // boxShadow for web compatibility
  boxShadow: '0px -2px 6px rgba(0,0,0,0.1)',
  elevation: 8,
};

export default function PatientBottomTabNavigator() {
  const { totalUnreadCount } = useChatContext();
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
        tabBarHideOnKeyboard: true,
        lazy: false, // Disable lazy loading for instant navigation
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={PatientDashboard}
        options={{
          tabBarIcon: ({ focused }: { focused: boolean }) => <TabIcon icon={Home} focused={focused} />,
          tabBarLabel: 'Dashboard',
        }}
      />
      <Tab.Screen
        name="Queue"
        component={QueueScreen}
        options={{
          tabBarIcon: ({ focused }: { focused: boolean }) => <TabIcon icon={Ticket} focused={focused} />,
          tabBarLabel: 'Queue',
        }}
      />
      <Tab.Screen
        name="Messages"
        component={MessagesScreen}
        options={{
          tabBarIcon: ({ focused }: { focused: boolean }) => <TabIcon icon={MessageCircle} focused={focused} />,
          tabBarLabel: 'Messages',
          tabBarBadge: totalUnreadCount > 0 ? totalUnreadCount : undefined,
          tabBarBadgeStyle: {
            backgroundColor: '#3b82f6',
            color: 'white',
            fontSize: 10,
            fontWeight: 'bold',
          }
        }}
      />
      <Tab.Screen
        name="Appointments"
        component={AppointmentsStack}
        options={{
          tabBarIcon: ({ focused }: { focused: boolean }) => (
            <TabIcon icon={Calendar} focused={focused} />
          ),
          tabBarLabel: 'Appointments',
        }}
      />
      <Tab.Screen
        name="Profile"
        component={PatientProfileTab}
        options={{
          tabBarIcon: ({ focused }: { focused: boolean }) => <TabIcon icon={User} focused={focused} />,
          tabBarLabel: 'Profile',
        }}
      />
    </Tab.Navigator>
  );
}


