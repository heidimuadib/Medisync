import 'dotenv/config';
import express from 'express';
import cors, { CorsOptions } from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

// Get __dirname equivalent for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Global request logger for debugging
app.use((req, res, next) => {
  console.log(`[REQ] ${req.method} ${req.url}`);
  next();
});

// Trust the first proxy (Render/Heroku/etc)
app.set('trust proxy', 1);


const baseOrigins = [
  process.env.CORS_ORIGIN_WEB || 'http://localhost:5173',
  process.env.CORS_ORIGIN_MOBILE || 'http://localhost:3000',
  'http://localhost:19006', // Expo web default
  'http://localhost:8081', // Expo web alternative port
  // Allow external network access
  /^http:\/\/10\.\d+\.\d+\.\d+:\d+$/, // 10.x.x.x network
  /^http:\/\/192\.168\.\d+\.\d+:\d+$/, // 192.168.x.x network
  /^http:\/\/172\.\d+\.\d+\.\d+:\d+$/, // 172.x.x.x network
];
const extraOrigins = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map((o: string) => o.trim())
  .filter(Boolean);
const allowedOrigins = Array.from(new Set([...baseOrigins, ...extraOrigins]));

const allowAllOrigins = (process.env.CORS_ALLOW_ALL || '').toLowerCase() === 'true';
console.log('[CORS Debug] CORS_ALLOW_ALL env:', process.env.CORS_ALLOW_ALL, '=> allowAllOrigins:', allowAllOrigins);
console.log('[CORS Debug] CORS_ORIGIN_WEB env:', process.env.CORS_ORIGIN_WEB);
const corsOptions: CorsOptions = allowAllOrigins
  ? {
    origin: true, // reflect request origin
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
  }
  : {
    origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);

      // Allow network IPs for development
      if (origin && (
        origin.includes('localhost') ||
        origin.includes('127.0.0.1') ||
        /^http:\/\/10\.\d+\.\d+\.\d+:\d+$/.test(origin) ||
        /^http:\/\/192\.168\.\d+\.\d+:\d+$/.test(origin) ||
        /^http:\/\/172\.\d+\.\d+\.\d+:\d+$/.test(origin)
      )) {
        return callback(null, true);
      }

      console.log('CORS blocked origin:', origin);
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
  };

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));
app.use(helmet());
app.use(express.json({ limit: '1mb' }));
// Configure rate limiting (relaxed in development to avoid 429s during local testing)
const isProduction = (process.env.NODE_ENV || '').toLowerCase() === 'production';
const globalRateLimiter = rateLimit({
  windowMs: isProduction ? 15 * 60 * 1000 : 60 * 1000,
  // Higher limit in development to accommodate dashboard widgets firing in parallel
  limit: isProduction ? 200 : 3000,
  standardHeaders: true,
  legacyHeaders: false
});

// Message-specific rate limiting (stricter for chat)
const messageRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  limit: isProduction ? 30 : 100, // 30 messages per minute in production
  standardHeaders: true,
  legacyHeaders: false,
  message: 'Too many messages sent, please slow down'
});

// app.use(globalRateLimiter); // DISABLED FOR TESTING
// app.use('/chat/send', messageRateLimiter); // DISABLED FOR TESTING
// app.use('/messages', messageRateLimiter); // DISABLED FOR TESTING

// Ensure uploads directory exists
const uploadsDir = path.join(process.cwd(), 'uploads');
const avatarsDir = path.join(uploadsDir, 'avatars');
const productsDir = path.join(uploadsDir, 'products');
const chatImagesDir = path.join(uploadsDir, 'chat-images');
const chatAudioDir = path.join(uploadsDir, 'chat-audio');

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
if (!fs.existsSync(avatarsDir)) {
  fs.mkdirSync(avatarsDir, { recursive: true });
}
if (!fs.existsSync(productsDir)) {
  fs.mkdirSync(productsDir, { recursive: true });
}
if (!fs.existsSync(chatImagesDir)) {
  fs.mkdirSync(chatImagesDir, { recursive: true });
}
if (!fs.existsSync(chatAudioDir)) {
  fs.mkdirSync(chatAudioDir, { recursive: true });
}

