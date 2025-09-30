import React from 'react';
import { View, StyleSheet } from 'react-native';
import HeaderBar from './HeaderBar';
import SearchBar from './SearchBar';
import PatientsCarousel from './PatientsCarousel';
import ContactsCarousel from '../../../../sharedUI/messages/ContactsCarousel';
import ConversationList from './ConversationList';
import type { Patient } from '../../../sharedLogic/messages/useDoctorMessagesData';

type Props = {
  loading: boolean;
  userInitials?: string;
  userProfilePictureUrl?: string;
  searchQuery: string;
  onSearchChange: (text: string) => void;
  patients: Patient[];
  onSelectPatient: (p: Patient) => void;
  getInitials: (firstName: string, lastName: string) => string;
  formatTime: (ts?: string) => string;
};

export default function MobileDoctorMessagesLayout({ userInitials, userProfilePictureUrl, searchQuery, onSearchChange, patients, onSelectPatient, getInitials, formatTime }: Props) {
  return (
    <View style={styles.container}>
      <HeaderBar title="Patient Messages" userInitials={userInitials} userProfilePictureUrl={userProfilePictureUrl} />
      <SearchBar value={searchQuery} onChange={onSearchChange} />
      <ContactsCarousel contacts={patients as any} onSelect={onSelectPatient as any} getInitials={getInitials} title="All Contacts" />
      <ConversationList patients={patients} onSelect={onSelectPatient} getInitials={getInitials} formatTime={formatTime} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
});

