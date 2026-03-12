import { Pool } from 'pg';
import { config } from '../config/index.js';

const pool = new Pool({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    database: config.db.database,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : undefined,
});

async function run() {
    try {
        console.log('Creating denormalized conversations table...');

        await pool.query(`
      CREATE TABLE IF NOT EXISTS conversations (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        patient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        staff_id UUID REFERENCES users(id) ON DELETE CASCADE,
        doctor_id UUID REFERENCES users(id) ON DELETE CASCADE,
        last_message_text TEXT,
        last_message_time TIMESTAMP WITH TIME ZONE,
        last_message_sender_id UUID REFERENCES users(id) ON DELETE SET NULL,
        unread_patient_count INT DEFAULT 0,
        unread_staff_count INT DEFAULT 0,
        unread_doctor_count INT DEFAULT 0,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        UNIQUE(patient_id, staff_id) -- Assuming one main conversation thread per patient+staff pair
      );
    `);

        console.log('Table "conversations" created successfully.');

        console.log('Applying database query optimization indexes for quick wins...');

        // Add covering indexes to make the existing queries hyper-fast until the full conversations table migration is done
        await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_messages_sender_id ON messages(sender_id);
      CREATE INDEX IF NOT EXISTS idx_messages_created_at_desc ON messages(created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_message_recipients_message_user ON message_recipients(message_id, user_id);
      CREATE INDEX IF NOT EXISTS idx_message_recipients_user_unread ON message_recipients(user_id) WHERE is_read = false AND is_deleted = false;
      CREATE INDEX IF NOT EXISTS idx_messages_sent_via_staff_id ON messages(sent_via_staff_id);
    `);

        console.log('Optimization indexes applied successfully.');

    } catch (error) {
        console.error('Error setting up phase 1 optimizations:', error);
    } finally {
        await pool.end();
    }
}

run();
