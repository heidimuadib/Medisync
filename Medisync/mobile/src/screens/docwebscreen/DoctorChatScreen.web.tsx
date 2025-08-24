import React, { useState, useEffect } from 'react';
import DoctorChatScreenDesktop from './DoctorChatScreenDesktop.web';
import DoctorChatScreenMobile from './DoctorChatScreenMobile.web';

interface DoctorChatScreenProps {
  selectedPatient?: any;
  onBackToMessages?: () => void;
}

export default function DoctorChatScreen({ selectedPatient, onBackToMessages }: DoctorChatScreenProps) {
	const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
		const handleResize = () => setIsMobile(typeof window !== 'undefined' && window.innerWidth < 768);
		handleResize();
		if (typeof window !== 'undefined') {
			window.addEventListener('resize', handleResize);
			return () => window.removeEventListener('resize', handleResize);
		}
  }, []);

	return isMobile ? 
		<DoctorChatScreenMobile selectedPatient={selectedPatient} onBackToMessages={onBackToMessages} /> : 
		<DoctorChatScreenDesktop selectedPatient={selectedPatient} onBackToMessages={onBackToMessages} />;
}
