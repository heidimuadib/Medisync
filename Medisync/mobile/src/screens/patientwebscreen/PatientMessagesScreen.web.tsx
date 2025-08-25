import React from 'react';
import { useWindowDimensions } from 'react-native';
import { useAuth } from '../../context/AuthContext.web';
import { usePatientMessagesData, Doctor } from './shared/PatientMessagesShared';
import { usePatientWebNav } from '../../navigation/PatientWebNavContext';
import PatientMessagesScreenDesktop from './PatientMessagesScreenDesktop';
import PatientMessagesScreenMobile from './PatientMessagesScreenMobile';

export default function PatientMessagesScreen() {
    // All logic moved here - no more separate hook file needed!
    const { user } = useAuth();
    const { setActiveScreen, setSelectedDoctor } = usePatientWebNav();
    const messageData = usePatientMessagesData();

    // Define the click handler logic here, once.
    const goToChat = (doctor: Doctor) => {
        setSelectedDoctor(doctor);
        setActiveScreen('chat');
        if (messageData.handleDoctorPress) {
            messageData.handleDoctorPress(doctor);
        }
    };

    // Combine all the logic props
    const logicProps = {
        user,
        goToChat,
        ...messageData, // Spreads loading, searchQuery, setSearchQuery, filteredDoctors, etc.
    };
    
    // Check the screen size
    const { width } = useWindowDimensions();
    const isDesktop = width >= 1200;

    // Render the correct UI component and pass the logic down as props
    if (isDesktop) {
        return <PatientMessagesScreenDesktop {...logicProps} />;
    }
    
    return <PatientMessagesScreenMobile {...logicProps} />;
}

