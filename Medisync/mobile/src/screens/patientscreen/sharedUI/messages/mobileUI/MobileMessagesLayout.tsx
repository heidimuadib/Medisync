import React from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import HeaderBar from './HeaderBar';
import SearchBar from './SearchBar';
import DoctorCarousel from './DoctorCarousel';
import ContactsCarousel from '../../../../sharedUI/messages/ContactsCarousel';
import ConversationList from './ConversationList';
import type { DoctorSummary, FormatTimeAgo } from './types';

type Props = {
  userName?: string;
  initials?: string;
  searchQuery: string;
  onSearchChange: (text: string) => void;
  doctors: DoctorSummary[];
  conversations: DoctorSummary[];
  onSelectDoctor: (doctor: DoctorSummary) => void;
  formatTimeAgo: FormatTimeAgo;
};

export default function MobileMessagesLayout({ userName, initials, searchQuery, onSearchChange, doctors, conversations, onSelectDoctor, formatTimeAgo }: Props) {
  return (
    <View style={styles.container}>
      <HeaderBar title="Messages" userInitials={initials} />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <SearchBar value={searchQuery} onChange={onSearchChange} />
        <ContactsCarousel contacts={doctors as any} onSelect={onSelectDoctor as any} getInitials={(f,l)=>`${(f||'').charAt(0)}${(l||'').charAt(0)}`.toUpperCase()} title="All Contacts" />
        <ConversationList conversations={conversations} onSelect={onSelectDoctor} formatTimeAgo={formatTimeAgo} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  scrollContent: { paddingBottom: 24 },
});
