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
import { useNavigation, useRoute } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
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
  name: string;
  email: string;
  isOnline: boolean;
  lastSeen?: string;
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
  const route = useRoute();
  const { user } = useAuth();
  
  // Get patient data from navigation params
  const { patient } = route.params as { patient: Patient };
  
  // Debug logging
  console.log('DoctorChatScreen - User data:', user);
  console.log('DoctorChatScreen - Patient data:', patient);
  
  const scrollViewRef = useRef<FlatList>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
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

  // Fetch messages for the patient
  const fetchMessages = async () => {
    try {
      setLoading(true);
      const token = await SecureStore.getItemAsync('access_token');
      
      if (!token) {
        throw new Error('No authentication token');
      }

      const response = await axios.get(`${API_BASE_URL}/chat/messages/${patient.id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      console.log('Messages response:', response.data);
      
      if (response.data && Array.isArray(response.data)) {
        const messagesData: Message[] = response.data.map((msg: any) => ({
          id: msg.id,
          senderId: msg.sender_id,
          senderName: msg.sender_name,
          receiverId: msg.receiver_id,
          content: msg.content,
          timestamp: msg.created_at,
          isRead: msg.is_read,
          status: 'read' as const
        }));
        
        setMessages(messagesData);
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

  // Send message
  const sendMessage = async () => {
    if (!newMessage.trim() || !patient || !user) return;

    const messageData = {
      content: newMessage.trim(),
      receiverId: patient.id,
    };

    try {
      const token = await SecureStore.getItemAsync('access_token');
      
      if (!token) {
        throw new Error('No authentication token');
      }

      const response = await axios.post(`${API_BASE_URL}/chat/send`, messageData, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      console.log('Message sent:', response.data);
      
      // Add message to local state
      const newMsg: Message = {
        id: (response.data as any)?.id || Date.now().toString(),
        senderId: user.id,
        senderName: `${user.first_name} ${user.last_name}`,
        receiverId: patient.id,
        content: newMessage.trim(),
        timestamp: new Date().toISOString(),
        isRead: false,
        status: 'sent'
      };

      setMessages(prev => [...prev, newMsg]);
      setNewMessage('');
      
      // Emit socket event for real-time delivery to web clients
      if (socket) {
        console.log('DoctorChatScreen - Emitting new_message event for real-time delivery to web');
        socket.emit('new_message', {
          id: newMsg.id,
          content: newMsg.content,
          senderId: user.id,
          senderName: `${user.first_name} ${user.last_name}`,
          receiverId: patient.id,
          timestamp: newMsg.timestamp,
          isRead: false,
        });
      }
      
      // Scroll to bottom
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);

    } catch (error) {
      console.error('Error sending message:', error);
      Alert.alert('Error', 'Failed to send message. Please try again.');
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

        newSocket.on('disconnect', () => {
          console.log('Disconnected from socket.io');
        });

        newSocket.on('error', (error) => {
          console.error('Socket error:', error);
        });

        // Listen for new messages from both events for compatibility
        const handleNewMessage = (data: any) => {
          console.log('New message received:', data);
          if (data.senderId === patient?.id) {
            const newMsg: Message = {
              id: data.id,
              senderId: data.senderId,
              senderName: data.senderName || data.sender_name,
              receiverId: data.receiverId,
              content: data.content || data.messageText,
              timestamp: data.timestamp || data.sent_at,
              isRead: false,
              status: 'delivered'
            };
            setMessages(prev => [...prev, newMsg]);
            
            // Scroll to bottom
            setTimeout(() => {
              scrollViewRef.current?.scrollToEnd({ animated: true });
            }, 100);
          }
        };

        newSocket.on('new_message', handleNewMessage);
        newSocket.on('chat:message', handleNewMessage); // Listen for web messages

        // Join chat room for real-time communication (standardized format)
        // Always use the format: chat_${smallerId}_${largerId} for consistency
        const roomId = `chat_${Math.min(parseInt(user?.id || '0'), parseInt(patient?.id || '0'))}_${Math.max(parseInt(user?.id || '0'), parseInt(patient?.id || '0'))}`;
        console.log('DoctorChatScreen - Joining standardized chat room:', roomId);
        newSocket.emit('chat:join', { roomId });

        // Listen for typing events
        newSocket.on('typing_start', (data) => {
          if (data.senderId === patient?.id) {
            setIsTyping(true);
          }
        });

        newSocket.on('typing_stop', (data) => {
          if (data.senderId === patient?.id) {
            setIsTyping(false);
          }
        });

        setSocket(newSocket);
      } catch (error) {
        console.error('Error setting up socket:', error);
      }
    };

    setupSocket();

    return () => {
      if (socket) {
        // Leave chat room before disconnecting
        if (user && patient) {
          const roomId = `chat_${Math.min(parseInt(user.id), parseInt(patient.id))}_${Math.max(parseInt(user.id), parseInt(patient.id))}`;
          socket.emit('chat:leave', { roomId });
        }
        
        socket.off('new_message');
        socket.off('chat:message');
        socket.off('typing_start');
        socket.off('typing_stop');
        socket.disconnect();
      }
    };
  }, [user, patient]);

  // Fetch messages on mount
  useEffect(() => {
    fetchMessages();
  }, []);

  // Handle typing
  const handleTyping = useCallback(() => {
    if (socket && patient) {
      socket.emit('typing_start', {
        receiverId: patient.id,
        senderId: user?.id
      });

      if (typingTimeout) {
        clearTimeout(typingTimeout);
      }

      const timeout = setTimeout(() => {
        if (socket) {
          socket.emit('typing_stop', {
            receiverId: patient.id,
            senderId: user?.id
          });
        }
      }, 1000);

      setTypingTimeout(timeout);
    }
  }, [socket, patient, user, typingTimeout]);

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
      {/* Modern Blue Header */}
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
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.refreshButtonText}>←</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        {/* Chat Area */}
        <View style={styles.chatSection}>
          {/* Modern Blue Chat Header */}
          <View style={styles.chatHeader}>
            <View style={styles.chatHeaderInfo}>
              <View style={styles.chatHeaderAvatar}>
                <Text style={styles.chatHeaderAvatarText}>
                  {getInitials(patient.name)}
                </Text>
              </View>
              <View style={styles.chatHeaderDetails}>
                <Text style={styles.chatHeaderName}>
                  {patient.name}
                </Text>
                <Text style={styles.chatHeaderEmail}>{patient.email}</Text>
              </View>
            </View>
            
            <View style={styles.headerActions}>
              <TouchableOpacity style={styles.actionButton}>
                <Text style={styles.actionIcon}>📞</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionButton}>
                <Text style={styles.actionIcon}>📹</Text>
              </TouchableOpacity>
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
                              {getInitials(patient.name)}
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
                <TouchableOpacity style={styles.attachButton}>
                  <Text style={styles.attachIcon}>📷</Text>
                </TouchableOpacity>
                
                <TextInput
                  style={styles.messageInput}
                  placeholder="Type Your Message"
                  value={newMessage}
                  onChangeText={(text) => {
                    setNewMessage(text);
                    handleTyping();
                  }}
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
        </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },

  // Modern Blue Header
  header: {
    backgroundColor: '#3b82f6',
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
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

  // Patients Section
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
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

  // Modern Blue Chat Header
  chatHeader: {
    backgroundColor: '#3b82f6',
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  },
  chatHeaderInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  chatHeaderAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  chatHeaderAvatarText: {
    color: '#3b82f6',
    fontWeight: '600',
    fontSize: 14,
  },
  chatHeaderDetails: {
    flex: 1,
  },
  chatHeaderName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 2,
  },
  chatHeaderEmail: {
    fontSize: 12,
    color: '#dbeafe',
  },
  headerActions: {
    flexDirection: 'row',
    marginLeft: 16,
  },
  actionButton: {
    padding: 8,
    marginLeft: 8,
  },
  actionIcon: {
    fontSize: 24,
    color: '#ffffff',
  },

  // Messages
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

  // Typing Indicator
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

  // Input Area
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
  attachButton: {
    padding: 8,
  },
  attachIcon: {
    fontSize: 24,
  },

  // No Patient State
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

  // Loading States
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
