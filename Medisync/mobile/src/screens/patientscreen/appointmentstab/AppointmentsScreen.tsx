import React from 'react';
import DesktopAppointmentsLayout from '../sharedUI/appointments/desktopUI/DesktopAppointmentsLayout';
import MobileAppointmentsLayout from '../sharedUI/appointments/mobileUI/MobileAppointmentsLayout';
import { useAppointmentLogic } from '../sharedlogic/appointments/useAppointmentLogic';
import { useWindowDimensions, Platform } from 'react-native';

export default function AppointmentsScreen() {
  const { width } = useWindowDimensions();
  const isMobile = Platform.OS !== 'web' || width < 768;
  const logic = useAppointmentLogic();
  return isMobile ? <MobileAppointmentsLayout {...logic} /> : <DesktopAppointmentsLayout {...logic} />;
}

