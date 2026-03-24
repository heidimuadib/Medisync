import { Server } from 'socket.io';
import { pool } from '../config/database.js';

class SocketService {
  private io: Server | null = null;
  private roomConnections: Map<string, Set<string>> = new Map(); // Track room members
  private readonly MAX_ROOMS = 10000; // Limit room connections
  private readonly MAX_MEMBERS_PER_ROOM = 100; // Limit members per room

  setIO(io: Server) {
    this.io = io;
    // Socket.IO service initialized

    // Set up connection tracking
    this.setupConnectionTracking();

    // Set up memory management
    this.setupMemoryManagement();
  }

  getIO(): Server | null {
    return this.io;
  }

  private setupConnectionTracking() {
    if (!this.io) return;

    this.io.on('connection', (socket: any) => {
      // client connected

      // Track room joins
      socket.on('chat:join', (data: { roomId: string }) => {
        if (data.roomId) {
          socket.join(data.roomId);
          this.trackRoomConnection(data.roomId, socket.id);
        }
      });

      // Track room leaves
      socket.on('chat:leave', (data: { roomId: string }) => {
        if (data.roomId) {
          socket.leave(data.roomId);
          this.untrackRoomConnection(data.roomId, socket.id);
        }
      });

      // Generic room join/leave for queue updates
      socket.on('join', (data: { room: string }) => {
        if (data.room) {
          socket.join(data.room);
          this.trackRoomConnection(data.room, socket.id);
        }
      });

      socket.on('leave', (data: { room: string }) => {
        if (data.room) {
          socket.leave(data.room);
          this.untrackRoomConnection(data.room, socket.id);
        }
      });

      // Handle disconnection
      socket.on('disconnect', () => {
        // client disconnected
        this.cleanupSocketConnections(socket.id);
      });
    });
  }

  private setupMemoryManagement() {
    // Clean up memory every 5 minutes
    setInterval(() => {
      this.cleanupMemory();
    }, 5 * 60 * 1000);
  }

  private cleanupMemory() {
    // Limit total rooms
    if (this.roomConnections.size > this.MAX_ROOMS) {
      const rooms = Array.from(this.roomConnections.keys());
      const excessRooms = rooms.slice(this.MAX_ROOMS);
      excessRooms.forEach(roomId => {
        this.roomConnections.delete(roomId);
      });
    }

    // Limit members per room
    this.roomConnections.forEach((members, roomId) => {
      if (members.size > this.MAX_MEMBERS_PER_ROOM) {
        const memberArray = Array.from(members);
        const excessMembers = memberArray.slice(this.MAX_MEMBERS_PER_ROOM);
        excessMembers.forEach(socketId => {
          members.delete(socketId);
        });
      }
    });
  }

  private trackRoomConnection(roomId: string, socketId: string) {
    // Prevent memory overflow
    if (this.roomConnections.size >= this.MAX_ROOMS) {
      console.warn(`⚠️ Maximum rooms limit reached (${this.MAX_ROOMS}), skipping room ${roomId}`);
      return;
    }

    if (!this.roomConnections.has(roomId)) {
      this.roomConnections.set(roomId, new Set());
    }

    const room = this.roomConnections.get(roomId)!;
    if (room.size >= this.MAX_MEMBERS_PER_ROOM) {
      console.warn(`⚠️ Maximum members limit reached for room ${roomId} (${this.MAX_MEMBERS_PER_ROOM})`);
      return;
    }

    room.add(socketId);
  }

  private untrackRoomConnection(roomId: string, socketId: string) {
    const connections = this.roomConnections.get(roomId);
    if (connections) {
      connections.delete(socketId);
      if (connections.size === 0) {
        this.roomConnections.delete(roomId);
      }
    }
  }

  private cleanupSocketConnections(socketId: string) {
    for (const [roomId, connections] of this.roomConnections.entries()) {
      if (connections.has(socketId)) {
        connections.delete(socketId);
        if (connections.size === 0) {
          this.roomConnections.delete(roomId);
        }
      }
    }
  }

