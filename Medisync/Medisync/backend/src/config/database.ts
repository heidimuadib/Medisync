import { Pool } from 'pg';
import { config } from './index.js';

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

pool.on('connect', () => {
  console.log('Connected to the database');
});

pool.on('error', (err: any) => {
  console.error('Database connection error:', err);
  console.log('Continuing without database connection...');
  console.log('The application will use mock data for development when database is unavailable.');
});

// Auto-run essential schema migrations on startup
(async () => {
  try {
    const client = await pool.connect();
    
    // Add was_approved column if missing (essential for doctor workflow)
    await client.query(`
      ALTER TABLE appointments 
      ADD COLUMN IF NOT EXISTS was_approved BOOLEAN DEFAULT FALSE;
    `);
    
    // Backfill historical data so existing approved appointments don't disappear from doctor dashboard
    await client.query(`
      UPDATE appointments
      SET was_approved = TRUE
      WHERE status IN ('APPROVED', 'IN_PROGRESS', 'COMPLETED', 'NO_SHOW')
      AND was_approved = FALSE;
    `);
    
    console.log('[DB Auto-Migration] Verified was_approved column exists and is initialized.');
    client.release();
  } catch (err) {
    console.error('[DB Auto-Migration] Could not apply schema migrations:', err);
  }
})();
