import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { pool } from '../config/database';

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
    console.log('a user connected', socket.id);

    socket.on('queue:join', ({ doctorId }) => socket.join(`queue:doctor:${doctorId}`));
    socket.on('queue:leave', ({ doctorId }) => socket.leave(`queue:doctor:${doctorId}`));
    socket.on('chat:join', ({ roomId }) => socket.join(`chat:dm:${roomId}`));
    socket.on('chat:leave', ({ roomId }) => socket.leave(`chat:dm:${roomId}`));
    
    // Listen for new_message events from the mobile app (for real-time updates)
    socket.on('new_message', (data: any) => {
      console.log('📱 Received new_message event from mobile app:', data);
      // This event is emitted by the mobile app when sending messages
      // The actual message saving is handled by the API endpoint
      // This is just for real-time synchronization
    });

    socket.on('chat:message', async ({ roomId, receiverId, messageText }) => {
      try {
        console.log('=== SOCKET MESSAGE DEBUG ===');
        console.log('Received chat:message event');
        console.log('Room ID:', roomId);
        console.log('Receiver ID:', receiverId);
        console.log('Message Text:', messageText);
        
        const senderId = (socket as any).data?.user?.id;
        console.log('Sender ID from socket data:', senderId);
        console.log('Full socket data:', (socket as any).data);
        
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
        
      } catch (error: any) {
        console.error('❌ Error saving chat message:', error);
        console.error('Error details:', {
          message: error?.message || 'Unknown error',
          stack: error?.stack || 'No stack trace',
          code: error?.code || 'No error code'
        });
      }
    });

    socket.on('disconnect', () => {
      console.log('user disconnected', socket.id);
    });
  });
}