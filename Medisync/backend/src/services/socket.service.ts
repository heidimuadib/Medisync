import { Server } from 'socket.io';

class SocketService {
  private io: Server | null = null;
  private roomConnections: Map<string, Set<string>> = new Map(); // Track room members
  private readonly MAX_ROOMS = 10000; // Limit room connections
  private readonly MAX_MEMBERS_PER_ROOM = 100; // Limit members per room

  setIO(io: Server) {
    this.io = io;
    console.log('🔌 Socket.IO service initialized with server instance');
    console.log('🔌 Connected clients:', io.engine.clientsCount);
    
    // Set up connection tracking
    this.setupConnectionTracking();
    
    // Set up memory management
    this.setupMemoryManagement();
  }

  private setupConnectionTracking() {
    if (!this.io) return;

    this.io.on('connection', (socket) => {
      console.log(`🔌 Client connected: ${socket.id}`);
      
      // Track room joins
      socket.on('chat:join', (data: { roomId: string }) => {
        if (data.roomId) {
          socket.join(data.roomId);
          this.trackRoomConnection(data.roomId, socket.id);
          console.log(`📱 Client ${socket.id} joined room: ${data.roomId}`);
        }
      });

      // Track room leaves
      socket.on('chat:leave', (data: { roomId: string }) => {
        if (data.roomId) {
          socket.leave(data.roomId);
          this.untrackRoomConnection(data.roomId, socket.id);
          console.log(`📱 Client ${socket.id} left room: ${data.roomId}`);
        }
      });

      // Generic room join/leave for queue updates
      socket.on('join', (data: { room: string }) => {
        if (data.room) {
          socket.join(data.room);
          this.trackRoomConnection(data.room, socket.id);
          console.log(`📱 Client ${socket.id} joined room: ${data.room}`);
        }
      });

      socket.on('leave', (data: { room: string }) => {
        if (data.room) {
          socket.leave(data.room);
          this.untrackRoomConnection(data.room, socket.id);
          console.log(`📱 Client ${socket.id} left room: ${data.room}`);
        }
      });

      // Handle disconnection
      socket.on('disconnect', () => {
        console.log(`🔌 Client disconnected: ${socket.id}`);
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
      console.log(`🧹 Cleaned up ${excessRooms.length} excess rooms`);
    }

    // Limit members per room
    this.roomConnections.forEach((members, roomId) => {
      if (members.size > this.MAX_MEMBERS_PER_ROOM) {
        const memberArray = Array.from(members);
        const excessMembers = memberArray.slice(this.MAX_MEMBERS_PER_ROOM);
        excessMembers.forEach(socketId => {
          members.delete(socketId);
        });
        console.log(`🧹 Cleaned up ${excessMembers.length} excess members from room ${roomId}`);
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

  // Optimized message broadcasting - only to relevant room members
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

      // Standardized room ID using sorted user IDs
      const sortedIds = [String(message.sender_id), String(message.receiver_id)].sort();
      const roomId = `chat_${sortedIds[0]}_${sortedIds[1]}`;
      
      console.log(`🔔 Broadcasting message to room: ${roomId}`, messageToEmit);
      
      // Only emit to the specific chat room (not globally)
      this.io.to(roomId).emit('chat:message', {
        id: messageToEmit.id,
        senderId: messageToEmit.senderId,
        receiverId: messageToEmit.receiverId,
        messageText: messageToEmit.content,
        sent_at: messageToEmit.timestamp,
        ts: messageToEmit.ts
      });

      console.log(`✅ Message broadcasted to room: ${roomId}`);
    } catch (error) {
      console.error('❌ Error broadcasting message via Socket.IO:', error);
    }
  }

  // Broadcast when an appointment is created by a patient
  broadcastAppointmentCreated(appointment: any) {
    if (!this.io) {
      console.log('Socket.IO not initialized, cannot broadcast appointment created');
      return;
    }

    try {
      const payload = {
        ...appointment,
        ts: Date.now(),
      };

      // Notify all staff dashboards
      this.io.emit('appointment:created', payload);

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

      console.log('📅 Broadcasted appointment:created');
    } catch (error) {
      console.error('❌ Error broadcasting appointment created:', error);
    }
  }

  // Broadcast when an appointment is updated (approved/rejected/cancelled/etc)
  broadcastAppointmentUpdated(update: any) {
    if (!this.io) {
      console.log('Socket.IO not initialized, cannot broadcast appointment updated');
      return;
    }

    try {
      const payload = {
        ...update,
        ts: Date.now(),
      };

      this.io.emit('appointment:updated', payload);

      const doctorId = String(update?.doctorId || update?.doctor_id || '');
      if (doctorId) {
        this.io.to(`doctor:${doctorId}`).emit('appointment:updated', payload);
      }

      const patientUserId = String(update?.patientUserId || update?.patient_user_id || '');
      if (patientUserId) {
        this.io.to(`user:${patientUserId}`).emit('appointment:updated', payload);
      }

      console.log('📅 Broadcasted appointment:updated');
    } catch (error) {
      console.error('❌ Error broadcasting appointment updated:', error);
    }
  }

  // Broadcast profile picture update to all connected clients
  broadcastProfileUpdate(userId: string, profilePictureUrl: string) {
    if (!this.io) {
      console.log('Socket.IO not initialized, cannot broadcast profile update');
      return;
    }

    try {
      const profileUpdate = {
        userId,
        profilePictureUrl,
        timestamp: new Date().toISOString(),
        ts: Date.now()
      };

      console.log('🖼️ Broadcasting profile update via Socket.IO:', profileUpdate);
      
      // Broadcast to all connected clients
      this.io.emit('user:profile_update', profileUpdate);
      
      console.log('✅ Profile update broadcasted successfully');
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
      console.log('Socket.IO not initialized, cannot emit to room');
      return;
    }

    try {
      console.log(`🔔 Emitting ${event} to room: ${room}`, data);
      this.io.to(room).emit(event, data);
      console.log(`✅ Successfully emitted ${event} to room: ${room}`);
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
      console.log('Socket.IO not initialized, cannot broadcast queue status update');
      return;
    }

    try {
      const payload = {
        ...queueUpdate,
        ts: Date.now(),
      };

      console.log('🔄 Broadcasting queue status update:', payload);

      // Broadcast to all staff dashboards
      this.io.emit('queue:status_update', payload);

      // Broadcast to specific doctor room
      const doctorUserId = String(queueUpdate.doctorId);
      if (doctorUserId) {
        this.io.to(`queue:doctor:${doctorUserId}`).emit('queue:status_update', payload);
        
        // Also emit the full queue update for real-time UI refresh
        try {
          const doctorServiceModule = await import('../api/modules/doctor/doctor.service');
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

      console.log('✅ Queue status update broadcasted successfully');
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
      console.log('Socket.IO not initialized, cannot broadcast patient joined queue');
      return;
    }

    try {
      const payload = {
        ...queueEntry,
        ts: Date.now(),
      };

      console.log('👥 Broadcasting patient joined queue:', payload);

      // Broadcast to all staff dashboards
      this.io.emit('queue:patient_joined', payload);

      // Broadcast to specific doctor room
      const doctorUserId = String(queueEntry.doctorId);
      if (doctorUserId) {
        this.io.to(`doctor:${doctorUserId}`).emit('queue:patient_joined', payload);
      }

      console.log('✅ Patient joined queue broadcasted successfully');
    } catch (error) {
      console.error('❌ Error broadcasting patient joined queue:', error);
    }
  }

  // Emit globally
  emitGlobal(event: string, data: any) {
    if (!this.io) {
      console.log('Socket.IO not initialized, cannot emit globally');
      return;
    }

    try {
      console.log(`🔔 Emitting ${event} globally`, data);
      this.io.emit(event, data);
      console.log(`✅ Successfully emitted ${event} globally`);
    } catch (error) {
      console.error(`❌ Error emitting ${event} globally:`, error);
    }
  }
}

// Export singleton instance
export const socketService = new SocketService();
