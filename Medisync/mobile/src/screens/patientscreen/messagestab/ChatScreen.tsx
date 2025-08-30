import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useAuth } from '../../../context/AuthContext';
import MobileChatLayout from '../sharedUI/chatscreen/mobileUI/MobileChatLayout';
import { useChatLogic } from '../sharedlogic/chats/useChatLogic';
import type { DoctorSummary } from '../sharedUI/messages/mobileUI/types';

export default function ChatScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { user } = useAuth();
  
  // Get doctor data from navigation params
  const { doctor } = route.params as { doctor: DoctorSummary };
  
  const {
    selectedDoctor,
    messages,
    newMessage,
    loading,
    isTyping,
    messagesEndRef,
    setNewMessage,
    sendMessage,
    handleTyping,
    goBack,
    formatTime,
    getInitials,
  } = useChatLogic(doctor);

  // If no doctor is selected, show a message
  if (!doctor) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.backButton} onPress={() => navigation.goBack()}>
            ← Back
          </Text>
          <Text style={styles.title}>Chat</Text>
        </View>
        <View style={styles.content}>
          <Text style={styles.placeholder}>No doctor selected</Text>
        </View>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3b82f6" />
        <Text style={styles.loadingText}>Loading chat...</Text>
      </View>
    );
  }

  return (
    <MobileChatLayout
      userId={user?.id}
      doctor={doctor}
      messages={messages.map(m => {
        // Safe date parsing to prevent "Date value out of bounds" error
        let timestamp: Date;
        try {
          timestamp = new Date(m.timestamp);
          // Check if date is valid
          if (isNaN(timestamp.getTime())) {
            timestamp = new Date(); // Fallback to current date
          }
        } catch (error) {
          console.warn('Invalid timestamp:', m.timestamp, error);
          timestamp = new Date(); // Fallback to current date
        }
        
        return {
          id: m.id,
          text: m.content,
          senderId: m.sender_id,
          senderName: '',
          timestamp,
          isRead: m.is_read
        };
      })}
      newMessage={newMessage}
      isTyping={isTyping}
      onBack={() => navigation.goBack()}
      onChangeMessage={setNewMessage}
      onSend={sendMessage}
      onTyping={handleTyping}
      formatTimestamp={(d: Date) => {
        try {
          return formatTime(d.toISOString());
        } catch (error) {
          console.warn('Error formatting timestamp:', error);
          return 'Now';
        }
      }}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    backgroundColor: '#ffffff',
  },
  backButton: {
    fontSize: 16,
    color: '#3b82f6',
    marginRight: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  placeholder: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
  },
});

