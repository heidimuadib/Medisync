import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  FlatList,
  ActivityIndicator,
  Animated,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import * as SecureStore from 'expo-secure-store';
import io from 'socket.io-client';
import axios from 'axios';
import Constants from 'expo-constants';

// Use the same API configuration as AuthContext for consistency
const expoHost = Constants?.expoConfig?.hostUri?.split(':')[0];
const API_BASE_URL = (expoHost
  ? `http://${expoHost}:3001/api`
  : Platform.select({
      android: 'http://10.0.2.2:3001/api',
      ios: 'http://localhost:3001/api',
      default: 'http://localhost:3001/api',
    })) as string;

const SOCKET_URL = API_BASE_URL.replace('/api', '');

interface Patient {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  lastMessage?: string;
  lastMessageTime?: string;
  unreadCount: number;
}

interface Message {
  id: string;
  senderId: string;
  senderName: string;
  receiverId: string;
  content: string;
  timestamp: string;
  isRead: boolean;
  status: 'sending' | 'sent' | 'delivered' | 'read' | 'failed';
}

export default function DoctorChatScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  
  // Debug logging
  console.log('DoctorChatScreen - User data:', user);
  
  const scrollViewRef = useRef<FlatList>(null);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [patientsLoading, setPatientsLoading] = useState(true);
  const [socket, setSocket] = useState<any>(null);
  const [isTyping, setIsTyping] = useState(false);
  const [typingTimeout, setTypingTimeout] = useState<NodeJS.Timeout | null>(null);
  
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  // Check if user is a doctor
  useEffect(() => {
    if (user && user.role !== 'DOCTOR') {
      Alert.alert('Access Denied', 'Only doctors can access this screen');
      navigation.goBack();
    }
  }, [user, navigation]);

  // Fetch patients with conversations
  const fetchPatients = async () => {
    try {
      setPatientsLoading(true);
      const token = await SecureStore.getItemAsync('access_token');
      
      if (!token) {
        throw new Error('No authentication token');
      }

      const response = await axios.get(`${API_BASE_URL}/users/patients/conversations`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      console.log('Patients response:', response.data);
      
      if (response.data && Array.isArray(response.data)) {
        setPatients(response.data);
      } else {
        setPatients([]);
      }
    } catch (error) {
      console.error('Error fetching patients:', error);
      setPatients([]);
    } finally {
      setPatientsLoading(false);
    }
  };

  // Fetch messages for selected patient
  const fetchMessages = async (patientId: string) => {
    try {
      setLoading(true);
      const token = await SecureStore.getItemAsync('access_token');
      
      if (!token) {
        throw new Error('No authentication token');
      }

      const response = await axios.get(`${API_BASE_URL}/chat/messages/${patientId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      console.log('Messages response:', response.data);
      
      if (response.data && Array.isArray(response.data)) {
        const apiMessages: Message[] = response.data.map((msg: any) => ({
          id: msg.id,
          senderId: msg.sender_id,
          senderName: msg.sender_id === user?.id ? `${user?.first_name || ''} ${user?.last_name || ''}` : `${selectedPatient?.first_name || ''} ${selectedPatient?.last_name || ''}`,
          receiverId: msg.receiver_id,
          content: msg.content,
          timestamp: msg.created_at,
          isRead: msg.is_read || false,
          status: 'read',
        }));
        
        setMessages(apiMessages);
      } else {
        setMessages([]);
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
      setMessages([]);
    } finally {
      setLoading(false);
    }
  };

  // Socket.IO setup
  useEffect(() => {
    if (!user) return;

    const setupSocket = async () => {
      try {
        const token = await SecureStore.getItemAsync('access_token');
        if (!token) {
          console.log('No access token found');
          return;
        }

        console.log('Setting up socket connection to:', SOCKET_URL);
        const newSocket = io(SOCKET_URL, {
          auth: { token },
        });

        newSocket.on('connect', () => {
          console.log('Connected to socket.io from DoctorChatScreen');
          // Animate in on connection
          Animated.parallel([
            Animated.timing(fadeAnim, {
              toValue: 1,
              duration: 500,
              useNativeDriver: true,
            }),
            Animated.timing(slideAnim, {
              toValue: 0,
              duration: 500,
              useNativeDriver: true,
            }),
          ]).start();
        });

        newSocket.on('connect_error', (error) => {
          console.error('Socket connection error:', error);
        });

        newSocket.on('error', (error) => {
          console.error('Socket error:', error);
        });

        setSocket(newSocket);
      } catch (error) {
        console.error('Error setting up socket:', error);
      }
    };

    setupSocket();

    return () => {
      if (socket) {
        console.log('Cleaning up socket connection');
        socket.disconnect();
      }
    };
  }, [user]);

  // Fetch patients on mount
  useEffect(() => {
    fetchPatients();
  }, []);

  // Socket event handlers for selected patient
  useEffect(() => {
    if (!socket || !selectedPatient) return;

    const roomId = `chat_${user?.id}_${selectedPatient.id}`;
    
    // Join chat room
    socket.emit('chat:join', { roomId });

    // Listen for new messages
    socket.on('chat:message', (receivedMessage: any) => {
      console.log('Received message:', receivedMessage);
      
      if ((receivedMessage.senderId === selectedPatient.id && receivedMessage.receiverId === user?.id) ||
          (receivedMessage.senderId === user?.id && receivedMessage.receiverId === selectedPatient.id)) {
        
        setMessages((prevMessages) => {
          // Replace optimistic message if it's our own
          if (receivedMessage.senderId === user?.id) {
            return prevMessages.map(msg => 
              msg.id.startsWith('temp_') && msg.senderId === user?.id && msg.content === receivedMessage.messageText
                ? {
                    id: receivedMessage.id,
                    senderId: receivedMessage.senderId,
                    senderName: `${user?.first_name || ''} ${user?.last_name || ''}`,
                    receiverId: receivedMessage.receiverId,
                    content: receivedMessage.messageText,
                    timestamp: receivedMessage.sent_at,
                    isRead: false,
                    status: 'delivered',
                  }
                : msg
            );
          }
          
          // Add new message from patient
          const messageExists = prevMessages.some(msg => msg.id === receivedMessage.id);
          if (messageExists) return prevMessages;
          
          const newMsg: Message = {
            id: receivedMessage.id,
            senderId: receivedMessage.senderId,
            senderName: receivedMessage.senderId === user?.id ? `${user?.first_name || ''} ${user?.last_name || ''}` : `${selectedPatient?.first_name || ''} ${selectedPatient?.last_name || ''}`,
            receiverId: receivedMessage.receiverId,
            content: receivedMessage.messageText,
            timestamp: receivedMessage.sent_at,
            isRead: false,
            status: 'delivered',
          };
          
          return [...prevMessages, newMsg];
        });

        // Mark as read if we're the receiver
        if (receivedMessage.senderId !== user?.id) {
          socket.emit('chat:read', { 
            messageId: receivedMessage.id,
            roomId: `chat_${user?.id}_${selectedPatient.id}`
          });
        }
      }
    });

    // Typing indicators
    socket.on('typing:start', (data: any) => {
      if (data.senderId === selectedPatient.id) {
        setIsTyping(true);
      }
    });

    socket.on('typing:stop', (data: any) => {
      if (data.senderId === selectedPatient.id) {
        setIsTyping(false);
      }
    });

    return () => {
      socket.emit('chat:leave', { roomId });
      socket.off('chat:message');
      socket.off('typing:start');
      socket.off('typing:stop');
    };
  }, [socket, selectedPatient, user]);

  // Typing indicator
  useEffect(() => {
    if (typingTimeout) {
      clearTimeout(typingTimeout);
    }

    if (newMessage.trim() && selectedPatient) {
      socket?.emit('typing:start', { 
        receiverId: selectedPatient.id,
        roomId: `chat_${user?.id}_${selectedPatient.id}`
      });

      const timeout = setTimeout(() => {
        socket?.emit('typing:stop', { 
          receiverId: selectedPatient.id,
          roomId: `chat_${user?.id}_${selectedPatient.id}`
        });
      }, 1000);

      setTypingTimeout(timeout);
    } else if (selectedPatient) {
      socket?.emit('typing:stop', { 
        receiverId: selectedPatient.id,
        roomId: `chat_${user?.id}_${selectedPatient.id}`
      });
    }

    return () => {
      if (typingTimeout) {
        clearTimeout(typingTimeout);
      }
    };
  }, [newMessage, selectedPatient, socket, user]);

  const sendMessage = useCallback(async () => {
    if (!newMessage.trim() || !selectedPatient || !socket || !user) return;

    const messageToSend = {
      roomId: `chat_${user.id}_${selectedPatient.id}`,
      receiverId: selectedPatient.id,
      messageText: newMessage.trim(),
    };

    // Create optimistic message
    const optimisticMessage: Message = {
      id: `temp_${Date.now()}`,
      senderId: user.id,
      senderName: `${user.first_name || ''} ${user.last_name || ''}`,
      receiverId: selectedPatient.id,
      content: newMessage.trim(),
      timestamp: new Date().toISOString(),
      isRead: false,
      status: 'sending',
    };

    // Add optimistic message immediately
    setMessages((prev) => [...prev, optimisticMessage]);
    
    // Clear input
    setNewMessage('');
    
    // Send via socket
    socket.emit('chat:message', messageToSend);
    
    // Add timeout for failed messages
    setTimeout(() => {
      setMessages((prev) => prev.map(msg => 
        msg.id === optimisticMessage.id ? { ...msg, status: 'failed' } : msg
      ));
    }, 10000);
  }, [newMessage, selectedPatient, socket, user]);

  const handlePatientSelect = (patient: Patient) => {
    setSelectedPatient(patient);
    setMessages([]);
    fetchMessages(patient.id);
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

  const getInitials = (name: string): string => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'sending':
        return <ActivityIndicator size="small" color="#94a3b8" />;
      case 'sent':
        return <Text style={styles.statusIcon}>✓</Text>;
      case 'delivered':
        return <Text style={styles.statusIcon}>✓✓</Text>;
      case 'read':
        return <Text style={[styles.statusIcon, styles.statusRead]}>✓✓</Text>;
      case 'failed':
        return <Text style={[styles.statusIcon, styles.statusFailed]}>✗</Text>;
      default:
        return null;
    }
  };

  if (!user || user.role !== 'DOCTOR') {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Access denied. Only doctors can view this screen.</Text>
      </View>
    );
  }

  return (
    <Animated.View style={[styles.container, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Patient Chat</Text>
        <TouchableOpacity 
          style={styles.refreshButton}
          onPress={fetchPatients}
        >
          <Text style={styles.refreshButtonText}>🔄</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        {/* Patients List */}
        <View style={styles.patientsSection}>
          <Text style={styles.sectionTitle}>Patients</Text>
          {patientsLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#3b82f6" />
              <Text style={styles.loadingText}>Loading patients...</Text>
            </View>
          ) : (
            <FlatList
              data={patients}
              horizontal
              showsHorizontalScrollIndicator={false}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.patientCard,
                    selectedPatient?.id === item.id && styles.selectedPatientCard
                  ]}
                  onPress={() => handlePatientSelect(item)}
                >
                  <View style={styles.patientAvatar}>
                    <Text style={styles.patientAvatarText}>
                      {getInitials(`${item.first_name} ${item.last_name}`)}
                    </Text>
                  </View>
                  <Text style={styles.patientName} numberOfLines={1}>
                    {item.first_name} {item.last_name}
                  </Text>
                  {item.unreadCount > 0 && (
                    <View style={styles.unreadBadge}>
                      <Text style={styles.unreadCount}>{item.unreadCount}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              )}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.patientsList}
            />
          )}
        </View>

        {/* Chat Area */}
        {selectedPatient ? (
          <View style={styles.chatSection}>
            {/* Chat Header */}
            <View style={styles.chatHeader}>
              <View style={styles.chatHeaderInfo}>
                <View style={styles.chatHeaderAvatar}>
                  <Text style={styles.chatHeaderAvatarText}>
                    {getInitials(`${selectedPatient.first_name} ${selectedPatient.last_name}`)}
                  </Text>
                </View>
                <View>
                  <Text style={styles.chatHeaderName}>
                    {selectedPatient.first_name} {selectedPatient.last_name}
                  </Text>
                  <Text style={styles.chatHeaderEmail}>{selectedPatient.email}</Text>
                </View>
              </View>
            </View>

            {/* Messages */}
            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#3b82f6" />
                <Text style={styles.loadingText}>Loading messages...</Text>
              </View>
            ) : (
              <FlatList
                ref={scrollViewRef}
                data={messages}
                renderItem={({ item, index }) => {
                  const isOwnMessage = item.senderId === user?.id;
                  const showDate = index === 0 || 
                    formatDate(item.timestamp) !== formatDate(messages[index - 1].timestamp);
                  
                  return (
                    <View key={item.id}>
                      {showDate && (
                        <View style={styles.dateSeparator}>
                          <Text style={styles.dateSeparatorText}>{formatDate(item.timestamp)}</Text>
                        </View>
                      )}
                      
                      <View style={[
                        styles.messageContainer,
                        isOwnMessage ? styles.ownMessageContainer : styles.otherMessageContainer
                      ]}>
                        {!isOwnMessage && (
                          <View style={styles.otherMessageAvatar}>
                            <Text style={styles.otherMessageAvatarText}>
                              {getInitials(`${selectedPatient.first_name} ${selectedPatient.last_name}`)}
                            </Text>
                          </View>
                        )}
                        
                        <View style={[
                          styles.messageBubble,
                          isOwnMessage ? styles.ownMessage : styles.otherMessage
                        ]}>
                          <Text style={[
                            styles.messageText,
                            isOwnMessage ? styles.ownMessageText : styles.otherMessageText
                          ]}>
                            {item.content}
                          </Text>
                          <View style={styles.messageFooter}>
                            <Text style={[
                              styles.messageTime,
                              isOwnMessage ? styles.ownMessageTime : styles.otherMessageTime
                            ]}>
                              {formatTime(item.timestamp)}
                            </Text>
                            {isOwnMessage && (
                              <View style={styles.messageStatus}>
                                {getStatusIcon(item.status)}
                              </View>
                            )}
                          </View>
                        </View>
                      </View>
                    </View>
                  );
                }}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.messagesList}
                showsVerticalScrollIndicator={false}
              />
            )}

            {/* Typing Indicator */}
            {isTyping && (
              <View style={styles.typingContainer}>
                <View style={styles.typingBubble}>
                  <View style={styles.typingDots}>
                    <View style={styles.typingDot} />
                    <View style={styles.typingDot} />
                    <View style={styles.typingDot} />
                  </View>
                </View>
              </View>
            )}

            {/* Message Input */}
            <KeyboardAvoidingView 
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
              style={styles.inputContainer}
            >
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.messageInput}
                  placeholder="Type your message..."
                  value={newMessage}
                  onChangeText={setNewMessage}
                  multiline
                  maxLength={500}
                  placeholderTextColor="#94a3b8"
                />
                
                <TouchableOpacity 
                  style={[
                    styles.sendButton,
                    newMessage.trim() ? styles.sendButtonActive : styles.sendButtonInactive
                  ]}
                  onPress={sendMessage}
                  disabled={!newMessage.trim()}
                >
                  <Text style={styles.sendButtonText}>📤</Text>
                </TouchableOpacity>
              </View>
            </KeyboardAvoidingView>
          </View>
        ) : (
          <View style={styles.noPatientContainer}>
            <Text style={styles.noPatientIcon}>💬</Text>
            <Text style={styles.noPatientTitle}>Select a Patient</Text>
            <Text style={styles.noPatientSubtitle}>Choose a patient from the list to start chatting</Text>
          </View>
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    backgroundColor: '#3b82f6',
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    padding: 8,
  },
  backButtonText: {
    fontSize: 24,
    color: '#ffffff',
    fontWeight: 'bold',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#ffffff',
  },
  refreshButton: {
    padding: 8,
  },
  refreshButtonText: {
    fontSize: 20,
    color: '#ffffff',
  },
  content: {
    flex: 1,
  },
  patientsSection: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 16,
  },
  patientsList: {
    paddingHorizontal: 0,
  },
  patientCard: {
    alignItems: 'center',
    marginRight: 16,
    padding: 16,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'transparent',
    minWidth: 80,
  },
  selectedPatientCard: {
    borderColor: '#3b82f6',
    backgroundColor: '#eff6ff',
  },
  patientAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#3b82f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  patientAvatarText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 16,
  },
  patientName: {
    fontSize: 12,
    fontWeight: '500',
    color: '#1e293b',
    textAlign: 'center',
  },
  unreadBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#ef4444',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  unreadCount: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '600',
  },
  chatSection: {
    flex: 1,
  },
  chatHeader: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  chatHeaderInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chatHeaderAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#3b82f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  chatHeaderAvatarText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 14,
  },
  chatHeaderName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
  },
  chatHeaderEmail: {
    fontSize: 12,
    color: '#64748b',
  },
  messagesList: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  dateSeparator: {
    alignItems: 'center',
    marginVertical: 16,
  },
  dateSeparatorText: {
    fontSize: 12,
    color: '#64748b',
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    fontWeight: '500',
  },
  messageContainer: {
    marginVertical: 8,
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  ownMessageContainer: {
    justifyContent: 'flex-end',
  },
  otherMessageContainer: {
    justifyContent: 'flex-start',
  },
  otherMessageAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#3b82f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
    marginBottom: 4,
  },
  otherMessageAvatarText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 12,
  },
  messageBubble: {
    maxWidth: '75%',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
  },
  ownMessage: {
    backgroundColor: '#3b82f6',
    borderBottomRightRadius: 6,
  },
  otherMessage: {
    backgroundColor: '#f1f5f9',
    borderBottomLeftRadius: 6,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
    marginBottom: 6,
  },
  ownMessageText: {
    color: '#ffffff',
  },
  otherMessageText: {
    color: '#1e293b',
  },
  messageFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  messageTime: {
    fontSize: 11,
    fontWeight: '500',
  },
  ownMessageTime: {
    color: '#dbeafe',
    textAlign: 'right',
  },
  otherMessageTime: {
    color: '#94a3b8',
  },
  messageStatus: {
    marginLeft: 8,
  },
  statusIcon: {
    fontSize: 16,
  },
  statusRead: {
    color: '#10b981',
  },
  statusFailed: {
    color: '#ef4444',
  },
  typingContainer: {
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  typingBubble: {
    backgroundColor: '#f1f5f9',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignSelf: 'flex-start',
    maxWidth: 80,
  },
  typingDots: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  typingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#64748b',
    marginHorizontal: 2,
  },
  inputContainer: {
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 12,
  },
  messageInput: {
    flex: 1,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingVertical: 12,
    fontSize: 16,
    color: '#1e293b',
    maxHeight: 100,
    minHeight: 44,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonActive: {
    backgroundColor: '#3b82f6',
  },
  sendButtonInactive: {
    backgroundColor: '#e2e8f0',
  },
  sendButtonText: {
    fontSize: 18,
  },
  noPatientContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  noPatientIcon: {
    fontSize: 64,
    marginBottom: 16,
    opacity: 0.5,
  },
  noPatientTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 8,
  },
  noPatientSubtitle: {
    fontSize: 16,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 24,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#64748b',
  },
  errorText: {
    fontSize: 16,
    color: '#ef4444',
    textAlign: 'center',
    marginTop: 100,
  },
});
