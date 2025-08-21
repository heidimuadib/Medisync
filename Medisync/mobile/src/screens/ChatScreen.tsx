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
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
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

interface Doctor {
  id: string;
  name: string;
  specialization: string;
  isOnline: boolean;
  avatar?: string;
  lastSeen?: string;
}

export default function ChatScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const { user } = useAuth();
  const { doctor } = route.params as { doctor: Doctor };
  
  // Debug logging
  console.log('ChatScreen - Doctor data:', doctor);
  console.log('ChatScreen - User data:', user);
  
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
          console.log('Connected to socket.io from ChatScreen');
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

        newSocket.on('chat:message', (receivedMessage: any) => {
          console.log('=== SOCKET MESSAGE DEBUG ===');
          console.log('Received message:', receivedMessage);
          console.log('Current user ID:', user.id);
          console.log('Doctor ID:', doctor.id);
          console.log('Message sender ID:', receivedMessage.senderId);
          console.log('Message receiver ID:', receivedMessage.receiverId);
          console.log('Is own message:', receivedMessage.senderId === user.id);
          console.log('=== END SOCKET MESSAGE DEBUG ===');
          
          // Check if this message is for the current conversation
          const isForCurrentConversation = (
            (receivedMessage.senderId === doctor.id && receivedMessage.receiverId === user.id) ||
            (receivedMessage.senderId === user.id && receivedMessage.receiverId === doctor.id)
          );
          
          if (isForCurrentConversation) {
            setMessages((prevMessages) => {
              // CRITICAL CHECK: If the current user is the sender, replace the optimistic one
              if (receivedMessage.senderId === user.id) {
                console.log('Received own message, replacing optimistic message');
                return prevMessages.map(msg => 
                  msg.id.startsWith('temp_') && msg.senderId === user.id && msg.content === receivedMessage.messageText
                    ? {
                        id: receivedMessage.id,
                        senderId: receivedMessage.senderId,
                        senderName: `${user.first_name} ${user.last_name}`,
                        receiverId: receivedMessage.receiverId,
                        content: receivedMessage.messageText,
                        timestamp: receivedMessage.sent_at,
                        isRead: false,
                        status: 'delivered',
                      }
                    : msg
                );
              }
              
              // If this is a message from the other person, add it normally
              const messageExists = prevMessages.some(msg => msg.id === receivedMessage.id);
              if (messageExists) {
                console.log('Message already exists, skipping duplicate');
                return prevMessages;
              }
              
              const newMsg: Message = {
                id: receivedMessage.id,
                senderId: receivedMessage.senderId,
                senderName: receivedMessage.senderId === user.id ? `${user.first_name} ${user.last_name}` : doctor.name,
                receiverId: receivedMessage.receiverId,
                content: receivedMessage.messageText,
                timestamp: receivedMessage.sent_at,
                isRead: false,
                status: 'delivered',
              };

              console.log('Adding new message from socket:', newMsg);
              return [...prevMessages, newMsg];
            });
            
            // Scroll to bottom
            setTimeout(() => {
              scrollViewRef.current?.scrollToEnd({ animated: true });
            }, 100);

            // Mark as read if we're the receiver
            if (receivedMessage.senderId !== user.id) {
              newSocket.emit('chat:read', { 
                messageId: receivedMessage.id,
                roomId: `chat_${user.id}_${doctor.id}`
              });
            }
          } else {
            console.log('Message not for current conversation, ignoring');
          }
        });

        newSocket.on('typing:start', (data: any) => {
          if (data.senderId === doctor.id) {
            setIsTyping(true);
          }
        });

        newSocket.on('typing:stop', (data: any) => {
          if (data.senderId === doctor.id) {
            setIsTyping(false);
          }
        });

        newSocket.on('message:read', (data: any) => {
          setMessages(prev => prev.map(msg => 
            msg.id === data.messageId ? { ...msg, isRead: true, status: 'read' } : msg
          ));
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
  }, [user, doctor]);

  // Cleanup messages when component unmounts
  useEffect(() => {
    return () => {
      console.log('ChatScreen unmounting, clearing messages');
      setMessages([]);
    };
  }, []);

  // Clear messages when doctor changes (prevent state leakage)
  useEffect(() => {
    if (doctor) {
      console.log('Doctor changed, clearing messages');
      setMessages([]);
    }
  }, [doctor?.id]);

  // Join chat room when component mounts
  useEffect(() => {
    if (socket && doctor) {
      console.log('Joining chat room for doctor:', doctor.id);
      
      // Join the new chat room
      socket.emit('chat:join', { roomId: `chat_${user?.id}_${doctor.id}` });
      
      // Fetch messages for the new conversation
      fetchMessages();
    }
  }, [socket, doctor?.id, user?.id]);

  // Typing indicator
  useEffect(() => {
    if (typingTimeout) {
      clearTimeout(typingTimeout);
    }

    if (newMessage.trim() && doctor) {
      socket?.emit('typing:start', { 
        receiverId: doctor.id,
        roomId: `chat_${user?.id}_${doctor.id}`
      });

      const timeout = setTimeout(() => {
        socket?.emit('typing:stop', { 
          receiverId: doctor.id,
          roomId: `chat_${user?.id}_${doctor.id}`
        });
      }, 1000);

      setTypingTimeout(timeout);
    } else if (doctor) {
      socket?.emit('typing:stop', { 
        receiverId: doctor.id,
        roomId: `chat_${user?.id}_${doctor.id}`
      });
    }

    return () => {
      if (typingTimeout) {
        clearTimeout(typingTimeout);
      }
    };
  }, [newMessage, doctor, socket, user]);

  const fetchMessages = async () => {
    try {
      setLoading(true);
      const token = await SecureStore.getItemAsync('access_token');
      
      if (!token) {
        throw new Error('No authentication token');
      }

      // Fetch real messages from the API
      // Use the doctor's user ID, not the doctor record ID
      const doctorUserId = doctor.id; // This should be the user ID from the doctor record
      console.log('Fetching messages for doctor user ID:', doctorUserId);
      
      const response = await axios.get(`${API_BASE_URL}/chat/messages/${doctorUserId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      console.log('API Response status:', response.status);
      console.log('API Response data:', response.data);
      const responseData = response.data as any[];
      console.log('Response length:', responseData?.length);

      if (responseData && Array.isArray(responseData) && responseData.length > 0) {
        const apiMessages: Message[] = responseData.map((msg: any) => {
          console.log('Processing message:', msg);
          return {
            id: msg.id,
            senderId: msg.sender_id,
            senderName: msg.sender_id === user?.id ? `${user?.first_name || ''} ${user?.last_name || ''}` : doctor.name,
            receiverId: msg.receiver_id,
            content: msg.content,
            timestamp: msg.created_at,
            isRead: msg.is_read || false,
            status: 'read',
          };
        });
        
        console.log('Processed API messages:', apiMessages);
        console.log('Setting messages count:', apiMessages.length);
        setMessages(apiMessages);
        
        // Validation: Ensure UI matches API response
        if (apiMessages.length !== responseData.length) {
          console.warn('⚠️ WARNING: Message count mismatch! API:', responseData.length, 'UI:', apiMessages.length);
        }
        
        console.log('Setting messages count:', apiMessages.length);
      } else {
        // No messages yet - start with empty array
        console.log('No messages found, starting with empty array');
        setMessages([]);
      }
      
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    } catch (error) {
      console.error('Error fetching messages:', error);
      // If API fails, start with empty messages
      setMessages([]);
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = useCallback(async () => {
    if (!newMessage.trim() || !doctor || !socket || !user) return;

    const messageToSend = {
      roomId: `chat_${user.id}_${doctor.id}`,
      receiverId: doctor.id,
      messageText: newMessage.trim(),
    };

    // Create optimistic message for instant UI feedback
    const optimisticMessage: Message = {
      id: `temp_${Date.now()}`, // Temporary ID that will be replaced
      senderId: user.id,
      senderName: `${user.first_name} ${user.last_name}`,
      receiverId: doctor.id,
      content: newMessage.trim(),
      timestamp: new Date().toISOString(),
      isRead: false,
      status: 'sending',
    };

    // Add optimistic message immediately for fast feel
    setMessages((prev) => [...prev, optimisticMessage]);
    
    // Clear input immediately
    setNewMessage('');
    
    // Emit message to socket
    socket.emit('chat:message', messageToSend);
    
    // Add timeout to handle stuck messages
    const timeoutId = setTimeout(() => {
      setMessages((prev) => prev.map(msg => 
        msg.id === optimisticMessage.id ? { ...msg, status: 'failed' } : msg
      ));
    }, 10000); // 10 second timeout
    
    // Scroll to bottom
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, [newMessage, doctor, socket, user]);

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

  const retryMessage = (messageId: string) => {
    const message = messages.find(msg => msg.id === messageId);
    if (message && message.status === 'failed') {
      // Remove the failed message
      setMessages(prev => prev.filter(msg => msg.id !== messageId));
      // Resend the message
      setNewMessage(message.content);
      // Trigger send
      setTimeout(() => {
        sendMessage();
      }, 100);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#3b82f6" />
        <Text style={styles.loadingText}>Loading messages...</Text>
      </View>
    );
  }

  return (
    <Animated.View style={[styles.container, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
      {/* Modern Blue Chat Header */}
      <View style={styles.chatHeader}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
        
        <View style={styles.doctorInfo}>
          <View style={styles.doctorAvatar}>
            <Text style={styles.doctorAvatarText}>{getInitials(doctor.name)}</Text>
          </View>
          <View style={styles.doctorDetails}>
            <Text style={styles.doctorName}>{doctor.name}</Text>
            <Text style={styles.doctorStatus}>
              {doctor.isOnline ? 'Online' : doctor.lastSeen || 'Offline'}
            </Text>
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

      {/* Messages List */}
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
                      {getInitials(doctor.name)}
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
                        {item.status === 'failed' ? (
                          <TouchableOpacity onPress={() => retryMessage(item.id)}>
                            <Text style={[styles.statusIcon, styles.statusFailed]}>🔄</Text>
                          </TouchableOpacity>
                        ) : (
                          getStatusIcon(item.status)
                        )}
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
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },

  // Modern Blue Chat Header
  chatHeader: {
    backgroundColor: '#3b82f6',
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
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
  doctorInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  doctorAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#3b82f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  doctorAvatarText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 14,
  },
  doctorDetails: {
    flex: 1,
  },
  doctorName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 2,
  },
  doctorStatus: {
    fontSize: 12,
    color: '#dbeafe',
  },
  messageCount: {
    fontSize: 10,
    color: '#94a3b8',
    fontStyle: 'italic',
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
    color: '#64748b',
  },
  headerActions: {
    flexDirection: 'row',
    marginLeft: 16,
  },
  actionButton: {
    padding: 8,
  },
  actionIcon: {
    fontSize: 24,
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

  loadingText: {
    textAlign: 'center',
    marginTop: 50,
    fontSize: 16,
    color: '#64748b',
  },
});