app.get('/uploads/chat-audio/:filename', (req: any, res: any) => {
  const filename = req.params.filename;
  const filePath = path.join(process.cwd(), 'uploads/chat-audio', filename);

  if (fs.existsSync(filePath)) {
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('Access-Control-Allow-Origin', '*');
    return res.sendFile(filePath);
  } else {
    // Log the failure for debugging
    console.error(`❌ Manual 404 for audio: ${filePath}`);
    return res.status(404).json({
      error: 'Audio file not found',
      path: filePath,
      cwd: process.cwd()
    });
  }
});

// Serve uploads statically (backup/generic)
app.use('/uploads', (req: any, res: any, next: any) => {
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.setHeader('Access-Control-Allow-Origin', '*');
  next();
}, express.static(path.join(process.cwd(), 'uploads'), {
  maxAge: '1d',
  index: false,
  fallthrough: true
}));

// Serve product images statically
app.use('/images', (req: any, res: any, next: any) => {
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  next();
}, express.static(path.join(__dirname, '../../web/public/images')));

// Initialize database connection
import './config/database.js';

import apiRouter from './api/routes/index.js';

app.use('/api', apiRouter);

// Test endpoint to verify backend is working
app.get('/test', (req: any, res: any) => {
  res.json({
    message: 'Backend is running!',
    timestamp: new Date().toISOString(),
    cors: {
      allowedOrigins,
      allowAllOrigins
    }
  });
});

// Ping endpoint for UptimeRobot monitoring (keeps Render server awake)
app.get('/ping', (req: any, res: any) => {
  res.status(200).send('Server alive');
});

// Test uploads directory
app.get('/test-uploads', (req: any, res: any) => {
  try {
    const uploadsDir = path.join(process.cwd(), 'uploads');
    const avatarsDir = path.join(uploadsDir, 'avatars');
    const chatAudioDir = path.join(uploadsDir, 'chat-audio');
    const chatImagesDir = path.join(uploadsDir, 'chat-images');

    const uploadsExists = fs.existsSync(uploadsDir);
    const avatarsExists = fs.existsSync(avatarsDir);
    const chatAudioExists = fs.existsSync(chatAudioDir);
    const chatImagesExists = fs.existsSync(chatImagesDir);

    const uploadsFiles = uploadsExists ? fs.readdirSync(uploadsDir).filter((f: string) => !fs.statSync(path.join(uploadsDir, f)).isDirectory()) : [];
    const avatarsFiles = avatarsExists ? fs.readdirSync(avatarsDir) : [];
    const chatAudioFiles = chatAudioExists ? fs.readdirSync(chatAudioDir) : [];
    const chatImagesFiles = chatImagesExists ? fs.readdirSync(chatImagesDir) : [];

    res.json({
      process: {
        cwd: process.cwd(),
        argv: process.argv,
        env: {
          NODE_ENV: process.env.NODE_ENV,
          PORT: process.env.PORT
        }
      },
      directories: {
        uploads: { path: uploadsDir, exists: uploadsExists, files: uploadsFiles },
        avatars: { path: avatarsDir, exists: avatarsExists, files: avatarsFiles },
        chatAudio: { path: chatAudioDir, exists: chatAudioExists, files: chatAudioFiles },
        chatImages: { path: chatImagesDir, exists: chatImagesExists, files: chatImagesFiles }
      },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
  }
});

// Health endpoint for network testing
app.get('/api/health', (req: any, res: any) => {
  res.json({
    status: 'OK',
    message: 'Backend is healthy!',
    timestamp: new Date().toISOString(),
    cors: {
      allowedOrigins,
      allowAllOrigins
    }
  });
});

// Test Socket.IO broadcasting endpoint
app.post('/api/test-socket', async (req: any, res: any) => {
  try {
    const { message } = req.body;
    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    // Import socket service here to avoid circular dependencies
    const { socketService } = await import('./services/socket.service.js');

    // Broadcast a test message
    socketService.broadcastNewMessage({
      id: 'test-' + Date.now(),
      sender_id: 'test-sender',
      content: message,
      created_at: new Date().toISOString()
    });

    res.json({
      success: true,
      message: 'Test message broadcasted via Socket.IO',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error testing socket:', error);
    res.status(500).json({ error: 'Failed to test socket' });
  }
});

export default app;