  // Optimized message broadcasting - only to relevant room members (NEW CLEAN STRUCTURE)
  async broadcastNewMessage(message: {
    id: string;
    sender_id: string;
    sent_via_staff_id?: string;
    content: string;
    image_url?: string;
    video_url?: string;
    file_url?: string;
    file_name?: string;
    audio_url?: string;
    duration?: number;
    created_at: string;
  }) {
    if (!this.io) {
      // Socket.IO not initialized
      return;
    }

    try {
      // Look up recipients so we can include receiverId and emit to correct rooms
      const recRes = await pool.query(
        'SELECT user_id, role FROM message_recipients WHERE message_id = $1',
        [message.id]
      );
      const recipientIds: string[] = recRes.rows.map((r: any) => String(r.user_id));
      const recipientsWithRoles: Array<{ user_id: string; role: string }> = recRes.rows.map((r: any) => ({ user_id: String(r.user_id), role: String(r.role || '').toLowerCase() }));
      const senderIdStr = String(message.sender_id);
      // Prefer patient as primary other participant; else any non-sender
      const patientRecipient = recipientsWithRoles.find(r => r.role === 'patient' && r.user_id !== senderIdStr)?.user_id;
      const firstOther = patientRecipient || recipientIds.find((rid) => rid !== senderIdStr) || recipientIds[0] || '';

      // Find staff recipient to use as fallback for sentViaStaffId
      const staffRecipient = recipientsWithRoles.find(r => r.role === 'staff')?.user_id;

      // Find sender role - look in recipients first, but fallback to a fresh DB query if not found
      let senderRoleRaw = recipientsWithRoles.find(r => r.user_id === senderIdStr)?.role;
      if (!senderRoleRaw) {
        const uRes = await pool.query('SELECT role FROM users WHERE id = $1', [senderIdStr]);
        senderRoleRaw = uRes.rows[0]?.role;
      }
      const senderRole = (senderRoleRaw || 'patient').toUpperCase();

      // Create the message object that matches what the mobile app expects (NEW CLEAN STRUCTURE)
      const messageToEmit = {
        id: message.id,
        content: message.content,
        messageText: message.content,
        imageUrl: message.image_url,
        videoUrl: (message as any).video_url || (message as any).videoUrl,
        fileUrl: (message as any).file_url || (message as any).fileUrl,
        fileName: (message as any).file_name || (message as any).fileName,
        audioUrl: (message as any).audio_url || (message as any).audioUrl,
        duration: (message as any).duration,
        senderId: senderIdStr,
        senderRole: senderRole,
        receiverId: firstOther,
        sentViaStaffId: message.sent_via_staff_id || staffRecipient,
        timestamp: message.created_at,
        ts: Date.now(),
      } as any;

      // Deduplicate recipients: Combine sender and all recipient IDs
      const allRecipientIds = new Set<string>();
      allRecipientIds.add(String(senderIdStr));
      recipientIds.forEach(id => allRecipientIds.add(String(id)));

      // Emit EXACTLY ONCE to all target user rooms to prevent duplicates
      if (allRecipientIds.size > 0) {
        let emitter: any = this.io;
        for (const rid of allRecipientIds) {
          emitter = emitter.to(`user:${rid}`);
        }
        emitter.emit('chat:message', messageToEmit);
      }



    } catch (error) {
      console.error('❌ Error broadcasting message via Socket.IO:', error);
    }
  }

