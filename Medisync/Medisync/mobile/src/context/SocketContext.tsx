import React, { createContext, useContext, useEffect, useRef, ReactNode, useState } from 'react';
import io, { Socket } from 'socket.io-client';
import { secureStorage } from '../utils/secureStorage';
import { getSocketUrl, getDebugInfo } from '../utils/networkConfig';
import { Platform } from 'react-native';

interface SocketContextType {
  socket: Socket | null;
  connectSocket: (userId?: string) => Promise<void>;
  isConnected: boolean;
  connectionError: string | null;
}

const SocketContext = createContext<SocketContextType>({ 
  socket: null, 
  connectSocket: async (_userId?: string) => {}, 
  isConnected: false,
  connectionError: null,
});

export function SocketProvider({ children }: { children: ReactNode }) {
  const socketRef = useRef<Socket | null>(null);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const createSocketConnection = async (userId: string): Promise<Socket | null> => {
    try {
      const token = await secureStorage.getItem('access_token');
      if (!token) {
        return null;
      }

      const SOCKET_URL = getSocketUrl();
      
      // Test the URL before attempting connection
      try {
        const testUrl = `${SOCKET_URL}/api/health`;
        const response = await fetch(testUrl, { 
          method: 'GET'
        });
      } catch (testError) {
      }
      
      if (!SOCKET_URL || SOCKET_URL === 'http://localhost:3001') {
      }

      const newSocket = io(SOCKET_URL, { 
        auth: { token },
        transports: ['websocket', 'polling'],
        timeout: 15000,
        reconnection: true,
        reconnectionAttempts: 3,
        reconnectionDelay: 2000,
        reconnectionDelayMax: 10000,
        forceNew: false,
        autoConnect: true,
        extraHeaders: {
          'Authorization': `Bearer ${token}`
        }
      });

      // Add connection event listeners
      newSocket.on('connect', async () => {
        setIsConnected(true);
        setConnectionError(null);
        
        // Clear any pending reconnect timeout
        if (reconnectTimeoutRef.current) {
          clearTimeout(reconnectTimeoutRef.current);
          reconnectTimeoutRef.current = null;
        }
        
        // Join the user-specific room
        console.log(`[SocketContext] Emitting join for room: user:${userId}`);
        newSocket.emit('join', { room: `user:${userId}` });
        
        // Join the patient queue room for call/recall notifications
        // This is the room the backend targets with queue:patient_called events
        console.log(`[SocketContext] Emitting join for room: queue:patient:${userId}`);
        newSocket.emit('join', { room: `queue:patient:${userId}` });
        newSocket.emit('queue:patient:join', { patientUserId: userId });
        
        // Join staff room for real-time updates if user is staff
        const storedUser = await secureStorage.getItem('user');
        if (storedUser) {
          const userObj = JSON.parse(storedUser);
          if (userObj?.role === 'STAFF') {
            console.log('[SocketContext] User is staff, joining staff:all room');
            newSocket.emit('join', { room: 'staff:all' });
            newSocket.emit('staff:join');
          }
        }
      });

      newSocket.on('connect_error', (error) => {
        setIsConnected(false);
        setConnectionError(`Connection failed: ${error.message}`);
        
        // Don't immediately try to reconnect, let the built-in reconnection handle it
      });

      newSocket.on('disconnect', (reason) => {
        setIsConnected(false);
        setConnectionError(`Disconnected: ${reason}`);
        
        // Only attempt manual reconnection for certain disconnect reasons
        if (reason === 'io server disconnect' || reason === 'io client disconnect') {
        }
      });

      newSocket.on('reconnect', (attemptNumber) => {
        setIsConnected(true);
        setConnectionError(null);
      });

      newSocket.on('reconnect_attempt', (attemptNumber) => {
        setConnectionError(`Reconnecting... Attempt ${attemptNumber}`);
      });

      newSocket.on('reconnect_error', (error) => {
        setConnectionError(`Reconnection failed: ${error.message}`);
      });

      newSocket.on('reconnect_failed', () => {
        setIsConnected(false);
        setConnectionError('Reconnection failed after all attempts');
      });

      // Listen for profile updates
      newSocket.on('user:profile_update', (data) => {
        // This will be handled by the useProfileUpdate hook
      });

      // Listen for queue events
      newSocket.on('queue:update', (data) => {
      });

      newSocket.on('queue:patient:joined', (data) => {
      });

      newSocket.on('queue:patient:left', (data) => {
      });

      newSocket.on('queue:status:changed', (data) => {
      });

      newSocket.on('queue:patient:called', (data) => {
      });

      newSocket.on('queue:patient_updated', (data) => {
      });

      // Listen for patient being called by staff (targeted to patient)
      newSocket.on('queue:patient_called', (data) => {
        // This event is emitted when staff calls a patient
        console.log('[Socket] Patient called:', data);
      });

      // Listen for patient being recalled by staff (targeted to patient)
      newSocket.on('queue:patient_recalled', (data) => {
        // This event is emitted when staff recalls a patient
        console.log('[Socket] Patient recalled:', data);
      });

      // Listen for the actual events we're broadcasting from backend
      newSocket.on('queue:status_update', (data) => {
        // This will trigger a refresh of queue data
      });

      newSocket.on('queue:patient_joined', (data) => {
        // This will trigger a refresh of queue data
      });

      // Listen for appointment events
      newSocket.on('appointment:created', (data) => {
        // This will trigger a refresh of appointment data
      });

      newSocket.on('appointment:updated', (data) => {
        // This will trigger a refresh of appointment data
      });

      newSocket.on('appointment:cancelled', (data) => {
        // This will trigger a refresh of appointment data
      });

      // 🔥 REAL-TIME: Listen for staff-created appointments
      newSocket.on('appointment:staff_created', (data) => {
        // This will trigger a refresh for all connected clients
        // The appointment data will be automatically updated in real-time
      });

      // 🔥 REAL-TIME: Listen for patient updates
      newSocket.on('patient:updated', (data) => {
        // This will trigger a refresh of patient data
      });

      // Listen for new appointment bookings (for doctors and staff)
      newSocket.on('appointment:new_booking', (data) => {
        // This will trigger a refresh for staff
      });

      newSocket.on('appointment:pending_approval', (data) => {
        // This will trigger a refresh for staff
      });

      newSocket.on('chat:message', (data) => {
      });

      return newSocket;
    } catch (error) {
      setConnectionError(`Failed to create connection: ${error instanceof Error ? error.message : 'Unknown error'}`);
      return null;
    }
  };

  useEffect(() => {
    // The socket connection is now initiated by AuthContext after login.
    // This effect only handles cleanup.
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, []);

  const connectSocket = async (userId?: string) => {
    if (!userId) return;

    try {
      console.log(`[SocketContext] Manual connect requested for user: ${userId}`);
      // If a socket already exists and is connected, just join the room.
      if (socketRef.current && socketRef.current.connected) {
        console.log(`[SocketContext] Socket already connected, joining room: user:${userId}`);
        socketRef.current.emit('join', { room: `user:${userId}` });
        return;
      }

      // If socket exists but is not connected, just connect.
      if (socketRef.current) {
        socketRef.current.connect();
        return;
      }

      // Otherwise, create a new socket connection.
      const newSocket = await createSocketConnection(userId);
      if (newSocket) {
        socketRef.current = newSocket;
        setSocket(newSocket);
      }
    } catch (error) {
      setConnectionError(`Manual connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };


  const value = {
    socket,
    connectSocket,
    isConnected,
    connectionError,
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const context = useContext(SocketContext);
  if (context === undefined) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
}
