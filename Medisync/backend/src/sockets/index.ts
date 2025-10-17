import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { pool } from '../config/database';

// Track online users and their socket connections
const onlineUsers = new Map<string, { socketId: string; lastSeen: Date; isTyping: Map<string, boolean> }>();

export default function registerSocketHandlers(io: Server) {
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      console.log('🔐 Socket authentication attempt');
      console.log('Token present:', !!token);
      console.log('Socket ID:', socket.id);
      
      if (!token) {
        console.log('⚠️ No token provided, continuing without authentication');
        return next(); // Continue without authentication
      }

      const payload = jwt.verify(token, config.jwtSecret) as any;
      console.log('✅ JWT verification successful');
      console.log('User payload:', { id: payload.id, email: payload.email, role: payload.role });
      
      (socket as any).data = { user: payload };
      next();
    } catch (e) {
      console.log('❌ JWT verification failed:', e);
      // Don't emit an error, just don't authenticate
      next();
    }
  });

  io.on('connection', (socket: Socket) => {
    const user = (socket as any).data?.user;
    console.log('🔌 User connected:', socket.id, user ? `(User: ${user.id})` : '(Unauthenticated)');

    // Track online user
    if (user) {
      onlineUsers.set(user.id, {
        socketId: socket.id,
        lastSeen: new Date(),
        isTyping: new Map()
      });

      // Join role-specific rooms for real-time updates
      if (user.role === 'DOCTOR') {
        socket.join(`doctor:${user.id}`);
        console.log('👨‍⚕️ Doctor joined room:', `doctor:${user.id}`);
      } else if (user.role === 'STAFF') {
        socket.join('staff:all');
        console.log('👥 Staff joined room: staff:all');
      } else if (user.role === 'PATIENT') {
        socket.join(`patient:${user.id}`);
        console.log('👤 Patient joined room:', `patient:${user.id}`);
      }

      // Broadcast online status to all connected clients
      io.emit('user:online_status', {
        userId: user.id,
        isOnline: true,
        lastSeen: new Date()
      });
    }

    socket.on('queue:join', ({ doctorId }) => {
      console.log('📋 User joining queue for doctor:', doctorId);
      console.log('📋 Joining room:', `queue:doctor:${doctorId}`);
      socket.join(`queue:doctor:${doctorId}`);
      console.log('📋 Socket rooms after join:', Array.from(socket.rooms));
    });

    socket.on('queue:leave', ({ doctorId }) => {
      console.log('📋 User leaving queue for doctor:', doctorId);
      socket.leave(`queue:doctor:${doctorId}`);
    });

    socket.on('queue:patient:join', ({ patientUserId }) => {
      console.log('📋 Patient joining personal queue room:', patientUserId);
      socket.join(`queue:patient:${patientUserId}`);
    });

    socket.on('queue:patient:leave', ({ patientUserId }) => {
      console.log('📋 Patient leaving personal queue room:', patientUserId);
      socket.leave(`queue:patient:${patientUserId}`);
    });

    // Notification handlers
    socket.on('notifications:join', ({ userId }) => {
      console.log('🔔 User joining notifications room:', userId);
      socket.join(`notifications:${userId}`);
    });

    socket.on('notifications:leave', ({ userId }) => {
      console.log('🔔 User leaving notifications room:', userId);
      socket.leave(`notifications:${userId}`);
    });

    socket.on('chat:join', ({ roomId }) => {
      console.log('💬 User joining chat room:', roomId);
      
      // Join both room formats for compatibility
      // chat:dm: prefix for web clients, no prefix for mobile clients
      socket.join(`chat:dm:${roomId}`);
      socket.join(roomId);
      
      console.log('✅ User joined rooms:', [`chat:dm:${roomId}`, roomId]);
    });

    socket.on('chat:leave', ({ roomId }) => {
      console.log('💬 User leaving chat room:', roomId);
      
      // Leave both room formats
      socket.leave(`chat:dm:${roomId}`);
      socket.leave(roomId);
      
      console.log('✅ User left rooms:', [`chat:dm:${roomId}`, roomId]);
    });

    // Handle typing indicators
    socket.on('chat:typing', ({ roomId, isTyping }) => {
      if (!user) return;
      
      console.log('⌨️ Typing indicator:', { userId: user.id, roomId, isTyping });
      
      // Update typing status for the user
      const userStatus = onlineUsers.get(user.id);
      if (userStatus) {
        userStatus.isTyping.set(roomId, isTyping);
      }

      // Broadcast typing indicator to room
      socket.to(`chat:dm:${roomId}`).emit('chat:typing', {
        roomId,
        userId: user.id,
        isTyping
      });
    });

    // Legacy: Listen for new_message events from older clients (to be deprecated)
    socket.on('new_message', (data: any) => {
      console.log('📱 Received new_message event from mobile app:', data);
      
      // Create standardized room ID that works for both sender and receiver
      // Always use the format: chat_${sortedIds} for UUID compatibility
      const senderId = data.senderId;
      const receiverId = data.receiverId;
      const sortedIds = [senderId, receiverId].sort();
      const roomId = `chat_${sortedIds[0]}_${sortedIds[1]}`;
      
      console.log('🔧 Standardized room ID:', roomId, 'from sender:', senderId, 'receiver:', receiverId);
      
      // Emit to the standardized room format for all clients
      io.to(`chat:dm:${roomId}`).emit('chat:message', {
        id: data.id,
        senderId: data.senderId,
        receiverId: data.receiverId,
        messageText: data.content,
        sent_at: data.timestamp,
        ts: Date.now()
      });
      
      // Also emit to the room without chat:dm prefix for mobile clients
      io.to(roomId).emit('chat:message', {
        id: data.id,
        senderId: data.senderId,
        receiverId: data.receiverId,
        messageText: data.content,
        sent_at: data.timestamp,
        ts: Date.now()
      });
      
      console.log('✅ Mobile message broadcasted to all clients');
      console.log('📡 Emitted to rooms:', [`chat:dm:${roomId}`, roomId]);
    });

    // Legacy: Listen for mobile_message events (fallback, to be deprecated)
    socket.on('mobile_message', (data: any) => {
      console.log('📱 Received mobile_message event (fallback):', data);
      
      // Create standardized room ID
      const senderId = data.senderId;
      const receiverId = data.receiverId;
      const sortedIds = [senderId, receiverId].sort();
      const roomId = `chat_${sortedIds[0]}_${sortedIds[1]}`;
      
      console.log('🔧 Standardized room ID for mobile:', roomId);
      
      // Broadcast to all clients in the room
      io.to(`chat:dm:${roomId}`).emit('chat:message', {
        id: data.id || `mobile_${Date.now()}`,
        senderId: data.senderId,
        receiverId: data.receiverId,
        messageText: data.content || data.messageText,
        sent_at: data.timestamp || new Date().toISOString(),
        ts: Date.now()
      });
      
      io.to(roomId).emit('chat:message', {
        id: data.id || `mobile_${Date.now()}`,
        senderId: data.senderId,
        receiverId: data.receiverId,
        messageText: data.content || data.messageText,
        sent_at: data.timestamp || new Date().toISOString(),
        ts: Date.now()
      });
      
      console.log('✅ Mobile message broadcasted via fallback event');
    });

    socket.on('chat:message', async ({ roomId, receiverId, messageText }) => {
      try {
        console.log('=== SOCKET MESSAGE DEBUG ===');
        console.log('Received chat:message event');
        console.log('Room ID:', roomId);
        console.log('Receiver ID:', receiverId);
        console.log('Message Text:', messageText);
        
        let senderId = (socket as any).data?.user?.id;
        console.log('Sender ID from socket data:', senderId);
        console.log('Full socket data:', (socket as any).data);
        
        // If no sender ID from socket data, try to get from auth headers
        if (!senderId) {
          const authHeader = socket.handshake.headers.authorization;
          if (authHeader && authHeader.startsWith('Bearer ')) {
            try {
              const token = authHeader.substring(7);
              const payload = jwt.verify(token, config.jwtSecret) as any;
              senderId = payload.id;
              console.log('✅ Extracted sender ID from auth header:', senderId);
            } catch (e) {
              console.log('❌ Failed to verify token from auth header:', e);
            }
          }
        }
        
        if (!senderId) {
          console.log('❌ Unauthenticated socket message attempt - no sender ID');
          return;
        }

        console.log('✅ Authenticated user, proceeding to save message');
        console.log('Database pool status:', pool.totalCount, 'total,', pool.idleCount, 'idle,', pool.waitingCount, 'waiting');

        // Save message to database
        const query = `
          INSERT INTO messages (sender_id, receiver_id, content, created_at, is_read)
          VALUES ($1, $2, $3, NOW(), false)
          RETURNING id, sender_id, receiver_id, content, created_at, is_read
        `;
        
        console.log('Executing query:', query);
        console.log('Query parameters:', [senderId, receiverId, messageText]);
        
        const result = await pool.query(query, [senderId, receiverId, messageText]);
        console.log('✅ Database query successful');
        console.log('Query result:', result.rows);
        
        const savedMessage = result.rows[0];
        console.log('Saved message:', savedMessage);

        // Emit the saved message with correct format that mobile app expects
        const messageToEmit = {
          id: savedMessage.id,
          senderId: savedMessage.sender_id,
          receiverId: savedMessage.receiver_id,
          messageText: savedMessage.content,
          sent_at: savedMessage.created_at,
          ts: Date.now()
        };
        
        console.log('Emitting message:', messageToEmit);
        io.to(`chat:dm:${roomId}`).emit('chat:message', messageToEmit);
        console.log('✅ Message emitted successfully');
        console.log('=== END SOCKET MESSAGE DEBUG ===');
        
        // Stop typing indicator after sending message
        const userStatus = onlineUsers.get(senderId);
        if (userStatus) {
          userStatus.isTyping.set(roomId, false);
          socket.to(`chat:dm:${roomId}`).emit('chat:typing', {
            roomId,
            userId: senderId,
            isTyping: false
          });
        }
        
      } catch (error: any) {
        console.error('❌ Error saving chat message:', error);
        console.error('Error details:', {
          message: error?.message || 'Unknown error',
          stack: error?.stack || 'No stack trace',
          code: error?.code || 'No error code'
        });
      }
    });

    // Handle message read receipts
    socket.on('chat:read', async ({ messageId, roomId }) => {
      if (!user) return;
      
      try {
        console.log('📖 Marking message as read:', { messageId, roomId, userId: user.id });
        
        // Update message as read in database
        const query = `
          UPDATE messages 
          SET is_read = true, read_at = NOW() 
          WHERE id = $1 AND receiver_id = $2
        `;
        
        await pool.query(query, [messageId, user.id]);
        
        // Broadcast read receipt to room
        io.to(`chat:dm:${roomId}`).emit('chat:read_receipt', {
          messageId,
          readBy: user.id,
          roomId
        });
        
        console.log('✅ Message marked as read successfully');
      } catch (error) {
        console.error('❌ Error marking message as read:', error);
      }
    });

    // Handle user activity (for online status)
    socket.on('user:activity', () => {
      if (!user) return;
      
      const userStatus = onlineUsers.get(user.id);
      if (userStatus) {
        userStatus.lastSeen = new Date();
      }
    });

    socket.on('disconnect', (reason) => {
      console.log('🔌 User disconnected:', socket.id, reason);
      
      // Update offline status
      if (user) {
        onlineUsers.delete(user.id);
        
        // Broadcast offline status to all connected clients
        io.emit('user:online_status', {
          userId: user.id,
          isOnline: false,
          lastSeen: new Date()
        });
      }
    });
  });

  // Periodically clean up inactive users and broadcast online status
  setInterval(() => {
    const now = new Date();
    const inactiveThreshold = 5 * 60 * 1000; // 5 minutes
    
    for (const [userId, userStatus] of onlineUsers.entries()) {
      if (now.getTime() - userStatus.lastSeen.getTime() > inactiveThreshold) {
        console.log('🕐 Marking user as inactive:', userId);
        onlineUsers.delete(userId);
        
        io.emit('user:online_status', {
          userId,
          isOnline: false,
          lastSeen: userStatus.lastSeen
        });
      }
    }
  }, 60000); // Check every minute
}