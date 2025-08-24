import { useEffect, useRef, useState, useCallback } from 'react';
import { chatService, ChatMessage, ChatRoom, SendMessageData } from '../services/chatService';

export const useChat = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isTyping, setIsTyping] = useState<Map<string, boolean>>(new Map());
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());
  
  const messageHandlerRef = useRef<string>('');
  const typingHandlerRef = useRef<string>('');
  const onlineStatusHandlerRef = useRef<string>('');

  // Initialize chat service
  useEffect(() => {
    const initChat = async () => {
      await chatService.initialize();
      
      // Set up event handlers
      messageHandlerRef.current = chatService.onMessage((message) => {
        setMessages(prev => {
          // Check if message already exists
          if (prev.some(msg => msg.id === message.id)) {
            return prev;
          }
          return [...prev, message];
        });
      });

      typingHandlerRef.current = chatService.onTyping((isTyping, userId) => {
        setIsTyping(prev => {
          const newMap = new Map(prev);
          newMap.set(userId, isTyping);
          return newMap;
        });
      });

      onlineStatusHandlerRef.current = chatService.onOnlineStatus((isOnline, userId) => {
        setOnlineUsers(prev => {
          const newSet = new Set(prev);
          if (isOnline) {
            newSet.add(userId);
          } else {
            newSet.delete(userId);
          }
          return newSet;
        });
      });

      // Check connection status
      const checkConnection = () => {
        setIsConnected(chatService.isConnected());
      };

      checkConnection();
      const interval = setInterval(checkConnection, 1000);

      return () => {
        clearInterval(interval);
      };
    };

    initChat();

    return () => {
      // Cleanup handlers
      if (messageHandlerRef.current) {
        chatService.offMessage(messageHandlerRef.current);
      }
      if (typingHandlerRef.current) {
        chatService.offTyping(typingHandlerRef.current);
      }
      if (onlineStatusHandlerRef.current) {
        chatService.offOnlineStatus(onlineStatusHandlerRef.current);
      }
    };
  }, []);

  // Join chat room
  const joinRoom = useCallback((roomId: string) => {
    chatService.joinRoom(roomId);
  }, []);

  // Leave chat room
  const leaveRoom = useCallback((roomId: string) => {
    chatService.leaveRoom(roomId);
  }, []);

  // Send message
  const sendMessage = useCallback((data: SendMessageData) => {
    // Create optimistic message
    const optimisticMessage: ChatMessage = {
      id: `temp_${Date.now()}`,
      senderId: data.receiverId, // This will be updated when we get the real message
      senderName: 'You',
      receiverId: data.receiverId,
      content: data.messageText,
      timestamp: new Date().toISOString(),
      isRead: false,
      status: 'sending'
    };

    setMessages(prev => [...prev, optimisticMessage]);

    // Send via chat service
    chatService.sendMessage(data);

    // Update optimistic message status after a delay
    setTimeout(() => {
      setMessages(prev => 
        prev.map(msg => 
          msg.id === optimisticMessage.id 
            ? { ...msg, status: 'sent' as const }
            : msg
        )
      );
    }, 1000);
  }, []);

  // Send typing indicator
  const sendTypingIndicator = useCallback((roomId: string, isTyping: boolean) => {
    chatService.sendTypingIndicator(roomId, isTyping);
  }, []);

  // Mark message as read
  const markMessageAsRead = useCallback((messageId: string, roomId: string) => {
    chatService.markMessageAsRead(messageId, roomId);
    
    // Update local message status
    setMessages(prev => 
      prev.map(msg => 
        msg.id === messageId 
          ? { ...msg, isRead: true, status: 'read' as const }
          : msg
      )
    );
  }, []);

  // Check if user is typing
  const isUserTyping = useCallback((userId: string) => {
    return isTyping.get(userId) || false;
  }, [isTyping]);

  // Check if user is online
  const isUserOnline = useCallback((userId: string) => {
    return onlineUsers.has(userId);
  }, [onlineUsers]);

  // Get connection status
  const getConnectionStatus = useCallback(() => {
    return {
      isConnected: chatService.isConnected(),
      socket: chatService.getSocket()
    };
  }, []);

  // Disconnect chat service
  const disconnect = useCallback(() => {
    chatService.disconnect();
    setIsConnected(false);
  }, []);

  return {
    // State
    isConnected,
    messages,
    isTyping,
    onlineUsers,
    
    // Actions
    joinRoom,
    leaveRoom,
    sendMessage,
    sendTypingIndicator,
    markMessageAsRead,
    
    // Utilities
    isUserTyping,
    isUserOnline,
    getConnectionStatus,
    disconnect,
    
    // Service instance (for advanced usage)
    chatService
  };
};
