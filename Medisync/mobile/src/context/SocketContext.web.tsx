import React, { createContext, useContext, useEffect, useRef, ReactNode, useState } from 'react';
import io, { Socket } from 'socket.io-client';
import { getSocketUrl, getDebugInfo } from '../utils/networkConfig';

interface SocketContextType {
  socket: Socket | null;
  connectSocket: (userId?: string) => Promise<void>;
  isConnected: boolean;
  connectionError: string | null;
  retryConnection: () => Promise<void>;
}

const SocketContext = createContext<SocketContextType>({ 
  socket: null, 
  connectSocket: async (_userId?: string) => {}, 
  isConnected: false,
  connectionError: null,
  retryConnection: async () => {}
});

export function SocketProvider({ children }: { children: ReactNode }) {
  const socketRef = useRef<Socket | null>(null);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const createSocketConnection = async (): Promise<Socket | null> => {
    try {
      const token = localStorage.getItem('access_token');
      if (!token) {
        console.log('SocketContext (web) - No token available, skipping socket initialization');
        return null;
      }

      const SOCKET_URL = getSocketUrl();
      console.log('SocketContext (web) - Initializing socket connection to:', SOCKET_URL);
      console.log('SocketContext (web) - Debug info:', getDebugInfo());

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
        console.log('SocketContext (web) - Socket connected successfully');
        setIsConnected(true);
        setConnectionError(null);
        
        // Clear any pending reconnect timeout
        if (reconnectTimeoutRef.current) {
          clearTimeout(reconnectTimeoutRef.current);
          reconnectTimeoutRef.current = null;
        }
        
        // Join staff room for real-time updates
        newSocket.emit('join', { room: 'staff:all' });
      });

      newSocket.on('connect_error', (error) => {
        console.error('SocketContext (web) - Socket connection error:', error);
        setIsConnected(false);
        setConnectionError(`Connection failed: ${error.message}`);
      });

      newSocket.on('disconnect', (reason) => {
        console.log('SocketContext (web) - Socket disconnected:', reason);
        setIsConnected(false);
        setConnectionError(`Disconnected: ${reason}`);
      });

      newSocket.on('reconnect', (attemptNumber) => {
        console.log('SocketContext (web) - Socket reconnected after', attemptNumber, 'attempts');
        setIsConnected(true);
        setConnectionError(null);
      });

      newSocket.on('reconnect_attempt', (attemptNumber) => {
        console.log('SocketContext (web) - Attempting reconnection:', attemptNumber);
        setConnectionError(`Reconnecting... Attempt ${attemptNumber}`);
      });

      newSocket.on('reconnect_error', (error) => {
        console.error('SocketContext (web) - Reconnection error:', error);
        setConnectionError(`Reconnection failed: ${error.message}`);
      });

      newSocket.on('reconnect_failed', () => {
        console.error('SocketContext (web) - Reconnection failed after all attempts');
        setIsConnected(false);
        setConnectionError('Reconnection failed after all attempts');
      });

      // Listen for profile updates
      newSocket.on('user:profile_update', (data) => {
        console.log('SocketContext (web) - Profile update received:', data);
        // This will be handled by the AuthContext
      });

      return newSocket;
    } catch (error) {
      console.error('SocketContext (web) - Failed to create socket connection:', error);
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
        console.error('SocketContext (web) - Failed to initialize socket:', error);
        setConnectionError(`Initialization failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    };

    initializeSocket();

    return () => {
      if (socketRef.current) {
        console.log('SocketContext (web) - Cleaning up socket connection');
        socketRef.current.disconnect();
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, []);

  const connectSocket = async (_userId?: string) => {
    try {
      const token = localStorage.getItem('access_token');
      if (!token) {
        console.log('SocketContext (web) - No token available for manual connection');
        return;
      }

      // If a socket already exists, ensure it's connected
      if (socketRef.current) {
        if (!socketRef.current.connected) {
          console.log('SocketContext (web) - Reconnecting existing socket');
          socketRef.current.connect();
        }
        return;
      }

      // Otherwise create a new socket
      const SOCKET_URL = getSocketUrl();
      console.log('SocketContext (web) - Manually connecting socket to:', SOCKET_URL);
      
      const newSocket = await createSocketConnection();
      if (newSocket) {
        socketRef.current = newSocket;
        setSocket(newSocket);
      }
    } catch (error) {
      console.error('SocketContext (web) - Failed to manually connect socket:', error);
      setConnectionError(`Manual connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const retryConnection = async () => {
    console.log('SocketContext (web) - Retrying connection...');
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

