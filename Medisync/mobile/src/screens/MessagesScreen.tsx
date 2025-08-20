import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useAuth } from '../context/AuthContext';

interface Message {
  id: string;
  senderId: string;
  senderName: string;
  receiverId: string;
  content: string;
  timestamp: string;
  isRead: boolean;
}

interface Conversation {
  id: string;
  participantId: string;
  participantName: string;
  participantRole: 'DOCTOR' | 'PATIENT';
  lastMessage?: Message;
  unreadCount: number;
}

export default function MessagesScreen() {
  const { user } = useAuth();
  const scrollViewRef = useRef<ScrollView>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchConversations();
  }, []);

  useEffect(() => {
    if (selectedConversation) {
      fetchMessages(selectedConversation.id);
    }
  }, [selectedConversation]);

  const fetchConversations = async () => {
    try {
      // Mock data - replace with actual API call
      const mockConversations: Conversation[] = user?.role === 'DOCTOR' ? [
        {
          id: '1',
          participantId: 'patient1',
          participantName: 'Alice Brown',
          participantRole: 'PATIENT',
          lastMessage: {
            id: '1',
            senderId: 'patient1',
            senderName: 'Alice Brown',
            receiverId: user.id,
            content: 'Thank you for the consultation, Doctor.',
            timestamp: '2024-01-20T14:30:00Z',
            isRead: false,
          },
          unreadCount: 1,
        },
        {
          id: '2',
          participantId: 'patient2',
          participantName: 'Bob Davis',
          participantRole: 'PATIENT',
          lastMessage: {
            id: '2',
            senderId: user.id,
            senderName: user.first_name + ' ' + user.last_name,
            receiverId: 'patient2',
            content: 'Please take the medication as prescribed.',
            timestamp: '2024-01-19T16:45:00Z',
            isRead: true,
          },
          unreadCount: 0,
        },
      ] : [
        {
          id: '1',
          participantId: 'doctor1',
          participantName: 'Dr. John Smith',
          participantRole: 'DOCTOR',
          lastMessage: {
            id: '1',
            senderId: 'doctor1',
            senderName: 'Dr. John Smith',
            receiverId: user?.id || '',
            content: 'Your test results look good. See you next week.',
            timestamp: '2024-01-20T10:15:00Z',
            isRead: false,
          },
          unreadCount: 1,
        },
      ];
      
      setConversations(mockConversations);
    } catch (error) {
      console.error('Error fetching conversations:', error);
      Alert.alert('Error', 'Failed to load conversations');
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (conversationId: string) => {
    try {
      // Mock messages - replace with actual API call
      const mockMessages: Message[] = [
        {
          id: '1',
          senderId: selectedConversation?.participantId || '',
          senderName: selectedConversation?.participantName || '',
          receiverId: user?.id || '',
          content: 'Hello Doctor, I have a question about my medication.',
          timestamp: '2024-01-20T14:00:00Z',
          isRead: true,
        },
        {
          id: '2',
          senderId: user?.id || '',
          senderName: user?.first_name + ' ' + user?.last_name || '',
          receiverId: selectedConversation?.participantId || '',
          content: 'Of course! What would you like to know?',
          timestamp: '2024-01-20T14:05:00Z',
          isRead: true,
        },
        {
          id: '3',
          senderId: selectedConversation?.participantId || '',
          senderName: selectedConversation?.participantName || '',
          receiverId: user?.id || '',
          content: 'Should I take it with food or on an empty stomach?',
          timestamp: '2024-01-20T14:10:00Z',
          isRead: true,
        },
        {
          id: '4',
          senderId: user?.id || '',
          senderName: user?.first_name + ' ' + user?.last_name || '',
          receiverId: selectedConversation?.participantId || '',
          content: 'Take it with food to avoid stomach upset.',
          timestamp: '2024-01-20T14:15:00Z',
          isRead: true,
        },
        {
          id: '5',
          senderId: selectedConversation?.participantId || '',
          senderName: selectedConversation?.participantName || '',
          receiverId: user?.id || '',
          content: 'Thank you for the consultation, Doctor.',
          timestamp: '2024-01-20T14:30:00Z',
          isRead: false,
        },
      ];
      
      setMessages(mockMessages);
      
      // Scroll to bottom after loading messages
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    } catch (error) {
      console.error('Error fetching messages:', error);
      Alert.alert('Error', 'Failed to load messages');
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !selectedConversation) return;

    const message: Message = {
      id: Date.now().toString(),
      senderId: user?.id || '',
      senderName: user?.first_name + ' ' + user?.last_name || '',
      receiverId: selectedConversation.participantId,
      content: newMessage.trim(),
      timestamp: new Date().toISOString(),
      isRead: false,
    };

    setMessages(prev => [...prev, message]);
    setNewMessage('');
    
    // Scroll to bottom after sending message
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  const formatTime = (timestamp: string): string => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (timestamp: string): string => {
    const date = new Date(timestamp);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString();
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Loading messages...</Text>
      </View>
    );
  }

  if (!selectedConversation) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Messages</Text>
          <Text style={styles.headerSubtitle}>Select a conversation</Text>
        </View>

        <ScrollView style={styles.conversationsList}>
          {conversations.map((conversation) => (
            <TouchableOpacity
              key={conversation.id}
              style={styles.conversationItem}
              onPress={() => setSelectedConversation(conversation)}
            >
              <View style={styles.conversationAvatar}>
                <Text style={styles.conversationAvatarText}>
                  {conversation.participantName.split(' ').map(n => n[0]).join('')}
                </Text>
              </View>
              
              <View style={styles.conversationContent}>
                <View style={styles.conversationHeader}>
                  <Text style={styles.conversationName}>{conversation.participantName}</Text>
                  <Text style={styles.conversationTime}>
                    {conversation.lastMessage && formatTime(conversation.lastMessage.timestamp)}
                  </Text>
                </View>
                
                <View style={styles.conversationFooter}>
                  <Text style={styles.lastMessage} numberOfLines={1}>
                    {conversation.lastMessage?.content || 'No messages yet'}
                  </Text>
                  {conversation.unreadCount > 0 && (
                    <View style={styles.unreadBadge}>
                      <Text style={styles.unreadText}>{conversation.unreadCount}</Text>
                    </View>
                  )}
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {conversations.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateIcon}>💬</Text>
            <Text style={styles.emptyStateText}>No conversations yet</Text>
            <Text style={styles.emptyStateSubtext}>
              {user?.role === 'DOCTOR' 
                ? 'Patients will appear here when they message you'
                : 'Start a conversation with your doctor'
              }
            </Text>
          </View>
        )}
      </View>
    );
  }

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Chat Header */}
      <View style={styles.chatHeader}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => setSelectedConversation(null)}
        >
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
        <View style={styles.chatHeaderInfo}>
          <Text style={styles.chatHeaderName}>{selectedConversation.participantName}</Text>
          <Text style={styles.chatHeaderRole}>
            {selectedConversation.participantRole === 'DOCTOR' ? 'Doctor' : 'Patient'}
          </Text>
        </View>
      </View>

      {/* Messages */}
      <ScrollView
        ref={scrollViewRef}
        style={styles.messagesList}
        showsVerticalScrollIndicator={false}
      >
        {messages.map((message, index) => {
          const isOwnMessage = message.senderId === user?.id;
          const showDate = index === 0 || 
            formatDate(message.timestamp) !== formatDate(messages[index - 1].timestamp);
          
          return (
            <View key={message.id}>
              {showDate && (
                <View style={styles.dateSeparator}>
                  <Text style={styles.dateSeparatorText}>{formatDate(message.timestamp)}</Text>
                </View>
              )}
              
              <View style={[
                styles.messageContainer,
                isOwnMessage ? styles.ownMessageContainer : styles.otherMessageContainer
              ]}>
                <View style={[
                  styles.messageBubble,
                  isOwnMessage ? styles.ownMessage : styles.otherMessage
                ]}>
                  <Text style={[
                    styles.messageText,
                    isOwnMessage ? styles.ownMessageText : styles.otherMessageText
                  ]}>
                    {message.content}
                  </Text>
                  <Text style={[
                    styles.messageTime,
                    isOwnMessage ? styles.ownMessageTime : styles.otherMessageTime
                  ]}>
                    {formatTime(message.timestamp)}
                  </Text>
                </View>
              </View>
            </View>
          );
        })}
      </ScrollView>

      {/* Message Input */}
      <View style={styles.messageInputContainer}>
        <TextInput
          style={styles.messageInput}
          placeholder="Type a message..."
          value={newMessage}
          onChangeText={setNewMessage}
          multiline
          maxLength={500}
        />
        <TouchableOpacity 
          style={[styles.sendButton, newMessage.trim() ? styles.sendButtonActive : {}]}
          onPress={sendMessage}
          disabled={!newMessage.trim()}
        >
          <Text style={styles.sendButtonText}>Send</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    backgroundColor: '#3498db',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#e8f4fd',
  },
  chatHeader: {
    backgroundColor: '#3498db',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    marginRight: 16,
    padding: 8,
  },
  backButtonText: {
    fontSize: 24,
    color: '#ffffff',
    fontWeight: 'bold',
  },
  chatHeaderInfo: {
    flex: 1,
  },
  chatHeaderName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  chatHeaderRole: {
    fontSize: 14,
    color: '#e8f4fd',
  },
  conversationsList: {
    flex: 1,
  },
  conversationItem: {
    backgroundColor: '#ffffff',
    padding: 16,
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  conversationAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#3498db',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  conversationAvatarText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  conversationContent: {
    flex: 1,
  },
  conversationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  conversationName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
  },
  conversationTime: {
    fontSize: 12,
    color: '#7f8c8d',
  },
  conversationFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lastMessage: {
    fontSize: 14,
    color: '#7f8c8d',
    flex: 1,
    marginRight: 8,
  },
  unreadBadge: {
    backgroundColor: '#e74c3c',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  unreadText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  messagesList: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  dateSeparator: {
    alignItems: 'center',
    marginVertical: 16,
  },
  dateSeparatorText: {
    fontSize: 12,
    color: '#7f8c8d',
    backgroundColor: '#e9ecef',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  messageContainer: {
    marginVertical: 4,
  },
  ownMessageContainer: {
    alignItems: 'flex-end',
  },
  otherMessageContainer: {
    alignItems: 'flex-start',
  },
  messageBubble: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: 16,
  },
  ownMessage: {
    backgroundColor: '#3498db',
    borderBottomRightRadius: 4,
  },
  otherMessage: {
    backgroundColor: '#ffffff',
    borderBottomLeftRadius: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 20,
    marginBottom: 4,
  },
  ownMessageText: {
    color: '#ffffff',
  },
  otherMessageText: {
    color: '#2c3e50',
  },
  messageTime: {
    fontSize: 11,
  },
  ownMessageTime: {
    color: '#e8f4fd',
    textAlign: 'right',
  },
  otherMessageTime: {
    color: '#7f8c8d',
  },
  messageInputContainer: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderTopWidth: 1,
    borderTopColor: '#e9ecef',
  },
  messageInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#e9ecef',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginRight: 12,
    maxHeight: 100,
    fontSize: 16,
  },
  sendButton: {
    backgroundColor: '#e9ecef',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 20,
  },
  sendButtonActive: {
    backgroundColor: '#3498db',
  },
  sendButtonText: {
    color: '#7f8c8d',
    fontWeight: '600',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyStateIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#7f8c8d',
    textAlign: 'center',
    lineHeight: 20,
  },
  loadingText: {
    textAlign: 'center',
    marginTop: 50,
    fontSize: 16,
    color: '#7f8c8d',
  },
});
