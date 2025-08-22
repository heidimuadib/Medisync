import { Server } from 'socket.io';

class SocketService {
  private io: Server | null = null;

  setIO(io: Server) {
    this.io = io;
    console.log('🔌 Socket.IO service initialized with server instance');
    console.log('🔌 Connected clients:', io.engine.clientsCount);
  }

  // Broadcast a new message to all connected clients
  broadcastNewMessage(message: {
    id: string;
    sender_id: string;
    receiver_id: string;
    content: string;
    created_at: string;
    is_read: boolean;
  }) {
    if (!this.io) {
      console.log('Socket.IO not initialized, cannot broadcast message');
      return;
    }

    try {
      // Create the message object that matches what the mobile app expects
      const messageToEmit = {
        id: message.id,
        content: message.content,
        senderId: message.sender_id,
        receiverId: message.receiver_id,
        timestamp: message.created_at,
        isRead: message.is_read,
        ts: Date.now()
      };

      console.log('🔔 Broadcasting new message via Socket.IO:', messageToEmit);
      
      // Emit to all connected clients (they can filter on their end)
      this.io.emit('new_message', messageToEmit);
      
      // Also emit to specific room if needed
      const roomId = `chat_${message.sender_id}_${message.receiver_id}`;
      this.io.to(roomId).emit('new_message', messageToEmit);
      
      console.log('✅ Message broadcasted successfully');
    } catch (error) {
      console.error('❌ Error broadcasting message via Socket.IO:', error);
    }
  }

  // Get connected clients count
  getConnectedClientsCount(): number {
    if (!this.io) return 0;
    return this.io.engine.clientsCount;
  }

  // Get all connected socket IDs
  getConnectedSocketIds(): string[] {
    if (!this.io) return [];
    return Array.from(this.io.sockets.sockets.keys());
  }
}

// Export singleton instance
export const socketService = new SocketService();
