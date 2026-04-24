import { Pool } from 'pg';
import { config } from './index.js';

// Queue timezone: ensures CURRENT_DATE, NOW(), etc. all use Manila time
// This is CRITICAL for queue expiry — without it, the DB server (UTC on Render)
// would think it's still "yesterday" until 8AM Manila time.
const QUEUE_TZ = process.env.QUEUE_TZ || 'Asia/Manila';

export const pool = new Pool({
  host: config.db.host,
  port: config.db.port,
  user: config.db.user,
  password: config.db.password,
  database: config.db.database,
  // Scalability settings for thousands of users
  max: 100, // Maximum connections in pool
  min: 10,  // Minimum connections in pool
  idleTimeoutMillis: 30000, // Close idle connections after 30s
  connectionTimeoutMillis: 2000, // Timeout after 2s
  // Enable SSL for cloud-hosted databases (Supabase, Railway, etc.)
  ...(process.env.NODE_ENV === 'production' ? { ssl: { rejectUnauthorized: false } } : {}),
});

// Set Manila timezone on EVERY new connection so CURRENT_DATE = Manila date
pool.on('connect', (client) => {
  client.query(`SET timezone = '${QUEUE_TZ}'`).catch((err: any) => {
    console.error('Failed to set timezone on connection:', err.message);
  });
  
  // Self-healing migration: Ensure room_number exists in doctors table
  client.query(`ALTER TABLE doctors ADD COLUMN IF NOT EXISTS room_number TEXT`).catch((err: any) => {
    console.warn('Migration: room_number check failed (might already exist or permission error):', err.message);
  });

  console.log('Connected to the database');
});

pool.on('error', (err: any) => {
  console.error('Database connection error:', err);
  console.log('Continuing without database connection...');
  console.log('The application will use mock data for development when database is unavailable.');
});
