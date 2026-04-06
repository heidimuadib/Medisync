import { sendPushNotification } from '../api/modules/notifications/notifications.controller.js';
import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';
import { pool } from '../config/database.js';

// Track online users and their socket connections
const onlineUsers = new Map<string, { socketId: string; lastSeen: Date; isTyping: Map<string, boolean> }>();

export default function registerSocketHandlers(io: Server) {
  io.use((socket: any, next: (err?: Error) => void) => {
    try {
      const token = socket.handshake.auth?.token;

      if (!token) {
        console.log('⚠️ Socket connection attempt without token');
        return next(); // Continue without authentication
      }

      const payload = jwt.verify(token, config.jwtSecret) as any;
      console.log('✅ Socket authenticated:', { userId: payload.id, role: payload.role, email: payload.email });

      (socket as any).data = { user: payload };
      next();
    } catch (e) {
      console.error('❌ JWT verification failed for socket:', e);
      next();
    }
  });

  io.on('connection', (socket: Socket) => {
    const user = (socket as any).data?.user;
    console.log('🔌 Socket connection established:', user ? `User ${user.id} (${user.role})` : 'Unauthenticated');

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
        console.log(`👨‍⚕️ Doctor ${user.id} joined room`);
      } else if (user.role === 'STAFF') {
        socket.join('staff:all');
        console.log(`👔 Staff ${user.id} joined room`);
      } else if (user.role === 'PATIENT') {
        socket.join(`patient:${user.id}`);
        console.log(`🧑 Patient ${user.id} joined room`);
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

    socket.on('queue:join', ({ doctorId }: any) => {
      socket.join(`queue:doctor:${doctorId}`);
    });

    socket.on('queue:leave', ({ doctorId }: any) => {
      socket.leave(`queue:doctor:${doctorId}`);
    });

    socket.on('queue:patient:join', ({ patientUserId }: any) => {
      socket.join(`queue:patient:${patientUserId}`);
    });

    socket.on('queue:patient:leave', ({ patientUserId }: any) => {
      socket.leave(`queue:patient:${patientUserId}`);
    });

    // Notification handlers
    socket.on('notifications:join', ({ userId }: any) => {
      socket.join(`notifications:${userId}`);
    });

    socket.on('notifications:leave', ({ userId }: any) => {
      socket.leave(`notifications:${userId}`);
    });

    // Appointment handlers
    socket.on('appointment:join', ({ userId }: any) => {
      socket.join(`appointment:patient:${userId}`);
      socket.join(`appointment:doctor:${userId}`);
    });

    socket.on('appointment:leave', ({ userId }: any) => {
      socket.leave(`appointment:patient:${userId}`);
      socket.leave(`appointment:doctor:${userId}`);
    });

    // Staff and Doctors join global rooms for real-time team notifications
    if (user && (user.role === 'STAFF' || user.role === 'DOCTOR')) {
        socket.join('staff:all');
        socket.join('doctors:all');
        console.log(`[Socket] User ${user.id} (${user.role}) joined team rooms.`);
    }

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

    socket.on('chat:join', ({ roomId }: any) => {
      // Join only the standardized roomId to avoid duplicate deliveries
      socket.join(roomId);
    });

    // Generic join used by some clients (e.g., useContacts) to join user:<id>
    socket.on('join', (data: { room: string }) => {
      const room = data?.room || (data as any);
      if (typeof room === 'string' && room.length > 0 && room.length < 128) {
        if (user) {
          console.log(`[Socket] User ${user.id} joining room: ${room}`);
        }
        socket.join(room);
        
        if (user) {
          // Verify room join
          const rooms = Array.from(socket.rooms);
          console.log(`[Socket] User ${user.id} now in rooms:`, rooms);
        }
      }
    });

    socket.on('chat:leave', ({ roomId }: any) => {
      // Leave only the standardized roomId
      socket.leave(roomId);
    });

    // Handle typing indicators
    socket.on('chat:typing', ({ roomId, isTyping }: any) => {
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

    socket.on('chat:message', async ({ roomId, receiverId, messageText, imageUrl, videoUrl, video_url, fileUrl, fileName, audioUrl, audio_url, duration, sentViaStaffId, forDoctorId }: any) => {
      try {
        const finalAudioUrl = audioUrl || audio_url || null;
        const finalVideoUrl = videoUrl || video_url || null;
        console.log('🔵 chat:message event received:', { roomId, receiverId, messageText: messageText?.substring(0, 50), sentViaStaffId, audioUrl: finalAudioUrl, duration });

        let senderId = (socket as any).data?.user?.id;
        console.log('🔵 senderId from socket.data:', senderId);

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
              console.error('❌ Failed to verify token from auth header:', e);
            }
          }
        }

        if (!senderId) {
          console.error('❌ Unauthenticated socket message attempt - no sender ID');
          return;
        }

        // RESOLVE receiverId to underlying User ID
        try {
          const userCheck = await pool.query('SELECT id FROM users WHERE id = $1', [receiverId]);
          if (userCheck.rows.length === 0) {
            // Check Staff
            const staffCheck = await pool.query('SELECT user_id FROM staff WHERE id = $1', [receiverId]);
            if (staffCheck.rows.length > 0) {
              console.log(`✅ Resolved Receiver Staff ID ${receiverId} to User ID ${staffCheck.rows[0].user_id}`);
              receiverId = staffCheck.rows[0].user_id;
            } else {
              // Check Doctors
              const doctorCheck = await pool.query('SELECT user_id FROM doctors WHERE id = $1', [receiverId]);
              if (doctorCheck.rows.length > 0) {
                console.log(`✅ Resolved Receiver Doctor ID ${receiverId} to User ID ${doctorCheck.rows[0].user_id}`);
                receiverId = doctorCheck.rows[0].user_id;
              } else {
                // Check Patients
                const patientCheck = await pool.query('SELECT user_id FROM patients WHERE id = $1', [receiverId]);
                if (patientCheck.rows.length > 0) {
                  console.log(`✅ Resolved Receiver Patient ID ${receiverId} to User ID ${patientCheck.rows[0].user_id}`);
                  receiverId = patientCheck.rows[0].user_id;
                }
              }
            }
          }
        } catch (err) {
          console.warn('⚠️ Error resolving receiverId for message:', err);
        }

        console.log('✅ Authenticated user, proceeding to save message. SenderId:', senderId, 'ReceiverId:', receiverId);

        // Get sender's and receiver's roles for proper recipient logic (declare outside transaction)
        const rolesQuery = await pool.query('SELECT id, role FROM users WHERE id = ANY($1::uuid[])', [[senderId, receiverId]]);
        const senderRoleRaw = rolesQuery.rows.find((r: any) => r.id === senderId)?.role;
        const receiverRoleRaw = rolesQuery.rows.find((r: any) => r.id === receiverId)?.role;

        // Default to 'patient' or similar if role is missing to prevent crashes, but log warning
        const senderRole = (senderRoleRaw || 'patient').toUpperCase();
        const receiverRole = (receiverRoleRaw || 'patient').toUpperCase();

        if (!senderRoleRaw || !receiverRoleRaw) {
          console.warn('⚠️ Missing roles for chat participants:', { senderId, senderRoleRaw, receiverId, receiverRoleRaw });
        }

        console.log('🔵 Roles (Normalized):', { senderRole, receiverRole });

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
            INSERT INTO messages (sender_id, sent_via_staff_id, content, image_url, video_url, file_url, file_name, audio_url, duration, created_at)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
            RETURNING id, sender_id, sent_via_staff_id, content, image_url, video_url, file_url, file_name, audio_url, duration, created_at
          `;

          console.log('💾 Inserting message:', {
            senderId,
            finalSentViaStaffId,
            messageText: messageText?.substring(0, 50),
            imageUrl: imageUrl ? 'YES' : 'NO',
            videoUrl: finalVideoUrl ? 'YES' : 'NO',
            fileUrl: fileUrl ? 'YES' : 'NO',
            audioUrl: finalAudioUrl ? 'YES' : 'NO'
          });
          const messageResult = await client.query(messageQuery, [
            senderId,
            finalSentViaStaffId || null,
            messageText || null,
            imageUrl || null,
            finalVideoUrl || null,
            fileUrl || null,
            fileName || null,
            finalAudioUrl || null,
            duration || null
          ]);
          savedMessage = messageResult.rows[0];
          console.log('✅ Message saved with ID:', savedMessage.id, 'Image:', !!savedMessage.image_url, 'File:', !!savedMessage.file_url);

          // ✅ CORRECT RECIPIENT LOGIC: Each participant gets their proper role
          const recipients = [];

          // Always add sender (they've read their own message)
          recipients.push({
            user_id: senderId,
            role: senderRole.toUpperCase(),
            is_read: true
          });

          // 🔑 TEAM SYNC LOGIC: If a STAFF or DOCTOR sends a message, it should be marked as READ
          // for ALL other doctors and staff members involved in the message thread.
          const isTeamOutgoing = senderRole === 'STAFF' || senderRole === 'DOCTOR';

          // Add receiver with their correct role
          recipients.push({
            user_id: receiverId,
            role: receiverRole.toUpperCase(),
            // If it's team-outgoing and receiver is also team, it's read
            is_read: isTeamOutgoing && (receiverRole === 'STAFF' || receiverRole === 'DOCTOR')
          });

          // If sent via staff, add staff as recipient
          if (finalSentViaStaffId && finalSentViaStaffId !== senderId && finalSentViaStaffId !== receiverId) {
            recipients.push({
              user_id: finalSentViaStaffId,
              role: 'STAFF',
              is_read: isTeamOutgoing // Always read for team if team sent it
            });
          }

          // TEAM SYNC read-marking logic starts below...

          console.log('👥 Recipients to insert:', recipients);

          // 🔑 TEAM SYNC: If a team member sends a message, mark ALL previous unread messages 
          // in this conversation (from the patient) as READ for the entire team.
          if (isTeamOutgoing) {
            // 🏆 TEAM SYNC: Filter by sender/receiver since room_id column doesn't exist in messages table
            await client.query(`
              UPDATE message_recipients mr
              SET is_read = true, read_at = NOW()
              FROM message_recipients mr_other
              WHERE mr.message_id = mr_other.message_id
              AND (
                (mr.user_id = $1 AND mr_other.user_id = $2) OR
                (mr.user_id = $2 AND mr_other.user_id = $1)
              )
              AND (mr.role = 'STAFF' OR mr.role = 'DOCTOR')
              AND mr.is_read = false
            `, [senderId, receiverId]);
          }

          // Insert all recipients with correct roles
          const recipientQuery = `
            INSERT INTO message_recipients (message_id, user_id, role, is_read, is_deleted)
            VALUES ($1, $2, $3, $4, false)
          `;

          for (const recipient of recipients) {
            await client.query(recipientQuery, [
              savedMessage.id,
              recipient.user_id,
              recipient.role,
              recipient.is_read
            ]);
            console.log('✅ Recipient inserted:', recipient);
          }

          await client.query('COMMIT');
          console.log('✅ Transaction committed successfully');

        } catch (error) {
          await client.query('ROLLBACK');
          console.error('❌ Database error, transaction rolled back:', error);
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
        // 🔑 REAL-TIME MONITORING FIX: 
        // 1. If Patient → Staff: sentViaStaffId = StaffID
        // 2. If Staff → Patient: sentViaStaffId = StaffID (so monitoring doctor sees it)
        // 3. If Doctor → Patient: sentViaStaffId = StaffID
        let inferredStaffId = savedMessage.sent_via_staff_id;
        if (!inferredStaffId) {
            if (senderRole === 'PATIENT' && receiverRole === 'STAFF') inferredStaffId = receiverId;
            else if (senderRole === 'STAFF' && receiverRole === 'PATIENT') inferredStaffId = senderId;
        }

        const messageToEmit = {
          id: savedMessage.id,
          roomId: roomId,
          senderId: savedMessage.sender_id,
          receiverId: receiverId, // Use the receiverId from the event data
          messageText: savedMessage.content,
          imageUrl: savedMessage.image_url,
          videoUrl: savedMessage.video_url,
          video_url: savedMessage.video_url,
          fileUrl: savedMessage.file_url,
          fileName: savedMessage.file_name,
          audioUrl: savedMessage.audio_url,
          audio_url: savedMessage.audio_url, // keep snake_case for mobile fallback
          duration: savedMessage.duration,
          sent_at: timestamp,
          timestamp: timestamp,
          senderName: senderInfo.sender_name,
          senderAvatar: senderInfo.profile_picture_url,
          senderRole: senderRole, // NEW: Include senderRole
          sentViaStaffId: inferredStaffId,
          ts: Date.now()
        };

        // 🏆 TEAM SYNC: If it's a Patient-Staff/Doctor conversation, notify EVERYONE on the team
        // This ensures unread count badges update globally across all staff/doctors.
        const isTeamConversation = (senderRole === 'PATIENT' && (receiverRole === 'STAFF' || receiverRole === 'DOCTOR')) || 
                                    (receiverRole === 'PATIENT' && (senderRole === 'STAFF' || senderRole === 'DOCTOR'));

        if (isTeamConversation) {
            // Collect all unique targets
            const targets = new Set<string>();
            targets.add(String(senderId));
            targets.add(String(receiverId));
            
            const teamRes = await pool.query("SELECT id FROM users WHERE role IN ('DOCTOR', 'STAFF') AND is_active = true");
            teamRes.rows.forEach(r => targets.add(String(r.id)));

            // Emit EXACTLY ONCE across all target rooms to prevent duplicates
            let emitter: any = io;
            for (const uid of targets) {
              emitter = emitter.to(`user:${uid}`);
            }
            if (roomId) emitter = emitter.to(roomId);
            
            emitter.emit('chat:message', messageToEmit);

        } else {
            // General 1-on-1 (e.g. Staff-to-Doctor direct chat)
            io.to(`user:${senderId}`).to(`user:${receiverId}`).to(roomId).emit('chat:message', messageToEmit);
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
    socket.on('chat:read', async ({ messageId, roomId }: any) => {
      if (!user) return;
      try {
        console.log(`[Socket] chat:read event: User ${user.id} (${user.role}) in room ${roomId}`);

        let otherUserId: string | undefined;
        
        if (roomId && typeof roomId === 'string') {
          // Identify participants in the room name
          let participants: string[] = [];
          if (roomId.startsWith('chat_')) {
            participants = roomId.replace('chat_', '').split('_');
          } else {
            participants = roomId.split('-').map(p => p.replace('user:', ''));
          }

          // 🎯 Resolve participants and find the PATIENT.
          // In staff-doctor conversations, the "pivot" for unread counts is the Patient.
          const resolvedWithRoles = await Promise.all(participants.map(async (pid) => {
            try {
              const res = await pool.query('SELECT id, role FROM users WHERE id = $1', [pid]);
              if (res.rows.length > 0) return { id: res.rows[0].id, role: res.rows[0].role.toUpperCase() };
              
              const sCheck = await pool.query('SELECT user_id FROM staff WHERE id = $1', [pid]);
              if (sCheck.rows.length > 0) return { id: sCheck.rows[0].user_id, role: 'STAFF' };
              
              const dCheck = await pool.query('SELECT user_id FROM doctors WHERE id = $1', [pid]);
              if (dCheck.rows.length > 0) return { id: dCheck.rows[0].user_id, role: 'DOCTOR' };
              
              const pCheck = await pool.query('SELECT user_id FROM patients WHERE id = $1', [pid]);
              if (pCheck.rows.length > 0) return { id: pCheck.rows[0].user_id, role: 'PATIENT' };
              
              return { id: pid, role: 'UNKNOWN' };
            } catch { return { id: pid, role: 'UNKNOWN' }; }
          }));

          const patient = resolvedWithRoles.find(p => p.role === 'PATIENT');
          if (patient) {
            otherUserId = patient.id;
            console.log(`[Socket] chat:read - Identified Patient ${otherUserId} as the thread partner.`);
          } else {
            // If no patient (e.g. staff-to-doctor direct chat), just pick the other person
            const currentUserId = String(user.id).toLowerCase();
            const other = resolvedWithRoles.find(p => String(p.id).toLowerCase() !== currentUserId);
            otherUserId = other?.id;
            console.log(`[Socket] chat:read - No patient in room. Partner is ${otherUserId}`);
          }
        }

        if (!otherUserId) {
          console.warn(`[Socket] chat:read - Could not determine otherUserId from roomId: ${roomId}`);
          return;
        }

        const client = await pool.connect();
        try {
          await client.query('BEGIN');

          // 1. Mark my own records as read in this conversation thread
          // We mark messages where I am a recipient AND the chat partner is either:
          // - The sender
          // - The 'sent via' staff member
          // - Also a recipient (part of the same thread)
          await client.query(`
            UPDATE message_recipients 
            SET is_read = true, read_at = NOW() 
            WHERE user_id = $1 
            AND is_read = false
            AND message_id IN (
              SELECT m.id FROM messages m
              LEFT JOIN message_recipients mr2 ON m.id = mr2.message_id
              WHERE (m.sender_id = $2 OR m.sent_via_staff_id = $2 OR mr2.user_id = $2)
            )
          `, [user.id, otherUserId]);

          // 💡 SHARED READ STATE: If I am a DOCTOR or STAFF, mark all messages in this thread 
          // as read for the ENTIRE medical team.
          if (user.role === 'DOCTOR' || user.role === 'STAFF') {
            console.log(`[Socket] chat:read - Team-wide read detected. Marking messages from Partner ${otherUserId} as read for all Team.`);
            await client.query(`
               UPDATE message_recipients
               SET is_read = true, read_at = NOW()
               WHERE is_read = false
               AND user_id IN (SELECT id FROM users WHERE role IN ('STAFF', 'DOCTOR'))
               AND message_id IN (
                  SELECT m.id FROM messages m
                  WHERE (m.sender_id = $1 OR m.sent_via_staff_id = $1 OR EXISTS (
                    SELECT 1 FROM message_recipients mr_party 
                    WHERE mr_party.message_id = m.id AND mr_party.user_id = $1
                  ))
               )
             `, [otherUserId]);
          }

          await client.query('COMMIT');
          console.log(`[Socket] chat:read - Successfully marked messages as read for User ${user.id} in conversation with ${otherUserId}`);
        } catch (e) {
          await client.query('ROLLBACK');
          throw e;
        } finally {
          client.release();
        }

        // 🏆 TEAM SYNC: Notify ALL staff and doctors of this read receipt
        const targets = new Set<string>();
        targets.add(String(otherUserId));

        if (user.role === 'DOCTOR' || user.role === 'STAFF') {
            const teamRes = await pool.query("SELECT id FROM users WHERE role IN ('STAFF', 'DOCTOR') AND is_active = true");
            teamRes.rows.forEach(r => targets.add(String(r.id)));
        }

        const readReceiptData = { 
          messageId, 
          roomId, 
          userId: user.id, 
          role: user.role, 
          contactId: otherUserId 
        };
        
        let emitter: any = io;
        for (const uid of targets) {
          emitter = emitter.to(`user:${uid}`);
        }
        if (roomId) emitter = emitter.to(roomId);
        
        emitter.emit('chat:read_receipt', readReceiptData);

      } catch (error) {
        console.error('Error handling chat:read:', error);
      }
    });

    // --- Call Registry for Continuity ---
    // Key: roomId, Value: { initiatorId, targetId, status: 'ringing'|'active', type: 'audio'|'video' }
    const activeCalls = new Map<string, { initiatorId: string; targetId: string; status: string; type: string }>();

    // --- WebRTC Signaling Events ---
    socket.on('call:initiate', async (data: { targetId: string; offer: any; type: 'audio' | 'video'; sentViaStaffId?: string; sent_via_staff_id?: string; roomId?: string }) => {
      if (!user) return;
      const viaStaffId = data.sentViaStaffId || data.sent_via_staff_id;
      
      // 🔑 Room ID Consistency: Anchor to the Staff-Patient thread for Continuity
      let patientId, staffId;
      if (user.role === 'PATIENT') {
        patientId = user.id;
        staffId = data.targetId; // Patient sees staff as target
      } else if (viaStaffId) {
        // Doctor calling via staff, staff is known
        staffId = viaStaffId;
        // The other participant is the target (patient)
        patientId = data.targetId;
      } else {
        // Direct call or staff calling patient
        staffId = user.role === 'STAFF' ? user.id : data.targetId;
        patientId = user.role === 'PATIENT' ? user.id : data.targetId;
      }

      const roomId = data.roomId || `chat_${[patientId, staffId].sort().join('-')}`;
      
      console.log(`📞 Call initiate from ${user.id} to ${data.targetId} (Room: ${roomId})`);

      // 🔄 Continuity Check: If a call already exists in this conversation
      const existingCall = activeCalls.get(roomId);
      if (existingCall && existingCall.status !== 'ended') {
          // If the NEW initiator is DIFFERENT from the old one, it's a takeover
          if (existingCall.initiatorId !== user.id) {
            const isTeamMemberInitiator = user.role === 'STAFF' || user.role === 'DOCTOR';
            if (isTeamMemberInitiator) {
                console.log(`🔄 Call Continuity: Team member ${user.id} taking over call from ${existingCall.initiatorId} in ${roomId}`);
                
                // 1. Notify the old initiator to end their session
                io.to(`user:${existingCall.initiatorId}`).emit('call:ended', { from: user.id, roomId, wasTakeover: true });
                
                // 2. Clear old session (will be re-registered below)
                activeCalls.delete(roomId);
            }
          } else {
            // Same user initiating again - this is a duplicate or a retry, DO NOT end the call
            console.log(`🔄 Duplicate initiation from same user ${user.id} in ${roomId} - refreshing session`);
            activeCalls.delete(roomId);
          }
      }

      // Register new call session
      activeCalls.set(roomId, {
          initiatorId: user.id,
          targetId: data.targetId,
          status: 'ringing',
          type: data.type
      });

      const targetRoom = io.sockets.adapter.rooms.get(`user:${data.targetId}`);
      console.log(`[Socket] Target room user:${data.targetId} has ${targetRoom ? targetRoom.size : 0} clients`);

      try {
        // Fetch caller info to show on receiver's screen
        const callerQuery = `
          SELECT 
            u.profile_picture_url,
            CASE 
              WHEN u.role = 'PATIENT' THEN COALESCE(p.first_name || ' ' || p.last_name, u.email)
              WHEN u.role = 'DOCTOR' THEN COALESCE(d.first_name || ' ' || d.last_name, u.email)
              WHEN u.role = 'STAFF' THEN COALESCE(s.first_name || ' ' || s.last_name, u.email)
              ELSE u.email
            END as caller_name
          FROM users u
          LEFT JOIN patients p ON u.id = p.user_id AND UPPER((u.role)::text) = 'PATIENT'
          LEFT JOIN doctors d ON u.id = d.user_id AND UPPER((u.role)::text) = 'DOCTOR'
          LEFT JOIN staff s ON u.id = s.user_id AND UPPER((u.role)::text) = 'STAFF'
          WHERE u.id = $1
        `;
        const callerResult = await pool.query(callerQuery, [user.id]);
        const callerInfo = callerResult.rows[0] || {};

        // ➕ TEAM SYNC (SIGNALING): In MediSync, if a Patient calls a Staff/Doctor,
        // we should notify the entire team (Staff + Doctor) so either can pick up.
        const teamSyncQuery = `
          SELECT assigned_doctor_id, user_id as staff_user_id 
          FROM staff 
          WHERE user_id = $1 OR assigned_doctor_id = $1
          LIMIT 1
        `;
        const teamRes = await pool.query(teamSyncQuery, [data.targetId]);
        
        const payload = {
          from: user.id,
          fromName: callerInfo.caller_name || 'Someone',
          fromAvatar: callerInfo.profile_picture_url,
          offer: data.offer,
          type: data.type,
          sentViaStaffId: data.sentViaStaffId || data.sent_via_staff_id,
          roomId: roomId
        };

        if (teamRes.rows.length > 0) {
            const { assigned_doctor_id, staff_user_id } = teamRes.rows[0];
            // Ensure payload knows which staff channel this is for (if not already set)
            if (!payload.sentViaStaffId && staff_user_id) {
              payload.sentViaStaffId = staff_user_id;
            }
            
            if (assigned_doctor_id) io.to(`user:${assigned_doctor_id}`).emit('call:offer', payload);
            if (staff_user_id) io.to(`user:${staff_user_id}`).emit('call:offer', payload);

            // --- PUSH NOTIFICATION SYNC ---
            // Notify team members via push if they are not online
            const pushPayload = {
                type: 'CALL_OFFER',
                roomId,
                from: user.id,
                fromName: payload.fromName,
                offer: data.offer,
                callType: data.type,
                sent_via_staff_id: payload.sentViaStaffId
            };

            if (assigned_doctor_id) {
              sendPushNotification(
                assigned_doctor_id, 
                `Team Call: Incoming ${data.type}`, 
                `${pushPayload.fromName} is calling your team...`, 
                pushPayload, 
                'CHAT_MESSAGE'
              );
            }
            if (staff_user_id) {
              sendPushNotification(
                staff_user_id, 
                `Team Call: Incoming ${data.type}`, 
                `${pushPayload.fromName} is calling your team...`, 
                pushPayload, 
                'CHAT_MESSAGE'
              );
            }
        } else {
            // Standard single-target broadcast for patients or independent users
            io.to(`user:${data.targetId}`).emit('call:offer', payload);

            // --- PUSH NOTIFICATION SYNC ---
            const pushPayload = {
                type: 'CALL_OFFER',
                roomId,
                from: user.id,
                fromName: payload.fromName,
                offer: data.offer,
                callType: data.type,
                sent_via_staff_id: payload.sentViaStaffId
            };

            sendPushNotification(
                data.targetId,
                `Incoming ${data.type.charAt(0).toUpperCase() + data.type.slice(1)} Call`,
                `${pushPayload.fromName} is calling you...`,
                pushPayload,
                'CHAT_MESSAGE'
            );
        }
      } catch (error) {
        console.error('Error fetching caller info:', error);
        io.to(`user:${data.targetId}`).emit('call:offer', {
          from: user.id,
          fromName: 'Someone',
          offer: data.offer,
          type: data.type,
          sentViaStaffId: data.sentViaStaffId || data.sent_via_staff_id,
          roomId: roomId
        });
      }
    });

    /**
     * 🔥 TEAM SYNC: Helper to notify ALL team members (Doctor + Staff) to dismiss UI
     * Ensures consistent state across the entire clinical team regardless of who answers/declines.
     */
    const broadcastToTeam = async (uId: string, currentUserId: string, roomId: string) => {
        if (!uId) return;
        try {
            // Find ALL clinical team members related to this user ID
            const teamQuery = `
              WITH team_lookup AS (
                -- 1. If uId is a doctor (find their user_id via doctors table or users table)
                SELECT user_id as d_user_id FROM doctors WHERE user_id = CAST($1 AS UUID) OR id = CAST($1 AS UUID)
                UNION
                SELECT id as d_user_id FROM users WHERE id = CAST($1 AS UUID) AND role = 'DOCTOR'
                UNION
                -- 2. If uId is staff, get their assigned doctor's user_id
                SELECT assigned_doctor_id as d_user_id FROM staff WHERE user_id = CAST($1 AS UUID)
              ),
              members AS (
                -- Get all staff for those doctors
                SELECT user_id FROM staff WHERE assigned_doctor_id IN (SELECT d_user_id FROM team_lookup)
                UNION
                -- Get the doctors themselves (find by user_id linked to found doctor_user_id group)
                SELECT d_user_id as user_id FROM team_lookup
                UNION
                -- Always include the original uId
                SELECT CAST($1 AS UUID) as user_id
              )
              SELECT DISTINCT user_id FROM members WHERE user_id IS NOT NULL;
            `;
            const teamRes = await pool.query(teamQuery, [uId]);
            const teamUserIds = new Set<string>(teamRes.rows.map(row => String(row.user_id)));

            console.log(`🐞 [DEBUG BACKEND] broadcastToTeam called for uId=${uId}, currentUserId=${currentUserId}. SQL found ${teamUserIds.size} team members.`);

            teamUserIds.forEach(id => {
                // Important: Don't skip the person who triggered it, let them receive the sync too
                // (except for the sender socket who already handled it locally)
                console.log(`🐞 [DEBUG BACKEND] 📡 Synchronizing UI dismissal to user:${id} (origin: ${currentUserId})`);
                io.to(`user:${id}`).emit('call:dismissed', { from: currentUserId, roomId });
            });
        } catch (err) {
            console.error('🐞 [DEBUG BACKEND] broadcastToTeam failed:', err);
        }
    };

    socket.on('call:respond', (data: { targetId: string; answer: any; roomId?: string }) => {
      if (!user) return;
      const roomId = data.roomId || `chat_${[user.id, data.targetId].sort().join('-')}`;
      console.log(`📞 Call respond from ${user.id} to ${data.targetId} (Room: ${roomId})`);

      // 1. Get original session participants if they exist
      const activeCall = activeCalls.get(roomId);
      const originalCaller = activeCall?.initiatorId;
      const originalTarget = activeCall?.targetId;

      if (activeCall) {
          activeCall.status = 'active';
          activeCalls.set(roomId, activeCall);
      }

      // 2. Notify the other side of the answer
      io.to(`user:${data.targetId}`).emit('call:answer', {
        from: user.id,
        answer: data.answer,
        roomId: roomId
      });

      // 3. Notify everyone involved (and their teams) that the "Incoming" state is over
      broadcastToTeam(user.id, user.id, roomId);
      broadcastToTeam(data.targetId, user.id, roomId);
      if (originalCaller) broadcastToTeam(originalCaller, user.id, roomId);
      if (originalTarget) broadcastToTeam(originalTarget, user.id, roomId);

      socket.broadcast.to(`user:${user.id}`).emit('call:dismissed', { from: user.id, roomId });
    });

    socket.on('call:end', (data: { targetId: string; roomId?: string }) => {
        if (!user) return;
        const roomId = data.roomId || `chat_${[user.id, data.targetId].sort().join('-')}`;
        console.log(`📞 [Socket] Call end from ${user.id} to ${data.targetId} (Room: ${roomId})`);
        
        // 1. Get original session participants BEFORE clearing
        const activeCall = activeCalls.get(roomId);
        const originalCaller = activeCall?.initiatorId;
        const originalTarget = activeCall?.targetId;

        // 2. Clear session
        activeCalls.delete(roomId);
        
        // 3. Notify the explicit target
        io.to(`user:${data.targetId}`).emit('call:ended', { from: user.id, roomId });

        // 4. Session-aware broadcast: Identify everyone who was ringing and clear them
        // This solves the Maria/Smith case: if Smith ends Bob's call to Maria, Maria must be notified.
        broadcastToTeam(user.id, user.id, roomId);
        broadcastToTeam(data.targetId, user.id, roomId);
        if (originalCaller) broadcastToTeam(originalCaller, user.id, roomId);
        if (originalTarget) broadcastToTeam(originalTarget, user.id, roomId);

        // Notify this user's other devices
        socket.broadcast.to(`user:${user.id}`).emit('call:dismissed', { from: data.targetId, roomId });
    });

    socket.on('call:ice-candidate', (data: { targetId: string; candidate: any }) => {
      if (!user) return;
      console.log(`[Socket] Emitting ice-candidate to user:${data.targetId}`);
      io.to(`user:${data.targetId}`).emit('call:ice-candidate', {
        from: user.id,
        candidate: data.candidate
      });
    });

    socket.on('call:track-state', (data: { targetId: string; type: 'audio' | 'video'; enabled: boolean }) => {
      if (!user) return;
      console.log(`[Socket] Emitting track-state (${data.type}: ${data.enabled}) to user:${data.targetId}`);
      io.to(`user:${data.targetId}`).emit('call:track-state', {
        from: user.id,
        type: data.type,
        enabled: data.enabled
      });
    });



    // Check if a call is still active
    socket.on('call:check-status', (data: { roomId: string }, callback: (res: { active: boolean }) => void) => {
      const isActive = activeCalls.has(data.roomId);
      console.log(`[Socket] 🔄 Status check for ${data.roomId}: ${isActive ? 'Active' : 'Inactive'}`);
      if (typeof callback === 'function') {
        callback({ active: isActive });
      }
    });

    // --- End WebRTC Signaling ---

    // Handle user activity (for online status)
    socket.on('user:activity', () => {
      if (!user) return;

      const userStatus = onlineUsers.get(user.id);
      if (userStatus) {
        userStatus.lastSeen = new Date();
      }
    });

    socket.on('disconnect', (_reason: string) => {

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