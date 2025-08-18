import { createContext, useContext, useEffect, useMemo, useRef } from 'react';
import { io, Socket } from 'socket.io-client';

type SocketContextType = Socket | null;

const SocketContext = createContext<SocketContextType>(null);

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('access_token');
    socketRef.current = io(import.meta.env.VITE_SOCKET_URL, { auth: { token } });
    return () => socketRef.current?.disconnect();
  }, []);

  const value = useMemo(() => socketRef.current, [socketRef.current]);
  return (
    <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}

import { createContext, useContext, ReactNode } from 'react';
import { Socket } from 'socket.io-client';
import { socket } from '../services/socket';

const SocketContext = createContext<Socket | undefined>(undefined);

export const SocketProvider = ({ children }: { children: ReactNode }) => {
  return (
    <SocketContext.Provider value={socket}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (context === undefined) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};
