import { io, Socket } from 'socket.io-client';
import { secureStorage } from '../utils/secureStorage';
import { getSocketUrl } from '../utils/networkConfig';

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  receiverId: string;
  content: string;
  timestamp: string;
  isRead: boolean;
  status: 'sending' | 'sent' | 'delivered' | 'read' | 'failed';
}

export interface ChatRoom {
  id: string;
  participantId: string;
  participantName: string;
  lastMessage?: ChatMessage;
  unreadCount: number;
  isOnline: boolean;
  lastSeen?: string;
}

export interface SendMessageData {
  roomId: string;
  receiverId: string;
  messageText: string;
}

class ChatService {
  private socket: Socket | null = null;
  private messageHandlers: Map<string, (message: ChatMessage) => void> = new Map();
  private typingHandlers: Map<string, (isTyping: boolean, userId: string) => void> = new Map();
  private onlineStatusHandlers: Map<string, (isOnline: boolean, userId: string) => void> = new Map();
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;

  async initialize(): Promise<void> {
    try {
      const token = await secureStorage.getItem('access_token');
      if (!token) {
        console.log('ChatService: No access token found');
        return;
      }

      const socketUrl = getSocketUrl();
      console.log('ChatService: Initializing socket connection to:', socketUrl);

      this.socket = io(socketUrl, {
        auth: { token },
        transports: ['websocket', 'polling'],
        timeout: 15000,
        reconnection: true,
        reconnectionAttempts: this.maxReconnectAttempts,
        reconnectionDelay: 2000,
        reconnectionDelayMax: 10000,
        forceNew: false,
        autoConnect: true
      });

      this.setupSocketEventHandlers();
    } catch (error) {
      console.error('ChatService: Failed to initialize:', error);
    }
  }

  private setupSocketEventHandlers(): void {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      console.log('ChatService: Socket connected successfully');
      this.reconnectAttempts = 0;
    });

    this.socket.on('disconnect', (reason) => {
      console.log('ChatService: Socket disconnected:', reason);
    });

    this.socket.on('connect_error', (error) => {
      console.error('ChatService: Socket connection error:', error);
      this.reconnectAttempts++;
      
      if (this.reconnectAttempts >= this.maxReconnectAttempts) {
        console.error('ChatService: Max reconnection attempts reached');
      }
    });

    this.socket.on('reconnect', (attemptNumber) => {
      console.log('ChatService: Socket reconnected after', attemptNumber, 'attempts');
    });

    // Handle incoming messages
    this.socket.on('chat:message', (receivedMessage: any) => {
      console.log('ChatService: Received message:', receivedMessage);
      
      const message: ChatMessage = {
        id: receivedMessage.id,
        senderId: receivedMessage.senderId,
        senderName: receivedMessage.senderName || 'Unknown',
        receiverId: receivedMessage.receiverId,
        content: receivedMessage.messageText || receivedMessage.content,
        timestamp: receivedMessage.sent_at || receivedMessage.timestamp,
        isRead: false,
        status: 'delivered'
      };

      // Notify all registered handlers
      this.messageHandlers.forEach(handler => handler(message));
    });

    // Handle typing indicators
    this.socket.on('chat:typing', (data: { roomId: string; userId: string; isTyping: boolean }) => {
      console.log('ChatService: Typing indicator:', data);
      this.typingHandlers.forEach(handler => handler(data.isTyping, data.userId));
    });

    // Handle online status updates
    this.socket.on('user:online_status', (data: { userId: string; isOnline: boolean; lastSeen?: string }) => {
      console.log('ChatService: Online status update:', data);
      this.onlineStatusHandlers.forEach(handler => handler(data.isOnline, data.userId));
    });

    // Handle message read receipts
    this.socket.on('chat:read_receipt', (data: { messageId: string; readBy: string; roomId: string }) => {
      console.log('ChatService: Read receipt:', data);
      // You can implement read receipt handling here
    });
  }

  // Join a chat room
  joinRoom(roomId: string): void {
    if (this.socket?.connected) {
      console.log('ChatService: Joining room:', roomId);
      this.socket.emit('chat:join', { roomId });
    }
  }

  // Leave a chat room
  leaveRoom(roomId: string): void {
    if (this.socket?.connected) {
      console.log('ChatService: Leaving room:', roomId);
      this.socket.emit('chat:leave', { roomId });
    }
  }

  // Send a message
  sendMessage(data: SendMessageData): void {
    if (this.socket?.connected) {
      console.log('ChatService: Sending message:', data);
      this.socket.emit('chat:message', data);
    } else {
      console.error('ChatService: Socket not connected, cannot send message');
    }
  }

  // Send typing indicator
  sendTypingIndicator(roomId: string, isTyping: boolean): void {
    if (this.socket?.connected) {
      this.socket.emit('chat:typing', { roomId, isTyping });
    }
  }

  // Mark message as read
  markMessageAsRead(messageId: string, roomId: string): void {
    if (this.socket?.connected) {
      this.socket.emit('chat:read', { messageId, roomId });
    }
  }

  // Register message handler
  onMessage(handler: (message: ChatMessage) => void): string {
    const handlerId = `handler_${Date.now()}_${Math.random()}`;
    this.messageHandlers.set(handlerId, handler);
    return handlerId;
  }

  // Unregister message handler
  offMessage(handlerId: string): void {
    this.messageHandlers.delete(handlerId);
  }

  // Register typing handler
  onTyping(handler: (isTyping: boolean, userId: string) => void): string {
    const handlerId = `typing_${Date.now()}_${Math.random()}`;
    this.typingHandlers.set(handlerId, handler);
    return handlerId;
  }

  // Unregister typing handler
  offTyping(handlerId: string): void {
    this.typingHandlers.delete(handlerId);
  }

  // Register online status handler
  onOnlineStatus(handler: (isOnline: boolean, userId: string) => void): string {
    const handlerId = `online_${Date.now()}_${Math.random()}`;
    this.onlineStatusHandlers.set(handlerId, handler);
    return handlerId;
  }

  // Unregister online status handler
  offOnlineStatus(handlerId: string): void {
    this.onlineStatusHandlers.delete(handlerId);
  }

  // Get socket connection status
  isConnected(): boolean {
    return this.socket?.connected || false;
  }

  // Disconnect socket
  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  // Get socket instance (for advanced usage)
  getSocket(): Socket | null {
    return this.socket;
  }
}

// Export singleton instance
export const chatService = new ChatService();