  // Broadcast when an appointment is created by a patient
  broadcastAppointmentCreated(appointment: any) {
    if (!this.io) {
      // Socket.IO not initialized
      return;
    }

    try {
      const payload = {
        ...appointment,
        ts: Date.now(),
      };

      // 1. Notify all staff dashboards (global broadcast)
      this.io.emit('appointment:created', payload);

      // 2. Identify Target IDs (handles both flat and nested formats)
      const apt = appointment.appointment || appointment;
      
      const doctorId = String(
        apt.doctor?.id || 
        apt.doctorId || 
        apt.doctor_id || 
        ''
      );
      
      const doctorUserId = String(
        apt.doctor?.userId || 
        apt.doctor_user_id || 
        ''
      );

      const patientUserId = String(
        apt.patient?.userId || 
        apt.patientUserId || 
        apt.patient_user_id || 
        apt.userId || 
        apt.user_id || 
        ''
      );

      // 3. Notify the specific doctor room if doctorId is present
      // We emit to BOTH 'doctor:ID' and 'user:doctorUserId' to be safe
      if (doctorId && doctorId !== 'null' && doctorId !== 'undefined') {
        this.io.to(`doctor:${doctorId}`).emit('appointment:created', payload);
      }
      if (doctorUserId && doctorUserId !== 'null' && doctorUserId !== 'undefined') {
        this.io.to(`user:${doctorUserId}`).emit('appointment:created', payload);
      }

      // 4. Notify patient user room if available
      if (patientUserId && patientUserId !== 'null' && patientUserId !== 'undefined') {
        this.io.to(`user:${patientUserId}`).emit('appointment:created', payload);
        // Also emit to the specialized appointment room
        this.io.to(`appointment:patient:${patientUserId}`).emit('appointment:created', payload);
      }

    } catch (error) {
      console.error('❌ Error broadcasting appointment created:', error);
    }
  }

  // Broadcast when an appointment is updated (approved/rejected/cancelled/etc)
  broadcastAppointmentUpdated(update: any) {
    if (!this.io) {
      // Socket.IO not initialized
      return;
    }

    try {
      const payload = {
        ...update,
        ts: Date.now(),
      };

      // Global broadcast
      this.io.emit('appointment:updated', payload);

      // Identify Target IDs
      const apt = update.appointment || update;
      
      const doctorId = String(
        apt.doctor?.id || 
        apt.doctorId || 
        apt.doctor_id || 
        ''
      );
      
      const doctorUserId = String(
        apt.doctor?.userId || 
        apt.doctor_user_id || 
        ''
      );

      const patientUserId = String(
        apt.patient?.userId || 
        apt.patientUserId || 
        apt.patient_user_id || 
        apt.userId || 
        apt.user_id || 
        ''
      );

      if (doctorId && doctorId !== 'null' && doctorId !== 'undefined') {
        this.io.to(`doctor:${doctorId}`).emit('appointment:updated', payload);
      }
      if (doctorUserId && doctorUserId !== 'null' && doctorUserId !== 'undefined') {
        this.io.to(`user:${doctorUserId}`).emit('appointment:updated', payload);
      }

      if (patientUserId && patientUserId !== 'null' && patientUserId !== 'undefined') {
        this.io.to(`user:${patientUserId}`).emit('appointment:updated', payload);
        this.io.to(`appointment:patient:${patientUserId}`).emit('appointment:updated', payload);
      }

    } catch (error) {
      console.error('❌ Error broadcasting appointment updated:', error);
    }
  }

