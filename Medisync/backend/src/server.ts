import http from 'http';
import { Server } from 'socket.io';
import app from './app';
import { config } from './config';
import registerSocketHandlers from './sockets';
import { socketService } from './services/socket.service';

const port = Number(config.port);

const httpServer = http.createServer(app);
export const io = new Server(httpServer, {
  cors: {
    origin: [
      config.cors.origin_web, 
      config.cors.origin_mobile,
      'http://localhost:8081', // Mobile web port
      'http://localhost:5173', // Web app port
      'http://localhost:3000', // Alternative port
      // Allow external network access
      /^http:\/\/10\.\d+\.\d+\.\d+:\d+$/, // 10.x.x.x network
      /^http:\/\/192\.168\.\d+\.\d+:\d+$/, // 192.168.x.x network
      /^http:\/\/172\.\d+\.\d+\.\d+:\d+$/, // 172.x.x.x network
    ],
    credentials: true
  }
});

registerSocketHandlers(io);
socketService.setIO(io);

// Listen on all network interfaces (0.0.0.0) to allow external access
httpServer.listen(port, '0.0.0.0', () => {
  console.log(`[medisync] server listening on 0.0.0.0:${port}`);
  console.log(`[medisync] accessible from:`);
  console.log(`  - Local: http://localhost:${port}`);
  console.log(`  - Network: http://0.0.0.0:${port}`);
  console.log(`  - External IPs: http://[your-ip]:${port}`);
});



