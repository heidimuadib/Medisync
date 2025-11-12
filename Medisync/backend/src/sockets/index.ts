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

      // Always join a unified user room for cross-role events
      socket.join(`user:${user.id}`);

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

    // Generic join used by some clients (e.g., useContacts) to join user:<id>
    socket.on('join', ({ room }) => {
      if (typeof room === 'string' && room.length > 0 && room.length < 128) {
        socket.join(room);
      }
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

    socket.on('chat:message', async ({ roomId, receiverId, messageText, sentViaStaffId, forDoctorId }) => {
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

        // Get sender's and receiver's roles for proper recipient logic (declare outside transaction)
        const rolesQuery = await pool.query('SELECT id, role FROM users WHERE id = ANY($1::uuid[])', [[senderId, receiverId]]);
        const senderRole = rolesQuery.rows.find((r: any) => r.id === senderId)?.role;
        const receiverRole = rolesQuery.rows.find((r: any) => r.id === receiverId)?.role;

        // Save message to database using NEW clean structure
        const client = await pool.connect();
        let savedMessage;
        
        try {
          await client.query('BEGIN');
          
          // senderRole and receiverRole are already declared above
          
          // ✅ CORRECT LOGIC: sent_via_staff_id should ONLY be set when DOCTOR sends via staff
          // - Doctor → Patient (via Staff): sent_via_staff_id = staff_id ✅
          // - Staff → Patient: sent_via_staff_id = NULL ✅
          // - Patient → Staff: sent_via_staff_id = NULL ✅
          const finalSentViaStaffId = sentViaStaffId || null;
          
          // Insert into clean messages table
          const messageQuery = `
            INSERT INTO messages (sender_id, sent_via_staff_id, content, created_at)
            VALUES ($1, $2, $3, NOW())
            RETURNING id, sender_id, sent_via_staff_id, content, created_at
          `;
          
          const messageResult = await client.query(messageQuery, [senderId, finalSentViaStaffId || null, messageText]);
          savedMessage = messageResult.rows[0];
          
          // ✅ CORRECT RECIPIENT LOGIC: Each participant gets their proper role
          // Patient sends to Staff: patient (read), staff (unread), doctor (unread)
          // Staff sends to Patient: staff (read), patient (unread), doctor (unread)
          // Doctor sends via Staff: doctor (read), staff (unread), patient (unread)
          
          const recipients = [];
          
          // Always add sender (they've read their own message)
          recipients.push({
            user_id: senderId,
            role: senderRole.toLowerCase(),
            is_read: true
          });
          
          // Add receiver with their correct role
          recipients.push({
            user_id: receiverId,
            role: receiverRole.toLowerCase(),
            is_read: false
          });
          
          // If sent via staff, add staff as recipient (unless they're already added)
          if (finalSentViaStaffId && finalSentViaStaffId !== senderId && finalSentViaStaffId !== receiverId) {
            recipients.push({
              user_id: finalSentViaStaffId,
              role: 'staff',
              is_read: false
            });
          }
          
          // For staff↔patient conversations, always include the doctor
          // This ensures doctor can see all messages in staff conversations
          if ((senderRole === 'STAFF' && receiverRole === 'PATIENT') ||
              (senderRole === 'PATIENT' && receiverRole === 'STAFF')) {
            
            // Find the doctor associated with this staff
            const doctorQuery = await client.query(`
              SELECT DISTINCT u.id
              FROM users u
              WHERE u.role = 'DOCTOR'
              LIMIT 1
            `);
            
            if (doctorQuery.rows.length > 0) {
              const doctorId = doctorQuery.rows[0].id;
              // Only add if not already in recipients
              if (!recipients.some(r => r.user_id === doctorId)) {
                recipients.push({
                  user_id: doctorId,
                  role: 'doctor',
                  is_read: false
                });
              } else {
                
              }
            } else {
              
            }
          }
          
          // Insert all recipients with correct roles
          const recipientQuery = `
            INSERT INTO message_recipients (message_id, user_id, role, is_read)
            VALUES ($1, $2, $3, $4)
          `;
          
          for (const recipient of recipients) {
            await client.query(recipientQuery, [
              savedMessage.id,
              recipient.user_id,
              recipient.role,
              recipient.is_read
            ]);
            
          }
          
          await client.query('COMMIT');
          
          
        } catch (error) {
          await client.query('ROLLBACK');
          throw error;
        } finally {
          client.release();
        }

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

        // Emit the saved message with correct format that mobile app expects (NEW CLEAN STRUCTURE)
        const messageToEmit = {
          id: savedMessage.id,
          senderId: savedMessage.sender_id,
          receiverId: receiverId, // Use the receiverId from the event data
          messageText: savedMessage.content,
          sent_at: timestamp,
          timestamp: timestamp,
          senderName: senderInfo.sender_name,
          senderAvatar: senderInfo.profile_picture_url,
          sentViaStaffId: savedMessage.sent_via_staff_id, // NEW: Include sent_via_staff_id
          ts: Date.now()
        };
        
        // Emit to the single standardized room to prevent duplicates
        io.to(roomId).emit('chat:message', messageToEmit);
        
        // ALSO emit to user rooms so MessagesLayout can receive real-time updates
        io.to(`user:${senderId}`).emit('chat:message', messageToEmit);
        io.to(`user:${receiverId}`).emit('chat:message', messageToEmit);
        
        // IMPORTANT: Notify doctors when staff or patient sends messages in their conversations
        // This handles both: staff→patient AND patient→staff messages
        
        // Get sender and receiver roles (already declared above)
        // senderRole and receiverRole are already available from above
        
        // Case 1: STAFF sends to PATIENT - notify doctors who are recipients of this message
        if (senderRole === 'STAFF' && receiverRole === 'PATIENT') {
          // Get all doctors who are recipients of this message (we added them as recipients above)
          const doctorsResult = await pool.query(`
            SELECT DISTINCT mr.user_id as doctor_id
            FROM message_recipients mr
            JOIN users u ON u.id = mr.user_id AND u.role = 'DOCTOR'
            WHERE mr.message_id = $1
          `, [savedMessage.id]);

          for (const row of doctorsResult.rows) {
            io.to(`user:${row.doctor_id}`).emit('chat:message', messageToEmit);
          }
        }
        
        // Case 2: PATIENT sends to STAFF - notify doctors who are recipients of this message
        if (senderRole === 'PATIENT' && receiverRole === 'STAFF') {
          // Get all doctors who are recipients of this message (we added them as recipients above)
          const doctorsResult = await pool.query(`
            SELECT DISTINCT mr.user_id as doctor_id
            FROM message_recipients mr
            JOIN users u ON u.id = mr.user_id AND u.role = 'DOCTOR'
            WHERE mr.message_id = $1
          `, [savedMessage.id]);

          for (const row of doctorsResult.rows) {
            io.to(`user:${row.doctor_id}`).emit('chat:message', messageToEmit);
          }
        }
        
        // Case 3: DOCTOR sends via staff - notify the staff member
        if (senderRole === 'DOCTOR' && savedMessage.sent_via_staff_id) {
          io.to(`user:${savedMessage.sent_via_staff_id}`).emit('chat:message', messageToEmit);
        }
        
        // Case 4: If forDoctorId is set (legacy support)
        if (forDoctorId) {
          io.to(`user:${forDoctorId}`).emit('chat:message', messageToEmit);
        }
        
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

    // Handle message read receipts with SHARED DOCTOR-STAFF READ STATE
    socket.on('chat:read', async ({ messageId, roomId }) => {
      if (!user) return;
      
      try {
        
        
        // Get user's role to determine shared read logic
        const userRoleQuery = await pool.query('SELECT role FROM users WHERE id = $1', [user.id]);
        const userRole = userRoleQuery.rows[0]?.role;
        
        // Get message details including sent_via_staff_id
        const messageQuery = await pool.query(`
          SELECT m.id, m.sender_id, m.sent_via_staff_id
          FROM messages m
          WHERE m.id = $1
        `, [messageId]);
        
        if (messageQuery.rows.length === 0) {
          console.error('Message not found:', messageId);
          return;
        }
        
        const message = messageQuery.rows[0];
        
        
        // Check current recipients and their read status
        const currentRecipients = await pool.query(`
          SELECT mr.user_id, mr.role, mr.is_read, u.email
          FROM message_recipients mr
          JOIN users u ON u.id = mr.user_id
          WHERE mr.message_id = $1
        `, [messageId]);
        
        
        
        const usersToMarkAsRead: string[] = [user.id]; // Always include the current user
        
        // 🔑 SHARED READ STATE LOGIC: Doctor and Staff act as one
        if (userRole === 'DOCTOR') {
          // If message has an explicit sent_via_staff_id link, mark that staff
          if (message.sent_via_staff_id) {
            usersToMarkAsRead.push(message.sent_via_staff_id);
          }
          // Also mark ALL staff recipients of this message (covers patient→staff messages without sent_via_staff_id)
          const staffRecipients = await pool.query(`
            SELECT mr.user_id
            FROM message_recipients mr
            JOIN users u ON u.id = mr.user_id AND u.role = 'STAFF'
            WHERE mr.message_id = $1
          `, [messageId]);
          for (const row of staffRecipients.rows) {
            if (!usersToMarkAsRead.includes(row.user_id)) {
              usersToMarkAsRead.push(row.user_id);
            }
          }
        } else if (userRole === 'STAFF') {
          // Staff is reading - find all doctors linked to this conversation via this staff
          // This includes doctors who:
          // 1. Sent messages via this staff (sent_via_staff_id = staff.id)
          // 2. Are recipients of messages in this staff's conversations
          const doctorsQuery = await pool.query(`
            SELECT DISTINCT u.id as doctor_id
            FROM message_recipients mr
            JOIN users u ON u.id = mr.user_id AND u.role = 'DOCTOR'
            WHERE mr.message_id = $1
          `, [messageId]);
          
          for (const row of doctorsQuery.rows) {
            usersToMarkAsRead.push(row.doctor_id);
          }
        }
        
        
        
        // Update message as read for all relevant users (doctor + staff shared state)
        const updateQuery = `
          UPDATE message_recipients 
          SET is_read = true, read_at = NOW() 
          WHERE message_id = $1 AND user_id = ANY($2::uuid[])
        `;
        
        const updateResult = await pool.query(updateQuery, [messageId, usersToMarkAsRead]);
        
        // Verify the update worked
        const verifyRecipients = await pool.query(`
          SELECT mr.user_id, mr.role, mr.is_read, u.email
          FROM message_recipients mr
          JOIN users u ON u.id = mr.user_id
          WHERE mr.message_id = $1
        `, [messageId]);
        
        
        
        // Get all recipients for this message to emit to correct rooms
        const recipientsQuery = await pool.query(`
          SELECT DISTINCT mr.user_id, m.sender_id
          FROM message_recipients mr
          JOIN messages m ON m.id = mr.message_id
          WHERE mr.message_id = $1
        `, [messageId]);
        
        const allUserIds = new Set<string>();
        recipientsQuery.rows.forEach((row: any) => {
          allUserIds.add(String(row.user_id));
          allUserIds.add(String(row.sender_id));
        });
        
        // Broadcast read receipt to all involved users (including shared doctor-staff)
        const readReceiptPayload = {
          messageId,
          readBy: user.id,
          roomId,
          markedForUsers: usersToMarkAsRead, // NEW: indicates which users got marked as read
          sharedRead: usersToMarkAsRead.length > 1 // NEW: flag indicating shared read state
        };
        
        // Emit to all user rooms (doctor, staff, patient)
        for (const userId of allUserIds) {
          io.to(`user:${userId}`).emit('chat:read_receipt', readReceiptPayload);
        }
        
        // Also emit to the chat room itself
        io.to(roomId).emit('chat:read_receipt', readReceiptPayload);
        
        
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