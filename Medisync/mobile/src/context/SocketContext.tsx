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
        console.log('SocketContext - No token available, skipping socket initialization');
        return null;
      }

      const SOCKET_URL = getSocketUrl();
      console.log('SocketContext - Initializing socket connection to:', SOCKET_URL);
      console.log('SocketContext - Platform:', Platform.OS);
      console.log('SocketContext - Debug info:', getDebugInfo());
      
      // Test the URL before attempting connection
      try {
        const testUrl = `${SOCKET_URL}/api/health`;
        console.log('SocketContext - Testing backend connectivity to:', testUrl);
        const response = await fetch(testUrl, { 
          method: 'GET',
          timeout: 5000 
        });
        console.log('SocketContext - Backend test response:', response.status, response.ok);
      } catch (testError) {
        console.warn('SocketContext - Backend connectivity test failed:', testError);
      }
      
      if (!SOCKET_URL || SOCKET_URL === 'http://localhost:3001') {
        console.warn('SocketContext - Using localhost fallback, this may not work on mobile');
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
        console.log('SocketContext - Socket connected successfully');
        setIsConnected(true);
        setConnectionError(null);
        
        // Clear any pending reconnect timeout
        if (reconnectTimeoutRef.current) {
          clearTimeout(reconnectTimeoutRef.current);
          reconnectTimeoutRef.current = null;
        }
      });

      newSocket.on('connect_error', (error) => {
        console.error('SocketContext - Socket connection error:', error);
        console.error('SocketContext - Error details:', {
          message: error.message,
          description: error.description,
          context: error.context,
          type: error.type,
          transport: error.transport
        });
        setIsConnected(false);
        setConnectionError(`Connection failed: ${error.message}`);
        
        // Don't immediately try to reconnect, let the built-in reconnection handle it
      });

      newSocket.on('disconnect', (reason) => {
        console.log('SocketContext - Socket disconnected:', reason);
        setIsConnected(false);
        setConnectionError(`Disconnected: ${reason}`);
        
        // Only attempt manual reconnection for certain disconnect reasons
        if (reason === 'io server disconnect' || reason === 'io client disconnect') {
          console.log('SocketContext - Disconnect initiated, not auto-reconnecting');
        }
      });

      newSocket.on('reconnect', (attemptNumber) => {
        console.log('SocketContext - Socket reconnected after', attemptNumber, 'attempts');
        setIsConnected(true);
        setConnectionError(null);
      });

      newSocket.on('reconnect_attempt', (attemptNumber) => {
        console.log('SocketContext - Attempting reconnection:', attemptNumber);
        setConnectionError(`Reconnecting... Attempt ${attemptNumber}`);
      });

      newSocket.on('reconnect_error', (error) => {
        console.error('SocketContext - Reconnection error:', error);
        setConnectionError(`Reconnection failed: ${error.message}`);
      });

      newSocket.on('reconnect_failed', () => {
        console.error('SocketContext - Reconnection failed after all attempts');
        setIsConnected(false);
        setConnectionError('Reconnection failed after all attempts');
      });

      // Listen for profile updates
      newSocket.on('user:profile_update', (data) => {
        console.log('SocketContext - Profile update received:', data);
        // This will be handled by the useProfileUpdate hook
      });

      // Listen for queue events
      newSocket.on('queue:update', (data) => {
        console.log('SocketContext - Queue update received:', data);
      });

      newSocket.on('queue:patient:joined', (data) => {
        console.log('SocketContext - Patient joined queue:', data);
      });

      newSocket.on('queue:patient:left', (data) => {
        console.log('SocketContext - Patient left queue:', data);
      });

      newSocket.on('queue:status:changed', (data) => {
        console.log('SocketContext - Queue status changed:', data);
      });

      newSocket.on('queue:patient:called', (data) => {
        console.log('SocketContext - Patient called:', data);
      });

      newSocket.on('queue:patient_updated', (data) => {
        console.log('SocketContext - Patient updated:', data);
      });

      // Listen for the actual events we're broadcasting from backend
      newSocket.on('queue:status_update', (data) => {
        console.log('SocketContext - Queue status update received:', data);
        // This will trigger a refresh of queue data
      });

      newSocket.on('queue:patient_joined', (data) => {
        console.log('SocketContext - Patient joined queue (new event):', data);
        // This will trigger a refresh of queue data
      });

      return newSocket;
    } catch (error) {
      console.error('SocketContext - Failed to create socket connection:', error);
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
        console.error('SocketContext - Failed to initialize socket:', error);
        setConnectionError(`Initialization failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    };

    initializeSocket();

    return () => {
      if (socketRef.current) {
        console.log('SocketContext - Cleaning up socket connection');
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
        console.log('SocketContext - No token available for manual connection');
        return;
      }

      // If a socket already exists, ensure it's connected
      if (socketRef.current) {
        if (!socketRef.current.connected) {
          console.log('SocketContext - Reconnecting existing socket');
          socketRef.current.connect();
        }
        return;
      }

      // Otherwise create a new socket
      const SOCKET_URL = getSocketUrl();
      console.log('SocketContext - Manually connecting socket to:', SOCKET_URL);
      
      const newSocket = await createSocketConnection();
      if (newSocket) {
        socketRef.current = newSocket;
        setSocket(newSocket);
      }
    } catch (error) {
      console.error('SocketContext - Failed to manually connect socket:', error);
      setConnectionError(`Manual connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const retryConnection = async () => {
    console.log('SocketContext - Retrying connection...');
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
