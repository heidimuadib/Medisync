import React, { createContext, useContext, useEffect, useRef, ReactNode, useState } from 'react';
import io, { Socket } from 'socket.io-client';
import * as SecureStore from 'expo-secure-store';
import { getSocketUrl } from '../utils/networkConfig';

interface SocketContextType {
  socket: Socket | null;
  connectSocket: () => Promise<void>;
  isConnected: boolean;
}

const SocketContext = createContext<SocketContextType>({ 
  socket: null, 
  connectSocket: async () => {}, 
  isConnected: false 
});

export function SocketProvider({ children }: { children: ReactNode }) {
  const socketRef = useRef<Socket | null>(null);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const initializeSocket = async () => {
      try {
        const token = await SecureStore.getItemAsync('access_token');
        if (token) {
          const SOCKET_URL = getSocketUrl();
          console.log('SocketContext - Initializing socket connection to:', SOCKET_URL);
          
          const newSocket = io(SOCKET_URL, { 
            auth: { token },
            transports: ['websocket', 'polling'],
            timeout: 15000, // Increased timeout to reduce connection attempts
            reconnection: true,
            reconnectionAttempts: 3, // Reduced from 5 to 3 to prevent excessive reconnections
            reconnectionDelay: 2000, // Increased from 1 second to 2 seconds
            reconnectionDelayMax: 10000, // Added max delay to prevent rapid reconnections
            forceNew: false, // Prevent creating multiple socket instances
            autoConnect: true
          });
          socketRef.current = newSocket;
          setSocket(newSocket);

          // Add connection event listeners
          newSocket.on('connect', () => {
            console.log('SocketContext - Socket connected successfully');
            setIsConnected(true);
            // Clear any pending reconnect timeout
            if (reconnectTimeoutRef.current) {
              clearTimeout(reconnectTimeoutRef.current);
              reconnectTimeoutRef.current = null;
            }
          });

          newSocket.on('connect_error', (error) => {
            console.error('SocketContext - Socket connection error:', error);
            setIsConnected(false);
            // Don't immediately try to reconnect, let the built-in reconnection handle it
          });

          newSocket.on('disconnect', (reason) => {
            console.log('SocketContext - Socket disconnected:', reason);
            setIsConnected(false);
            
            // Only attempt manual reconnection for certain disconnect reasons
            if (reason === 'io server disconnect' || reason === 'io client disconnect') {
              // Server or client initiated disconnect, don't auto-reconnect
              console.log('SocketContext - Disconnect initiated, not auto-reconnecting');
            }
          });

          newSocket.on('reconnect', (attemptNumber) => {
            console.log('SocketContext - Socket reconnected after', attemptNumber, 'attempts');
            setIsConnected(true);
          });

          newSocket.on('reconnect_attempt', (attemptNumber) => {
            console.log('SocketContext - Attempting reconnection:', attemptNumber);
          });

          newSocket.on('reconnect_error', (error) => {
            console.error('SocketContext - Reconnection error:', error);
          });

          newSocket.on('reconnect_failed', () => {
            console.error('SocketContext - Reconnection failed after all attempts');
            setIsConnected(false);
          });
        } else {
          console.log('SocketContext - No token available, skipping socket initialization');
        }
      } catch (error) {
        console.error('SocketContext - Failed to initialize socket:', error);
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
      const token = await SecureStore.getItemAsync('access_token');
      const SOCKET_URL = getSocketUrl();
      if (!token) return;

      // If a socket already exists, ensure it's connected
      if (socketRef.current) {
        if (!socketRef.current.connected) {
          console.log('SocketContext - Reconnecting existing socket');
          socketRef.current.connect();
        }
        return;
      }

      // Otherwise create a new socket
      console.log('SocketContext - Manually connecting socket to:', SOCKET_URL);
      const newSocket = io(SOCKET_URL, {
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
      socketRef.current = newSocket;
      setSocket(newSocket);

      newSocket.on('connect', () => setIsConnected(true));
      newSocket.on('disconnect', () => setIsConnected(false));
      newSocket.on('connect_error', () => setIsConnected(false));
    } catch (error) {
      console.error('SocketContext - Failed to manually connect socket:', error);
    }
  };

  const value = {
    socket,
    connectSocket,
    isConnected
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