  // Broadcast profile picture update to all connected clients
  broadcastProfileUpdate(userId: string, profilePictureUrl: string) {
    if (!this.io) {
      // Socket.IO not initialized
      return;
    }

    try {
      const profileUpdate = {
        userId,
        profilePictureUrl,
        timestamp: new Date().toISOString(),
        ts: Date.now()
      };

      // Broadcast to all connected clients
      this.io.emit('user:profile_update', profileUpdate);

    } catch (error) {
      console.error('❌ Error broadcasting profile update via Socket.IO:', error);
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

  // Get room statistics for monitoring
  getRoomStats(): { totalRooms: number; roomConnections: Record<string, number> } {
    const roomConnections: Record<string, number> = {};
    for (const [roomId, connections] of this.roomConnections.entries()) {
      roomConnections[roomId] = connections.size;
    }

    return {
      totalRooms: this.roomConnections.size,
      roomConnections
    };
  }

  // Check if a room has active connections
  hasActiveConnections(roomId: string): boolean {
    const connections = this.roomConnections.get(roomId);
    return connections ? connections.size > 0 : false;
  }

  // Emit to a specific room
  emitToRoom(room: string, event: string, data: any) {
    if (!this.io) {
      return;
    }

    try {
      this.io.to(room).emit(event, data);
    } catch (error) {
      console.error(`❌ Error emitting ${event} to room ${room}:`, error);
    }
  }

  // Broadcast queue status updates
  async broadcastQueueStatusUpdate(queueUpdate: {
    queueId: string;
    patientId: string;
    doctorId: string;
    status: string;
    queueNumber: number;
    patientName: string;
    doctorName: string;
    queueType: string;
    timestamp: string;
  }) {
    if (!this.io) {
      // Socket.IO not initialized
      return;
    }

    try {
      const payload = {
        ...queueUpdate,
        ts: Date.now(),
      };

      // Identify Target IDs
      const qUpdate = queueUpdate as any;
      const doctorId = String(qUpdate.doctorId || qUpdate.doctor_id || '');
      const patientUserId = String(
        qUpdate.patientUserId || 
        qUpdate.patient_user_id || 
        qUpdate.patientId || 
        qUpdate.userId || 
        qUpdate.user_id || 
        ''
      );

      // 1. Notify specific staff room
      this.io.to('staff:all').emit('queue:status_update', payload);

      // 2. Broadcast to specific doctor room
      if (doctorId && doctorId !== 'null' && doctorId !== 'undefined') {
        this.io.to(`doctor:${doctorId}`).emit('queue:status_update', payload);
        this.io.to(`queue:doctor:${doctorId}`).emit('queue:status_update', payload);

        // Also emit the full queue update for real-time UI refresh
        try {
          const doctorServiceModule = await import('../api/modules/doctor/doctor.service.js');
          const fullQueue = await doctorServiceModule.getDoctorQueue(doctorId);
          this.io.to(`queue:doctor:${doctorId}`).emit('queue:updated', fullQueue);
        } catch (error) {
          console.error('Error getting full queue for doctor:', error);
        }
      }

      // 3. Broadcast to patient room if available
      if (patientUserId && patientUserId !== 'null' && patientUserId !== 'undefined') {
        this.io.to(`user:${patientUserId}`).emit('queue:status_update', payload);
        this.io.to(`patient:${patientUserId}`).emit('queue:status_update', payload);
        this.io.to(`queue:patient:${patientUserId}`).emit('queue:status_update', payload);
      }

    } catch (error) {
      console.error('❌ Error broadcasting queue status update:', error);
    }
  }

  // Broadcast when a patient joins the queue
  broadcastPatientJoinedQueue(queueEntry: {
    queueId: string;
    patientId: string;
    doctorId: string;
    queueNumber: number;
    patientName: string;
    doctorName: string;
    queueType: string;
    status: string;
    timestamp: string;
  }) {
    if (!this.io) {
      // Socket.IO not initialized
      return;
    }

    try {
      const payload = {
        ...queueEntry,
        ts: Date.now(),
      };

      // Broadcast to all staff dashboards
      this.io.emit('queue:patient_joined', payload);

      // Broadcast to specific doctor room
      const doctorUserId = String(queueEntry.doctorId);
      if (doctorUserId) {
        this.io.to(`doctor:${doctorUserId}`).emit('queue:patient_joined', payload);
      }

    } catch (error) {
      console.error('❌ Error broadcasting patient joined queue:', error);
    }
  }

  // Emit globally
  emitGlobal(event: string, data: any) {
    if (!this.io) {
      // Socket.IO not initialized
      return;
    }

    try {
      this.io.emit(event, data);
    } catch (error) {
      console.error(`❌ Error emitting ${event} globally:`, error);
    }
  }
}

// Export singleton instance
export const socketService = new SocketService();
