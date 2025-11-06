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
      
      if (!token) {
        // No token provided, continuing without authentication
        return next(); // Continue without authentication
      }

      const payload = jwt.verify(token, config.jwtSecret) as any;
      // JWT verification successful
      
      (socket as any).data = { user: payload };
      next();
    } catch (e) {
      // JWT verification failed
      // Don't emit an error, just don't authenticate
      next();
    }
  });

  io.on('connection', (socket: Socket) => {
    const user = (socket as any).data?.user;
    // User connected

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
        // Doctor joined room
      } else if (user.role === 'STAFF') {
        socket.join('staff:all');
        // Staff joined room
      } else if (user.role === 'PATIENT') {
        socket.join(`patient:${user.id}`);
        // Patient joined room
      }

      // Broadcast online status to all connected clients
      io.emit('user:online_status', {
        userId: user.id,
        isOnline: true,
        lastSeen: new Date()
      });
    }

    socket.on('queue:join', ({ doctorId }) => {
      socket.join(`queue:doctor:${doctorId}`);
    });

    socket.on('queue:leave', ({ doctorId }) => {
      socket.leave(`queue:doctor:${doctorId}`);
    });

    socket.on('queue:patient:join', ({ patientUserId }) => {
      socket.join(`queue:patient:${patientUserId}`);
    });

    socket.on('queue:patient:leave', ({ patientUserId }) => {
      socket.leave(`queue:patient:${patientUserId}`);
    });

    // Notification handlers
    socket.on('notifications:join', ({ userId }) => {
      socket.join(`notifications:${userId}`);
    });

    socket.on('notifications:leave', ({ userId }) => {
      socket.leave(`notifications:${userId}`);
    });

    // Appointment handlers
    socket.on('appointment:join', ({ userId }) => {
      socket.join(`appointment:patient:${userId}`);
      socket.join(`appointment:doctor:${userId}`);
    });

    socket.on('appointment:leave', ({ userId }) => {
      socket.leave(`appointment:patient:${userId}`);
      socket.leave(`appointment:doctor:${userId}`);
    });

    // Staff join/leave global staff room for real-time notifications
    socket.on('staff:join', () => {
      if (user && user.role === 'STAFF') {
        socket.join('staff:all');
      }
    });
    socket.on('staff:leave', () => {
      if (user && user.role === 'STAFF') {
        socket.leave('staff:all');
      }
    });

    socket.on('chat:join', ({ roomId }) => {
      // Join only the standardized roomId to avoid duplicate deliveries
      socket.join(roomId);
    });

    socket.on('chat:leave', ({ roomId }) => {
      // Leave only the standardized roomId
      socket.leave(roomId);
    });

    // Handle typing indicators
    socket.on('chat:typing', ({ roomId, isTyping }) => {
      if (!user) return;
      // Update typing status for the user
      const userStatus = onlineUsers.get(user.id);
      if (userStatus) {
        userStatus.isTyping.set(roomId, isTyping);
      }
      // Broadcast typing indicator to room
      socket.to(roomId).emit('chat:typing', {
        roomId,
        userId: user.id,
        isTyping
      });
    });

    // Legacy: Listen for new_message events from older clients (to be deprecated)
    socket.on('new_message', (data: any) => {
      const senderId = data.senderId;
      const receiverId = data.receiverId;
      const sortedIds = [senderId, receiverId].sort();
      const roomId = `chat_${sortedIds[0]}_${sortedIds[1]}`;

      io.to(roomId).emit('chat:message', {
        id: data.id,
        senderId: data.senderId,
        receiverId: data.receiverId,
        messageText: data.content,
        sent_at: data.timestamp,
        ts: Date.now()
      });
    });

    // Legacy: Listen for mobile_message events (fallback, to be deprecated)
    socket.on('mobile_message', (data: any) => {
      const senderId = data.senderId;
      const receiverId = data.receiverId;
      const sortedIds = [senderId, receiverId].sort();
      const roomId = `chat_${sortedIds[0]}_${sortedIds[1]}`;

      io.to(roomId).emit('chat:message', {
        id: data.id || `mobile_${Date.now()}`,
        senderId: data.senderId,
        receiverId: data.receiverId,
        messageText: data.content || data.messageText,
        sent_at: data.timestamp || new Date().toISOString(),
        ts: Date.now()
      });
    });

    socket.on('chat:message', async ({ roomId, receiverId, messageText }) => {
      try {
        // chat:message event received
        
        let senderId = (socket as any).data?.user?.id;
        
        // If no sender ID from socket data, try to get from auth headers
        if (!senderId) {
          const authHeader = socket.handshake.headers.authorization;
          if (authHeader && authHeader.startsWith('Bearer ')) {
            try {
              const token = authHeader.substring(7);
              const payload = jwt.verify(token, config.jwtSecret) as any;
              senderId = payload.id;
              // Extracted sender ID from auth header
            } catch (e) {
              // Failed to verify token from auth header
            }
          }
        }
        
        if (!senderId) {
          // Unauthenticated socket message attempt - no sender ID
          return;
        }

        // Authenticated user, proceeding to save message

        // Save message to database
        const query = `
          INSERT INTO messages (sender_id, receiver_id, content, created_at, is_read)
          VALUES ($1, $2, $3, NOW(), false)
          RETURNING id, sender_id, receiver_id, content, created_at, is_read
        `;
        
        
        const result = await pool.query(query, [senderId, receiverId, messageText]);
        
        const savedMessage = result.rows[0];

        // Ensure timestamp is in ISO string format
        const timestamp = savedMessage.created_at 
          ? (savedMessage.created_at instanceof Date 
              ? savedMessage.created_at.toISOString() 
              : new Date(savedMessage.created_at).toISOString())
          : new Date().toISOString();

        // Get sender name and avatar
        const senderQuery = `
          SELECT 
            u.id,
            u.profile_picture_url,
            CASE 
              WHEN u.role = 'PATIENT' THEN COALESCE(p.first_name || ' ' || COALESCE(p.middle_name || ' ', '') || p.last_name, u.email)
              WHEN u.role = 'DOCTOR' THEN COALESCE(d.first_name || ' ' || COALESCE(d.middle_name || ' ', '') || d.last_name, u.email)
              WHEN u.role = 'STAFF' THEN COALESCE(s.first_name || ' ' || COALESCE(s.middle_name || ' ', '') || s.last_name, u.email)
              ELSE u.email
            END as sender_name
          FROM users u
          LEFT JOIN patients p ON u.id = p.user_id AND u.role = 'PATIENT'
          LEFT JOIN doctors d ON u.id = d.user_id AND u.role = 'DOCTOR'
          LEFT JOIN staff s ON u.id = s.user_id AND u.role = 'STAFF'
          WHERE u.id = $1
        `;
        const senderResult = await pool.query(senderQuery, [senderId]);
        const senderInfo = senderResult.rows[0] || {};

        // Emit the saved message with correct format that mobile app expects
        const messageToEmit = {
          id: savedMessage.id,
          senderId: savedMessage.sender_id,
          receiverId: savedMessage.receiver_id,
          messageText: savedMessage.content,
          sent_at: timestamp,
          timestamp: timestamp,
          senderName: senderInfo.sender_name,
          senderAvatar: senderInfo.profile_picture_url,
          ts: Date.now()
        };
        
        // Emit to the single standardized room to prevent duplicates
        io.to(roomId).emit('chat:message', messageToEmit);
        
        // ALSO emit to user rooms so MessagesLayout can receive real-time updates
        io.to(`user:${senderId}`).emit('chat:message', messageToEmit);
        io.to(`user:${receiverId}`).emit('chat:message', messageToEmit);
        
        // Stop typing indicator after sending message
        const userStatus = onlineUsers.get(senderId);
        if (userStatus) {
          userStatus.isTyping.set(roomId, false);
          socket.to(roomId).emit('chat:typing', {
            roomId,
            userId: senderId,
            isTyping: false
          });
        }
        
      } catch (error: any) {
        console.error('Error saving chat message:', error);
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
      // Marking message as read
        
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
        
        // Also emit to user rooms so contacts list can update unread counts
        const messageQuery = await pool.query('SELECT sender_id, receiver_id FROM messages WHERE id = $1', [messageId]);
        if (messageQuery.rows.length > 0) {
          const { sender_id, receiver_id } = messageQuery.rows[0];
          // Emit to both sender and receiver user rooms
          io.to(`user:${sender_id}`).emit('chat:read_receipt', {
            messageId,
            readBy: user.id,
            roomId,
            senderId: sender_id,
            receiverId: receiver_id
          });
          io.to(`user:${receiver_id}`).emit('chat:read_receipt', {
            messageId,
            readBy: user.id,
            roomId,
            senderId: sender_id,
            receiverId: receiver_id
          });
        }
        
        // Message marked as read successfully
      } catch (error) {
        console.error('Error marking message as read:', error);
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
        // Marking user as inactive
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