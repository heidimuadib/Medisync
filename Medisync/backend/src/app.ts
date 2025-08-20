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

export default app;



