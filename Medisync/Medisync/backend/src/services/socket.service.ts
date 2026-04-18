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
        // Mobile compatibility
        messageText: message.content,
        senderId: senderIdStr,
        senderRole: senderRole,
        receiverId: firstOther,
        sentViaStaffId: message.sent_via_staff_id || staffRecipient,
        imageUrl: message.image_url,
        videoUrl: message.video_url,
        fileUrl: message.file_url,
        fileName: message.file_name,
        audioUrl: message.audio_url,
        duration: message.duration,
        timestamp: message.created_at,
        // Web compatibility (snake_case)
        sender_id: senderIdStr,
        receiver_id: firstOther,
        sent_via_staff_id: message.sent_via_staff_id || staffRecipient,
        image_url: message.image_url,
        video_url: message.video_url,
        file_url: message.file_url,
        file_name: message.file_name,
        audio_url: message.audio_url,
        created_at: message.created_at,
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

      // Notify all staff dashboards only
      this.io.to('staff:all').emit('appointment:created', payload);

      // Notify the specific doctor room if doctorId is present
      const doctorId = String(appointment?.doctorId || appointment?.doctor_id || '');
      if (doctorId) {
        this.io.to(`doctor:${doctorId}`).emit('appointment:created', payload);
      }

      // Notify patient user room if available
      const patientUserId = String(appointment?.patientUserId || appointment?.patient_user_id || '');
      if (patientUserId) {
        this.io.to(`user:${patientUserId}`).emit('appointment:created', payload);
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

      this.io.to('staff:all').emit('appointment:updated', payload);

      const doctorId = String(update?.doctorId || update?.doctor_id || '');
      if (doctorId) {
        this.io.to(`doctor:${doctorId}`).emit('appointment:updated', payload);
      }

      const patientUserId = String(update?.patientUserId || update?.patient_user_id || '');
      if (patientUserId) {
        this.io.to(`user:${patientUserId}`).emit('appointment:updated', payload);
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

      // Broadcast to staff room only (standard update)
      this.io.to('staff:all').emit('user:profile_update', profileUpdate);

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

      // Broadcast to all staff dashboards only
      this.io.to('staff:all').emit('queue:status_update', payload);

      // Broadcast to specific doctor room
      const doctorUserId = String(queueUpdate.doctorId);
      if (doctorUserId) {
        this.io.to(`queue:doctor:${doctorUserId}`).emit('queue:status_update', payload);

        // Also emit the full queue update for real-time UI refresh
        try {
          const doctorServiceModule = await import('../api/modules/doctor/doctor.service.js');
          const fullQueue = await doctorServiceModule.getDoctorQueue(doctorUserId);
          this.io.to(`queue:doctor:${doctorUserId}`).emit('queue:updated', fullQueue);
        } catch (error) {
          console.error('Error getting full queue for doctor:', error);
        }
      }

      // Broadcast to patient room if available
      const patientUserId = String(queueUpdate.patientId);
      if (patientUserId) {
        this.io.to(`user:${patientUserId}`).emit('queue:status_update', payload);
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

      // Broadcast to all staff dashboards only
      this.io.to('staff:all').emit('queue:patient_joined', payload);

      // Broadcast to specific doctor room
      const doctorUserId = String(queueEntry.doctorId);
      if (doctorUserId) {
        this.io.to(`doctor:${doctorUserId}`).emit('queue:patient_joined', payload);
      }

    } catch (error) {
      console.error('❌ Error broadcasting patient joined queue:', error);
    }
  }

  // Broadcast when a user is merged with a partial patient record
  broadcastUserMerged(userId: string, email: string) {
    if (!this.io) {
      return;
    }

    try {
      const payload = {
        userId,
        email,
        action: 'merged',
        ts: Date.now(),
      };

      // Notify all staff dashboards to refresh their lists/stats
      this.io.to('staff:all').emit('user:merged', payload);
      
      // Also emit high-level status changed to staff room
      this.io.to('staff:all').emit('user:status_changed', {
        userId,
        role: 'PATIENT',
        is_active: true,
        action: 'merged',
        ts: Date.now(),
      });

      // Notify the specific user room if they are already connected
      this.io.to(`user:${userId}`).emit('user:merged', payload);

    } catch (error) {
      console.error('❌ Error broadcasting user merged:', error);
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
    }
  }

  // Broadcast when vitals are recorded by staff
  broadcastVitalsRecorded(patientId: string, vitals: any) {
    if (!this.io) {
      return;
    }

    try {
      const payload = {
        patientId,
        vitals,
        timestamp: new Date().toISOString(),
        ts: Date.now(),
      };

      // Broadcast to staff room only
      this.io.to('staff:all').emit('patient:vitals_recorded', payload);
      
      // Also broadcast to the patient user room specifically
      this.io.to(`user:${patientId}`).emit('patient:vitals_recorded', payload);
    } catch (error) {
      console.error('❌ Error broadcasting vitals recorded:', error);
    }
  }

  // Broadcast when a medical record is created
  broadcastMedicalRecordCreated(patientId: string, record: any) {
    if (!this.io) {
      return;
    }

    try {
      const payload = {
        patientId,
        record,
        timestamp: new Date().toISOString(),
        ts: Date.now(),
      };

      // Broadcast to staff room only (Admin/Superadmin are in this room)
      this.io.to('staff:all').emit('medical_record:created', payload);
      
      // Also broadcast to the patient user room
      this.io.to(`user:${patientId}`).emit('medical_record:created', payload);
    } catch (error) {
      console.error('❌ Error broadcasting medical record creation:', error);
    }
  }

  // Broadcast when a patient profile is created (Table level)
  broadcastPatientCreated(patient: any) {
    if (!this.io) {
      return;
    }

    try {
      const payload = {
        patient,
        timestamp: new Date().toISOString(),
        ts: Date.now(),
      };

      // Broadcast to staff room
      this.io.to('staff:all').emit('patient:created', payload);
    } catch (error) {
      console.error('❌ Error broadcasting patient creation:', error);
    }
  }
}

// Export singleton instance
export const socketService = new SocketService();
