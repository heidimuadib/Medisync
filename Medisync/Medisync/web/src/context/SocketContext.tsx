import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';

interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
  connectionError: string | null;
  retryConnection: () => void;
}

const SocketContext = createContext<SocketContextType>({
  socket: null,
  isConnected: false,
  connectionError: null,
  retryConnection: () => {}
});

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [tokenVersion, setTokenVersion] = useState(0);

  const createSocketConnection = (): Socket | null => {
    try {
      const token = localStorage.getItem('access_token');
      const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3001';
      
      console.log('Web SocketContext - Initializing socket connection to:', socketUrl);
      
      if (!token) {
        console.log('Web SocketContext - No token available, skipping socket initialization');
        return null;
      }

      const newSocket = io(socketUrl, { 
        auth: { token },
        transports: ['websocket', 'polling'],
        timeout: 15000,
        reconnection: true,
        reconnectionAttempts: 3,
        reconnectionDelay: 2000,
        reconnectionDelayMax: 10000,
        forceNew: false,
        autoConnect: true
      });

      // Add connection event listeners
      newSocket.on('connect', () => {
        console.log('Web SocketContext - Socket connected successfully');
        setIsConnected(true);
        setConnectionError(null);
      });

      newSocket.on('connect_error', (error) => {
        console.error('Web SocketContext - Socket connection error:', error);
        setIsConnected(false);
        setConnectionError(`Connection failed: ${error.message}`);
      });

      newSocket.on('disconnect', (reason) => {
        console.log('Web SocketContext - Socket disconnected:', reason);
        setIsConnected(false);
        setConnectionError(`Disconnected: ${reason}`);
      });

      newSocket.on('reconnect', (attemptNumber) => {
        console.log('Web SocketContext - Socket reconnected after', attemptNumber, 'attempts');
        setIsConnected(true);
        setConnectionError(null);
      });

      newSocket.on('reconnect_attempt', (attemptNumber) => {
        console.log('Web SocketContext - Attempting reconnection:', attemptNumber);
        setConnectionError(`Reconnecting... Attempt ${attemptNumber}`);
      });

      newSocket.on('reconnect_error', (error) => {
        console.error('Web SocketContext - Reconnection error:', error);
        setConnectionError(`Reconnection failed: ${error.message}`);
      });

      newSocket.on('reconnect_failed', () => {
        console.error('Web SocketContext - Reconnection failed after all attempts');
        setIsConnected(false);
        setConnectionError('Reconnection failed after all attempts');
      });

      return newSocket;
    } catch (error) {
      console.error('Web SocketContext - Failed to create socket connection:', error);
      setConnectionError(`Failed to create connection: ${error instanceof Error ? error.message : 'Unknown error'}`);
      return null;
    }
  };

  // Initialize on mount and whenever token changes (e.g., after login)
  useEffect(() => {
    try {
      // Clean up any existing socket before creating a new one
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }

      const newSocket = createSocketConnection();
      if (newSocket) {
        socketRef.current = newSocket;
      }
    } catch (error) {
      console.error('Web SocketContext - Failed to initialize socket:', error);
      setConnectionError(`Initialization failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    return () => {
      if (socketRef.current) {
        console.log('Web SocketContext - Cleaning up socket connection');
        socketRef.current.disconnect();
      }
    };
  }, [tokenVersion]);

  // Expose a way for AuthContext to bump token version after login
  useEffect(() => {
    const listener = () => setTokenVersion(v => v + 1);
    (window as any).__MEDISYNC_SOCKET_REFRESH__ = listener;
    return () => { delete (window as any).__MEDISYNC_SOCKET_REFRESH__; };
  }, []);

  const retryConnection = () => {
    console.log('Web SocketContext - Retrying connection...');
    setConnectionError('Retrying connection...');
    
    // Clean up existing socket
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    
    // Wait a bit before retrying
    setTimeout(() => {
      const newSocket = createSocketConnection();
      if (newSocket) {
        socketRef.current = newSocket;
      }
    }, 1000);
  };

  const value = useMemo(() => ({
    socket: socketRef.current,
    isConnected,
    connectionError,
    retryConnection
  }), [isConnected, connectionError]);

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