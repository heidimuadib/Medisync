import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  Alert,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import axios from 'axios';
import { getApiUrl } from '../../utils/networkConfig';
import * as SecureStore from 'expo-secure-store';

type NavigationProps = {
  goBack: () => void;
};

interface Message {
  id: string;
  text: string;
  senderId: string;
  senderName: string;
  timestamp: Date;
  isRead: boolean;
}

interface RouteParams {
  doctorId: string;
  doctorName: string;
}

export default function ChatScreen() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const navigation = useNavigation<NavigationProps>();
  const route = useRoute();
  
  console.log('ChatScreen - Route params:', route.params);
  console.log('ChatScreen - User:', user);
  
  const params = route.params as RouteParams;
  const doctorId = params?.doctorId;
  const doctorName = params?.doctorName;
  
  console.log('ChatScreen - Doctor ID:', doctorId);
  console.log('ChatScreen - Doctor Name:', doctorName);
  
  // Safety check for required params
  if (!doctorId || !doctorName) {
    console.error('ChatScreen - Missing required params:', { doctorId, doctorName });
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.backButtonText}>←</Text>
          </TouchableOpacity>
          <View style={styles.headerInfo}>
            <Text style={styles.doctorName}>Invalid Chat</Text>
          </View>
        </View>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Text>Invalid chat parameters. Please try again.</Text>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={{ color: '#3498db', marginTop: 10 }}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const flatListRef = useRef<FlatList>(null);

  // Helper function to safely format timestamps
  const formatTimestamp = (timestamp: Date | string | number | null | undefined): string => {
    if (!timestamp) return '--:--';
    
    try {
      let date: Date;
      
      if (timestamp instanceof Date) {
        date = timestamp;
      } else if (typeof timestamp === 'string') {
        date = new Date(timestamp);
      } else if (typeof timestamp === 'number') {
        // Handle Unix timestamp (seconds or milliseconds)
        date = new Date(timestamp * (timestamp < 10000000000 ? 1000 : 1));
      } else {
        return '--:--';
      }
      
      if (isNaN(date.getTime())) {
        return '--:--';
      }
      
      return date.toLocaleTimeString([], { 
        hour: '2-digit', 
        minute: '2-digit' 
      });
    } catch (error) {
      console.error('ChatScreen - Error formatting timestamp:', error);
      return '--:--';
    }
  };

  // Fetch existing messages
  const fetchMessages = async () => {
    try {
      console.log('ChatScreen - Fetching existing messages');
      setLoading(true);
      
      const token = await SecureStore.getItemAsync('access_token');
      if (!token) {
        console.error('ChatScreen - No access token found');
        return;
      }

      console.log('ChatScreen - Fetching messages from:', getApiUrl(`/chat/messages/${doctorId}`));
      
      const response = await axios.get(getApiUrl(`/chat/messages/${doctorId}`), {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      console.log('ChatScreen - Messages response:', response.data);
      console.log('ChatScreen - Response status:', response.status);
      if (response.data && Array.isArray(response.data) && response.data.length > 0) {
        console.log('ChatScreen - Sample message timestamp format:', {
          raw: response.data[0].timestamp,
          type: typeof response.data[0].timestamp,
          parsed: new Date(response.data[0].timestamp)
        });
      }
      
      if (response.data && Array.isArray(response.data)) {
        const messagesData: Message[] = response.data.map((msg: any) => {
          // Handle different timestamp formats
          let parsedTimestamp: Date;
          
          if (msg.created_at) {
            if (typeof msg.created_at === 'string') {
              // Try to parse ISO string or other formats
              parsedTimestamp = new Date(msg.created_at);
              if (isNaN(parsedTimestamp.getTime())) {
                // If parsing fails, use current date
                console.warn('ChatScreen - Invalid timestamp format:', msg.created_at);
                parsedTimestamp = new Date();
              }
            } else if (typeof msg.created_at === 'number') {
              // Handle Unix timestamp (seconds or milliseconds)
              parsedTimestamp = new Date(msg.created_at * (msg.created_at < 10000000000 ? 1000 : 1));
            } else {
              // Fallback to current date
              parsedTimestamp = new Date();
            }
          } else {
            // No timestamp, use current date
            parsedTimestamp = new Date();
          }
          
          return {
            id: msg.id,
            text: msg.content, // Use content field from API
            senderId: msg.sender_id, // Use sender_id field from API
            senderName: msg.sender_id === user?.id 
              ? `${user?.first_name || ''} ${user?.last_name || ''}`
              : `${doctorName || 'Doctor'}`,
            timestamp: parsedTimestamp,
            isRead: msg.is_read || false, // Use is_read field from API
          };
        });
        
        setMessages(messagesData);
        console.log('ChatScreen - Loaded messages via API polling:', messagesData.length);
        if (messagesData.length > 0) {
          console.log('ChatScreen - Sample message from API:', {
            id: messagesData[0].id,
            text: messagesData[0].text,
            senderId: messagesData[0].senderId,
            senderName: messagesData[0].senderName,
            timestamp: messagesData[0].timestamp,
            isRead: messagesData[0].isRead
          });
        }
      }
    } catch (error) {
      console.error('ChatScreen - Error fetching messages:', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch messages when component mounts
  useEffect(() => {
    if (doctorId && user?.id) {
      fetchMessages();
    }
  }, [doctorId, user?.id]);

  // Set up polling as fallback for real-time updates (every 2 seconds for better real-time feel)
  useEffect(() => {
    if (!doctorId || !user?.id) return;
    
    const pollInterval = setInterval(() => {
      console.log('ChatScreen - Polling for new messages...');
      fetchMessages();
    }, 2000); // Poll every 2 seconds for better real-time feel
    
    return () => clearInterval(pollInterval);
  }, [doctorId, user?.id, fetchMessages]);

  useEffect(() => {
    console.log('ChatScreen - Socket effect triggered');
    console.log('ChatScreen - Socket available:', !!socket);
    console.log('ChatScreen - Doctor ID:', doctorId);
    console.log('ChatScreen - User ID:', user?.id);
    
    if (socket && doctorId && user?.id) {
      try {
        // Listen for new messages in real-time (match doctor side event name)
        socket.on('new_message', (data: any) => {
          console.log('ChatScreen - Real-time message received via socket:', data);
          
          // Check if this message is for the current chat
          if (data.senderId === doctorId || data.receiverId === doctorId) {
            const newMessage: Message = {
              id: data.id,
              text: data.content,
              senderId: data.senderId,
              senderName: data.senderId === user.id 
                ? `${user.first_name} ${user.last_name}`
                : `${doctorName || 'Doctor'}`,
              timestamp: new Date(data.timestamp || data.created_at),
              isRead: data.isRead || false,
            };
            
            console.log('ChatScreen - Adding real-time message to chat:', newMessage);
            setMessages(prev => {
              // Check if message already exists to avoid duplicates
              const exists = prev.some(msg => msg.id === newMessage.id);
              if (!exists) {
                return [...prev, newMessage];
              }
              return prev;
            });
            
            // Scroll to bottom for new messages
            setTimeout(() => {
              flatListRef.current?.scrollToEnd({ animated: true });
            }, 100);
          }
        });

        // Listen for message read confirmations
        socket.on('message:read', (data: { messageId: string, readBy: string }) => {
          console.log('ChatScreen - Message read confirmation:', data);
          if (data.readBy === doctorId) {
            setMessages(prev => 
              prev.map(msg => 
                msg.id === data.messageId ? { ...msg, isRead: true } : msg
              )
            );
          }
        });

        // Listen for typing indicators
        socket.on('chat:typing', (data: { userId: string, isTyping: boolean }) => {
          console.log('ChatScreen - Typing indicator:', data);
          // You can add typing indicator UI here if needed
        });

        // Debug: Log all socket events
        console.log('ChatScreen - Socket event listeners set up for: new_message, message:read, chat:typing');

        return () => {
          console.log('ChatScreen - Cleaning up socket listeners');
          socket.off('new_message');
          socket.off('message:read');
          socket.off('chat:typing');
        };
      } catch (error) {
        console.error('ChatScreen - Socket error:', error);
      }
    } else {
      console.log('ChatScreen - Socket or required params not available');
    }
  }, [socket, doctorId, user?.id, doctorName]);

  const sendMessage = async () => {
    if (!newMessage.trim() || !user) return;

    try {
      setLoading(true);
      
      const token = await SecureStore.getItemAsync('access_token');
      if (!token) {
        throw new Error('No authentication token');
      }

      // Send message via API
      const messageData = {
        content: newMessage.trim(),
        receiverId: doctorId,
      };

      const response = await axios.post(getApiUrl('/chat/send'), messageData, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      console.log('Message sent via API:', response.data);
      
      // Add message to local state immediately
      const newMessageObj: Message = {
        id: (response.data as any)?.id || Date.now().toString(),
        text: newMessage.trim(),
        senderId: user.id,
        senderName: `${user.first_name} ${user.last_name}`,
        timestamp: new Date(),
        isRead: false,
      };

      setMessages(prev => [...prev, newMessageObj]);
      setNewMessage('');
      
      // Emit socket event for real-time delivery to doctor (match doctor side event name)
      if (socket) {
        console.log('ChatScreen - Emitting new_message event for real-time delivery');
        socket.emit('new_message', {
          id: newMessageObj.id,
          content: newMessage.trim(),
          senderId: user.id,
          senderName: `${user.first_name} ${user.last_name}`,
          receiverId: doctorId,
          timestamp: new Date().toISOString(),
          isRead: false,
        });
      }
      
      // Scroll to bottom
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    } catch (error) {
      console.error('Error sending message:', error);
      Alert.alert('Error', 'Failed to send message');
    } finally {
      setLoading(false);
    }
  };

  const renderMessage = ({ item }: { item: Message }) => {
    const isOwnMessage = item.senderId === user?.id;
    
    return (
      <View style={[
        styles.messageContainer,
        isOwnMessage ? styles.ownMessage : styles.otherMessage
      ]}>
        <View style={[
          styles.messageBubble,
          isOwnMessage ? styles.ownBubble : styles.otherBubble
        ]}>
          <Text style={[
            styles.messageText,
            isOwnMessage ? styles.ownMessageText : styles.otherMessageText
          ]}>
            {item.text}
          </Text>
          <Text style={[
            styles.messageTime,
            isOwnMessage ? styles.ownMessageTime : styles.otherMessageTime
          ]}>
            {formatTimestamp(item.timestamp)}
          </Text>
        </View>
        {isOwnMessage && (
          <Text style={styles.readStatus}>
            {item.isRead ? '✓✓' : '✓'}
          </Text>
        )}
      </View>
    );
  };

  console.log('ChatScreen - Rendering component');
  console.log('ChatScreen - Messages count:', messages.length);
  console.log('ChatScreen - Loading state:', loading);
  console.log('ChatScreen - Socket connected:', socket?.connected);
  
  // Add a simple loading state first
  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.backButtonText}>←</Text>
          </TouchableOpacity>
          <View style={styles.headerInfo}>
            <Text style={styles.doctorName}>{doctorName || 'Doctor'}</Text>
            <Text style={styles.statusText}>Loading...</Text>
          </View>
        </View>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Text>Loading chat...</Text>
        </View>
      </SafeAreaView>
    );
  }
  
  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={styles.doctorName}>{doctorName || 'Doctor'}</Text>
          <View style={{ alignItems: 'center' }}>
            <Text style={[styles.statusText, { color: socket?.connected ? '#27ae60' : '#e74c3c' }]}>
              {socket?.connected ? 'Online' : 'Connecting...'}
            </Text>
            <Text style={{ fontSize: 10, color: '#7f8c8d' }}>
              {messages.length} messages
            </Text>
          </View>
        </View>
        <TouchableOpacity 
          style={styles.moreButton}
          onPress={fetchMessages}
        >
          <Text style={styles.moreButtonText}>🔄</Text>
        </TouchableOpacity>
      </View>

      {/* Messages */}
      {messages.length > 0 ? (
        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(item) => item.id}
          style={styles.messagesList}
          contentContainerStyle={styles.messagesContent}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
        />
      ) : (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Text style={{ fontSize: 16, color: '#64748b', textAlign: 'center' }}>
            No messages yet{'\n'}Start a conversation with Dr. {doctorName}
          </Text>
          <TouchableOpacity 
            style={{ marginTop: 16, padding: 12, backgroundColor: '#3b82f6', borderRadius: 8 }}
            onPress={fetchMessages}
          >
            <Text style={{ color: '#ffffff', fontSize: 14, fontWeight: '600' }}>
              Refresh Messages
            </Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={{ marginTop: 8, padding: 8, backgroundColor: '#95a5a6', borderRadius: 6 }}
            onPress={() => {
              console.log('Socket status:', { 
                connected: socket?.connected, 
                id: socket?.id
              });
              // Test socket emit
              if (socket?.connected) {
                console.log('Testing socket emit...');
                socket.emit('test_message', { test: true, timestamp: new Date().toISOString() });
              }
            }}
          >
            <Text style={{ color: '#ffffff', fontSize: 12 }}>
              Debug Socket
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Message Input */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.inputContainer}
      >
        <View style={styles.inputWrapper}>
          <TextInput
            style={styles.textInput}
            value={newMessage}
            onChangeText={setNewMessage}
            placeholder="Type a message..."
            multiline
            maxLength={500}
          />
          <TouchableOpacity
            style={[styles.sendButton, !newMessage.trim() && styles.sendButtonDisabled]}
            onPress={sendMessage}
            disabled={!newMessage.trim() || loading}
          >
            <Text style={styles.sendButtonText}>Send</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e1e8ed',
  },
  backButton: {
    padding: 8,
    marginRight: 8,
  },
  backButtonText: {
    fontSize: 24,
    color: '#3498db',
    fontWeight: '600',
  },
  headerInfo: {
    flex: 1,
    alignItems: 'center',
  },
  doctorName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
  },
  statusText: {
    fontSize: 12,
    color: '#27ae60',
    fontWeight: '500',
  },
  moreButton: {
    padding: 8,
    marginLeft: 8,
  },
  moreButtonText: {
    fontSize: 20,
    color: '#7f8c8d',
    fontWeight: '600',
  },
  messagesList: {
    flex: 1,
  },
  messagesContent: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  messageContainer: {
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  ownMessage: {
    justifyContent: 'flex-end',
  },
  otherMessage: {
    justifyContent: 'flex-start',
  },
  messageBubble: {
    maxWidth: '80%',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
  },
  ownBubble: {
    backgroundColor: '#3498db',
    borderBottomRightRadius: 4,
  },
  otherBubble: {
    backgroundColor: '#ffffff',
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: '#e1e8ed',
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
    alignSelf: 'flex-end',
  },
  ownMessageTime: {
    color: 'rgba(255, 255, 255, 0.7)',
  },
  otherMessageTime: {
    color: '#7f8c8d',
  },
  readStatus: {
    fontSize: 12,
    color: '#7f8c8d',
    marginLeft: 8,
    alignSelf: 'flex-end',
  },
  inputContainer: {
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e1e8ed',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 12,
  },
  textInput: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e1e8ed',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    maxHeight: 100,
  },
  sendButton: {
    backgroundColor: '#3498db',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 20,
  },
  sendButtonDisabled: {
    backgroundColor: '#bdc3c7',
  },
  sendButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});

