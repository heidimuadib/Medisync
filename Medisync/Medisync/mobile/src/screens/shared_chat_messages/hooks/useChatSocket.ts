import { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { getSocketUrl } from '../../../utils/networkConfig';
import { useSocket } from '../../../context/SocketContext';

export function useChatSocket(token: string | null) {
  const { socket: globalSocket, isConnected: globalConnected } = useSocket();
  const [localSocket, setLocalSocket] = useState<Socket | null>(null);
  const [localConnected, setLocalConnected] = useState(false);

  useEffect(() => {
    // If we have a global socket, use it
    if (globalSocket) return;

    // Fallback to local connection if no global socket provided
    if (!token) return;
    const s = io(getSocketUrl(), { auth: { token } });
    setLocalSocket(s);
    s.on('connect', () => setLocalConnected(true));
    s.on('disconnect', () => setLocalConnected(false));
    return () => {
      s.disconnect();
      setLocalSocket(null);
    };
  }, [token, globalSocket]);

  return { 
    socket: globalSocket || localSocket, 
    connected: globalSocket ? globalConnected : localConnected 
  };
}
