import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../../context/AuthContext';
import MobileMessagesLayout from '../sharedUI/messages/mobileUI/MobileMessagesLayout';
import { usePatientMessagesData, getInitials, formatLastMessageTime } from '../sharedlogic/messages/PatientMessagesShared';
import type { DoctorSummary } from '../sharedUI/messages/mobileUI/types';

export default function MessagesScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const { loading, searchQuery, setSearchQuery, filteredDoctors, filteredConversations } = usePatientMessagesData();

  const handleSelectDoctor = (doctor: DoctorSummary) => {
    // Navigate to chat screen with selected doctor
    (navigation as any).navigate('Chat', { doctor });
  };

  const formatTimeAgo = (timestamp: string) => {
    return formatLastMessageTime(timestamp);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3b82f6" />
        <Text style={styles.loadingText}>Loading messages...</Text>
      </View>
    );
  }

  return (
    <MobileMessagesLayout
      userName={`${user?.first_name || ''} ${user?.last_name || ''}`.trim()}
      initials={getInitials(user?.first_name || '', user?.last_name || '')}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      doctors={filteredDoctors as DoctorSummary[]}
      conversations={filteredConversations as DoctorSummary[]}
      onSelectDoctor={handleSelectDoctor}
      formatTimeAgo={formatTimeAgo}
    />
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6b7280',
  },
});

