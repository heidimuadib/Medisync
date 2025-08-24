import React, { useState, useEffect, useRef, useCallback } from 'react';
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

// API message interface to match backend response
interface ApiMessage {
  id: string;
  content: string;
  sender_id: string;
  receiver_id: string;
  created_at: string | number | null;
  is_read: boolean;
}

interface RouteParams {
  doctorId: string;
  doctorName: string;
}

export default function ChatScreen() {
  const { user } = useAuth();
  const { socket, connectSocket, isConnected } = useSocket();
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
  const [isRefreshing, setIsRefreshing] = useState(false);
  const flatListRef = useRef<FlatList<Message>>(null);
  const lastMessageIdRef = useRef<string>('');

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
        console.warn('ChatScreen - Invalid timestamp in formatTimestamp:', timestamp);
        return '--:--';
      }
      
      const now = new Date();
      const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
      
      if (diffInMinutes < 1) return 'Just now';
      if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
      if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
      return `${Math.floor(diffInMinutes / 1440)}d ago`;
    } catch (error) {
      console.error('ChatScreen - Error formatting timestamp:', error, 'Timestamp:', timestamp);
      return '--:--';
    }
  };

  // Fetch existing messages
  const fetchMessages = useCallback(async (isBackgroundRefresh = false) => {
    try {
      console.log('ChatScreen - Fetching existing messages');
      
      // Only show loading indicator on initial load, not background refreshes
      if (!isBackgroundRefresh) {
        setLoading(true);
      } else {
        setIsRefreshing(true);
      }
      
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
        const rawTs = (response.data[0]?.created_at ?? (response.data[0] as any)?.createdAt ?? (response.data[0] as any)?.timestamp);
        console.log('ChatScreen - Sample message timestamp format:', {
          raw: rawTs,
          type: typeof rawTs,
          parsed: rawTs ? new Date(rawTs) : 'n/a'
        });
      }
      
      if (response.data && Array.isArray(response.data)) {
        const messagesData: Message[] = response.data.map((msg: ApiMessage) => {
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
            text: msg.content || 'No content', // Use content field from API with fallback
            senderId: msg.sender_id, // Use sender_id field from API
            senderName: msg.sender_id === user?.id 
              ? `${user?.first_name || ''} ${user?.last_name || ''}`
              : `${doctorName || 'Doctor'}`,
            timestamp: parsedTimestamp,
            isRead: msg.is_read || false, // Use is_read field from API
          };
        });
        
        // Prevent duplicates by merging with existing messages
        setMessages(prevMessages => {
          // Create a map of existing messages by ID
          const existingMessageMap = new Map(prevMessages.map(msg => [msg.id, msg]));
          
          // Add new messages, keeping existing ones if they have the same ID
          messagesData.forEach(newMsg => {
            if (!existingMessageMap.has(newMsg.id)) {
              existingMessageMap.set(newMsg.id, newMsg);
            }
          });
          
          // Convert back to array and sort by timestamp
          const mergedMessages = Array.from(existingMessageMap.values()).sort((a, b) => 
            a.timestamp.getTime() - b.timestamp.getTime()
          );
          
          // Update last message ID reference
          if (mergedMessages.length > 0) {
            lastMessageIdRef.current = mergedMessages[mergedMessages.length - 1].id;
          }
          
          console.log('ChatScreen - Loaded messages via API polling:', mergedMessages.length);
          if (mergedMessages.length > 0) {
            console.log('ChatScreen - Sample message from API:', {
              id: mergedMessages[0].id,
              text: mergedMessages[0].text,
              senderId: mergedMessages[0].senderId,
              senderName: mergedMessages[0].senderName,
              timestamp: mergedMessages[0].timestamp,
              isRead: mergedMessages[0].isRead
            });
          }
          
          return mergedMessages;
        });
      }
    } catch (error) {
      console.error('ChatScreen - Error fetching messages:', error);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, [doctorId, user?.id, doctorName]);

  // Fetch messages when component mounts
  useEffect(() => {
    if (doctorId && user?.id) {
      fetchMessages();
    }
  }, [doctorId, user?.id]);

  // Set up polling as fallback for real-time updates (reduced frequency to prevent flickering)
  useEffect(() => {
    if (!doctorId || !user?.id) return;
    
    const pollInterval = setInterval(() => {
      console.log('ChatScreen - Background polling for new messages...');
      fetchMessages(true); // Pass true to indicate background refresh
    }, 10000); // Reduced from 2 seconds to 10 seconds to prevent flickering
    
    return () => clearInterval(pollInterval);
  }, [doctorId, user?.id, fetchMessages]);

  // Clean up duplicate messages and ensure array integrity
  useEffect(() => {
    if (messages.length > 0) {
      setMessages(prevMessages => {
        // Remove duplicates by ID, keeping the latest occurrence
        const uniqueMessages = new Map<string, Message>();
        
        prevMessages.forEach(msg => {
          if (msg.id) {
            // If we already have this ID, only replace if the new message is more recent
            if (!uniqueMessages.has(msg.id) || 
                uniqueMessages.get(msg.id)!.timestamp < msg.timestamp) {
              uniqueMessages.set(msg.id, msg);
            }
          }
        });
        
        // Convert back to array and sort by timestamp
        const cleanedMessages = Array.from(uniqueMessages.values()).sort((a, b) => 
          a.timestamp.getTime() - b.timestamp.getTime()
        );
        
        // Only update if there are actual changes
        if (cleanedMessages.length !== prevMessages.length) {
          console.log('ChatScreen - Cleaned duplicate messages:', prevMessages.length, '->', cleanedMessages.length);
          return cleanedMessages;
        }
        
        return prevMessages;
      });
    }
  }, [messages.length]);

  // Ensure socket is connected when needed
  useEffect(() => {
    if (!doctorId || !user?.id) return;
    console.log('ChatScreen - Socket connect effect:', { hasSocket: !!socket, isConnected });
    if (!socket) {
      console.log('ChatScreen - No socket instance, attempting to connect...');
      connectSocket();
    }
  }, [doctorId, user?.id, socket, isConnected, connectSocket]);

  // Attach socket listeners
  useEffect(() => {
    if (!socket || !doctorId || !user?.id) return;

    const handleNewMessage = (data: any) => {
      console.log('ChatScreen - Real-time message received via socket:', data);
      
      // Handle both chat:message and new_message events for compatibility
      const messageContent = data.content || data.messageText || data.text || 'No content';
      const messageTimestamp = data.timestamp || data.sent_at || data.created_at || Date.now();
      
      if (data.senderId === doctorId || data.receiverId === doctorId) {
        const newMessage: Message = {
          id: data.id,
          text: messageContent,
          senderId: data.senderId,
          senderName: data.senderId === user.id 
            ? `${user.first_name} ${user.last_name}`
            : `${doctorName || 'Doctor'}`,
          timestamp: new Date(messageTimestamp),
          isRead: data.isRead || false,
        };
        
        setMessages(prev => {
          // If this is our own message, replace the optimistic temp message
          if (data.senderId === user.id) {
            let replaced = false;
            const updated = prev.map(msg => {
              if (msg.id.startsWith('temp_') && msg.senderId === user.id && msg.text === messageContent) {
                replaced = true;
                return newMessage;
              }
              return msg;
            });
            if (replaced) {
              lastMessageIdRef.current = newMessage.id;
              return updated;
            }
          }
          // Otherwise, append if not already present
          const exists = prev.some(msg => msg.id === newMessage.id);
          if (!exists) {
            const updatedMessages = [...prev, newMessage];
            lastMessageIdRef.current = newMessage.id;
            return updatedMessages;
          }
          return prev;
        });
        
        // Smooth scroll to bottom with delay to prevent flickering
        setTimeout(() => {
          flatListRef.current?.scrollToEnd({ animated: true });
        }, 200);
      }
    };

    const handleMessageRead = (data: { messageId: string, readBy: string }) => {
      console.log('ChatScreen - Message read confirmation:', data);
      if (data.readBy === doctorId) {
        setMessages(prev => 
          prev.map(msg => 
            msg.id === data.messageId ? { ...msg, isRead: true } : msg
          )
        );
      }
    };

    const handleTyping = (data: { userId: string, isTyping: boolean }) => {
      console.log('ChatScreen - Typing indicator:', data);
    };

    socket.on('new_message', handleNewMessage);
    socket.on('chat:message', handleNewMessage); // Listen for web messages
    socket.on('mobile_message', handleNewMessage); // Listen for mobile fallback messages
    socket.on('message:read', handleMessageRead);
    socket.on('chat:typing', handleTyping);
    console.log('ChatScreen - Socket event listeners set up for: new_message, chat:message, mobile_message, message:read, chat:typing');

    // Join chat room for real-time communication (standardized format)
    // Always use the format: chat_${smallerId}_${largerId} for consistency
    const roomId = `chat_${Math.min(parseInt(user.id), parseInt(doctorId))}_${Math.max(parseInt(user.id), parseInt(doctorId))}`;
    console.log('ChatScreen - Joining standardized chat room:', roomId);
    socket.emit('chat:join', { roomId });

    return () => {
      console.log('ChatScreen - Cleaning up socket listeners and leaving room');
      socket.off('new_message', handleNewMessage);
      socket.off('chat:message', handleNewMessage);
      socket.off('mobile_message', handleNewMessage);
      socket.off('message:read', handleMessageRead);
      socket.off('chat:typing', handleTyping);
      
      // Leave chat room
      const roomId = `chat_${Math.min(parseInt(user.id), parseInt(doctorId))}_${Math.max(parseInt(user.id), parseInt(doctorId))}`;
      socket.emit('chat:leave', { roomId });
    };
  }, [socket, doctorId, user?.id, doctorName]);

  const sendMessage = async () => {
    if (!newMessage.trim() || !user) return;

    // Optimistically add message to local state
    const newMessageObj: Message = {
      id: `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      text: newMessage.trim(),
      senderId: user.id,
      senderName: `${user.first_name} ${user.last_name}`,
      timestamp: new Date(),
      isRead: false,
    };

    setMessages(prev => [...prev, newMessageObj]);
    setNewMessage('');

    // Emit message via socket for real-time delivery
    if (socket) {
      const roomId = `chat_${Math.min(parseInt(user.id), parseInt(doctorId))}_${Math.max(parseInt(user.id), parseInt(doctorId))}`;
      
      const payload = {
        roomId,
        receiverId: doctorId,
        messageText: newMessage.trim(),
      };
      
      console.log('ChatScreen - Emitting chat:message via socket', payload);
      socket.emit('chat:message', payload);
    } else {
      console.error('ChatScreen - Socket not connected, message not sent');
      Alert.alert('Error', 'Not connected to chat. Please try again.');
      // Revert optimistic update if socket is not available
      setMessages(prev => prev.filter(msg => msg.id !== newMessageObj.id));
    }
    
    // Scroll to bottom
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  // Handler for manual refresh button
  const handleManualRefresh = () => {
    fetchMessages(false);
  };

  // Helper function to create unique message keys for FlatList
  const createUniqueMessageKey = (message: Message, index: number): string => {
    // Use message ID if available, otherwise create a unique key with index
    if (message.id && message.id !== '') {
      return message.id;
    }
    // Fallback to timestamp + index for messages without IDs
    return `${message.timestamp.getTime()}_${index}`;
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
  console.log('ChatScreen - Socket connected:', isConnected);
  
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
            <Text style={[styles.statusText, { color: isConnected ? '#27ae60' : '#e74c3c' }]}>
              {isConnected ? 'Online' : 'Connecting...'}
            </Text>
            <Text style={{ fontSize: 10, color: '#7f8c8d' }}>
              {messages.length} messages
            </Text>
          </View>
        </View>
        <TouchableOpacity 
          style={styles.moreButton}
          onPress={handleManualRefresh}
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
          keyExtractor={createUniqueMessageKey}
          style={styles.messagesList}
          contentContainerStyle={styles.messagesContent}
          showsVerticalScrollIndicator={false}
          removeClippedSubviews={true}
          maxToRenderPerBatch={10}
          windowSize={10}
          initialNumToRender={20}
          onContentSizeChange={() => {
            // Only auto-scroll if user is near the bottom to prevent flickering
            if (flatListRef.current) {
              flatListRef.current.scrollToEnd({ animated: false });
            }
          }}
          onLayout={() => {
            // Smooth scroll to bottom on layout to prevent flickering
            setTimeout(() => {
              flatListRef.current?.scrollToEnd({ animated: false });
            }, 100);
          }}
        />
      ) : (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Text style={{ fontSize: 16, color: '#64748b', textAlign: 'center' }}>
            No messages yet{'\n'}Start a conversation with Dr. {doctorName}
          </Text>
          <TouchableOpacity 
            style={{ marginTop: 16, padding: 12, backgroundColor: '#3b82f6', borderRadius: 8 }}
            onPress={handleManualRefresh}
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
  // ✅ This container is the key to the fix
  messagesListContainer: {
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

