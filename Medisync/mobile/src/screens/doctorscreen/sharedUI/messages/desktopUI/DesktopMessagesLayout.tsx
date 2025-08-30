import React from 'react';
import { View, StyleSheet } from 'react-native';
import DesktopHeader from './DesktopHeader';
import DesktopSearchBar from './DesktopSearchBar';
import DesktopPatientsList from './DesktopPatientsList';
import type { Patient } from '../../../sharedLogic/messages/useDoctorMessagesData';

type Props = {
  searchQuery: string;
  onSearchChange: (text: string) => void;
  patients: Patient[];
  selectedId?: string | null;
  onSelectPatient: (p: Patient) => void;
};

export default function DesktopMessagesLayout({ searchQuery, onSearchChange, patients, selectedId, onSelectPatient }: Props) {
  return (
    <View style={styles.container}>
      <DesktopHeader title="Messages" subtitle="Chat with your patients" />
      <View style={styles.content}>
        <DesktopSearchBar value={searchQuery} onChange={onSearchChange} />
        <DesktopPatientsList patients={patients} selectedId={selectedId || null} onSelect={onSelectPatient} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 24 },
  content: { flex: 1 },
});


