import React from 'react';
import { useWindowDimensions } from 'react-native';
import PatientMessagesScreenDesktop from './PatientMessagesScreenDesktop.web';
import PatientMessagesScreenMobile from './PatientMessagesScreenMobile.web';

export default function PatientMessagesScreen() {
  const { width } = useWindowDimensions();
	const isDesktop = width >= 1200;
	if (isDesktop) return <PatientMessagesScreenDesktop />;
	return <PatientMessagesScreenMobile />;
}

