import React, { createContext, useContext, useEffect, useRef, ReactNode, useState } from 'react';
import io, { Socket } from 'socket.io-client';
import { secureStorage } from '../utils/secureStorage';
import { getSocketUrl, getDebugInfo } from '../utils/networkConfig';
import { Platform } from 'react-native';

interface SocketContextType {
  socket: Socket | null;
  connectSocket: () => Promise<void>;
  isConnected: boolean;
  connectionError: string | null;
  retryConnection: () => Promise<void>;
}

const SocketContext = createContext<SocketContextType>({ 
  socket: null, 
  connectSocket: async () => {}, 
  isConnected: false,
  connectionError: null,
  retryConnection: async () => {}
});

export function SocketProvider({ children }: { children: ReactNode }) {
  const socketRef = useRef<Socket | null>(null);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const createSocketConnection = async (): Promise<Socket | null> => {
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
          method: 'GET',
          timeout: 5000 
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
      newSocket.on('connect', () => {
        setIsConnected(true);
        setConnectionError(null);
        
        // Clear any pending reconnect timeout
        if (reconnectTimeoutRef.current) {
          clearTimeout(reconnectTimeoutRef.current);
          reconnectTimeoutRef.current = null;
        }
        
        try {
          // Try to get userId from AuthContext
          const { getUser } = require('./AuthContext');
          let currUser = null;
          if (getUser) {
            currUser = getUser();
          } else if (typeof window !== 'undefined' && window.__authUser) {
            currUser = window.__authUser;
          }
          if (currUser && currUser.id) {
            newSocket.emit('join', { room: `user:${currUser.id}` });
            console.log('[SocketContext] Joined user room:', `user:${currUser.id}`);
          } else {
            // If not available sync (sometimes AuthContext isn't populated), retry after small delay
            setTimeout(async () => {
              try {
                const userInfo = await import('./AuthContext');
                const auth = userInfo?.useAuth ? userInfo.useAuth() : null;
                const uid = auth?.user?.id;
                if (uid) {
                  newSocket.emit('join', { room: `user:${uid}` });
                  console.log('[SocketContext] [DELAYED] Joined user room:', `user:${uid}`);
                }
              } catch {}
            }, 1500);
          }
        } catch(e){
          console.error('[SocketContext] Could not join user room:', e);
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
        console.log('🔥 Staff created appointment:', data);
        // This will trigger a refresh for all connected clients
        // The appointment data will be automatically updated in real-time
      });

      // 🔥 REAL-TIME: Listen for patient updates
      newSocket.on('patient:updated', (data) => {
        console.log('🔥 Patient updated:', data);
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
        try {
          // Globally refresh conversations & unread badges
          const { invalidateContactsCache } = require('../screens/shared_chat_messages/services/contacts.service');
          if (invalidateContactsCache) invalidateContactsCache();
          // For web: notify listeners
          if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
            window.dispatchEvent(new Event('contacts:refresh'));
          }
          // For React Native: DeviceEventEmitter
          try {
            // @ts-ignore
            const RN = require('react-native');
            if (RN?.DeviceEventEmitter?.emit) {
              RN.DeviceEventEmitter.emit('contacts:refresh');
            }
          } catch {}
        } catch (e) {
          console.error('SocketContext: Error in global chat:message handler', e);
        }
      });

      return newSocket;
    } catch (error) {
      setConnectionError(`Failed to create connection: ${error instanceof Error ? error.message : 'Unknown error'}`);
      return null;
    }
  };

  useEffect(() => {
    const initializeSocket = async () => {
      try {
        const newSocket = await createSocketConnection();
        if (newSocket) {
          socketRef.current = newSocket;
          setSocket(newSocket);
        }
      } catch (error) {
        setConnectionError(`Initialization failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    };

    initializeSocket();

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, []);

  const connectSocket = async () => {
    try {
      const token = await secureStorage.getItem('access_token');
      if (!token) {
        return;
      }

      // If a socket already exists, ensure it's connected
      if (socketRef.current) {
        if (!socketRef.current.connected) {
          socketRef.current.connect();
        }
        return;
      }

      // Otherwise create a new socket
      const SOCKET_URL = getSocketUrl();
      
      const newSocket = await createSocketConnection();
      if (newSocket) {
        socketRef.current = newSocket;
        setSocket(newSocket);
      }
    } catch (error) {
      setConnectionError(`Manual connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const retryConnection = async () => {
    setConnectionError('Retrying connection...');
    
    // Clean up existing socket
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
      setSocket(null);
    }
    
    // Wait a bit before retrying
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Try to connect again
    await connectSocket();
  };

  const value = {
    socket,
    connectSocket,
    isConnected,
    connectionError,
    retryConnection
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
