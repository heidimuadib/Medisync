import http from 'http';
import { Server } from 'socket.io';
import Redis from 'ioredis';
import { createAdapter } from '@socket.io/redis-adapter';
import app from './app.js';
import { config } from './config/index.js';
import registerSocketHandlers from './sockets/index.js';
import { socketService } from './services/socket.service.js';

// Init background queue services (this instantiates Redis / queues optionally)
import './services/queue.service.js';

// Handle uncaught exceptions and unhandled rejections
process.on('uncaughtException', (error: Error) => {
  console.error('Uncaught Exception:', error);
  // Don't exit the process, just log the error
});

process.on('unhandledRejection', (reason: any, promise: Promise<any>) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  // Don't exit the process, just log the error
});

const port = Number(config.port);

const httpServer = http.createServer(app);
// Build Socket.IO CORS origins from env + defaults
const socketOrigins: (string | RegExp)[] = [
  // Web development ports on localhost
  'http://localhost:5173', // Vite default
  'http://localhost:3000', // React default
  'http://localhost:8080', // Common dev port
  'http://localhost:8081', // Alternative port
  'http://localhost:4173', // Vite preview
  'http://localhost:5174', // Vite alternative

  // Allow any localhost port for development
  /^http:\/\/localhost:\d+$/,

  // Allow any network IP on any port (for mobile access)
  /^http:\/\/10\.\d+\.\d+\.\d+:\d+$/, // 10.x.x.x network
  /^http:\/\/192\.168\.\d+\.\d+:\d+$/, // 192.168.x.x network
  /^http:\/\/172\.\d+\.\d+\.\d+:\d+$/, // 172.x.x.x network
  /^http:\/\/169\.254\.\d+\.\d+:\d+$/, // Link-local addresses

  // Allow any private network IP (covers all common private IP ranges)
  /^http:\/\/(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[0-1])\.|169\.254\.)\d+\.\d+:\d+$/,

  // Allow Vercel deployments
  /^https:\/\/.*\.vercel\.app$/,
];
// Add production web origin from env
if (process.env.CORS_ORIGIN_WEB) socketOrigins.push(process.env.CORS_ORIGIN_WEB);

export const io = new Server(httpServer, {
  cors: {
    origin: (process.env.CORS_ALLOW_ALL || '').toLowerCase() === 'true' ? true : socketOrigins,
    credentials: true
  }
});

// Configure Redis adapter if REDIS_URL is provided -> enables scaling Socket.IO across instances
if (config.redisUrl) {
  try {
    const pubClient = new Redis.default(config.redisUrl);
    const subClient = pubClient.duplicate();
    io.adapter(createAdapter(pubClient, subClient));
    console.log('[Socket.IO] Redis adapter enabled. Ready for horizontal scaling.');
  } catch (err) {
    console.warn('[Socket.IO] Failed to connect Redis adapter:', err);
  }
} else {
  console.log('[Socket.IO] Running in standalone memory mode (No REDIS_URL provided).');
}

registerSocketHandlers(io);
socketService.setIO(io);

// Make io globally available for controllers
(global as any).io = io;

// Listen on all network interfaces (0.0.0.0) to allow external access
httpServer.listen(port, '0.0.0.0', () => {
  console.log(`[medisync] server listening on 0.0.0.0:${port}`);
  console.log(`[medisync] accessible from:`);
  console.log(`  - Local: http://localhost:${port}`);
  console.log(`  - Network: http://0.0.0.0:${port}`);
  console.log(`  - External IPs: http://[your-ip]:${port}`);
});



