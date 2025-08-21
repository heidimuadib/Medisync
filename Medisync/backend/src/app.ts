import 'dotenv/config';
import express from 'express';
import cors, { CorsOptions } from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

const app = express();

app.use(helmet());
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
  .map(o => o.trim())
  .filter(Boolean);
const allowedOrigins = Array.from(new Set([...baseOrigins, ...extraOrigins]));

const allowAllOrigins = (process.env.CORS_ALLOW_ALL || '').toLowerCase() === 'true';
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
app.use(express.json({ limit: '1mb' }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 200 }));

// Initialize database connection
import './config/database';

import apiRouter from './api/routes/index';

app.use('/api', apiRouter);

// Test endpoint to verify backend is working
app.get('/test', (req, res) => {
  res.json({ 
    message: 'Backend is running!', 
    timestamp: new Date().toISOString(),
    cors: {
      allowedOrigins,
      allowAllOrigins
    }
  });
});

// Health endpoint for network testing
app.get('/api/health', (req, res) => {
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

export default app;



