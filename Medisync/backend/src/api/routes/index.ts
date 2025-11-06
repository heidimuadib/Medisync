import { Router } from 'express';
import { pool } from '../../config/database';
import { protect } from '../middleware/auth.middleware';
import authRoutes from './auth.routes';
import queueRoutes from './queue.routes';
import dashboardRoutes from './dashboard.routes';
import doctorRoutes from './doctor.routes';
import adminRoutes from './admin.routes';
import patientRoutes from './patient.routes';
import usersRoutes from './users.routes';
import chatRoutes from './chat.routes';
import notificationsRoutes from './notifications.routes';
import staffRoutes from './staff.routes';
import inventoryApiRoutes from '../../../INVENTORY/routes/inventory.api.routes';
import productRoutes from '../../../INVENTORY/routes/product.routes';
import supplierRoutes from '../../../INVENTORY/routes/supplier.routes';
import posRoutes from '../../../POS/routes/pos.routes';
import posDashboardRoutes from '../../../POS/routes/pos-dashboard.routes';

const router = Router();

router.get('/health', (req, res) => {
  res.json({ ok: true, service: 'medisync-backend', time: new Date().toISOString() });
});

// Add database connection test endpoint
router.get('/db-test', async (req, res) => {
  try {
    const { pool } = await import('../../config/database');
    const client = await pool.connect();
    const result = await client.query('SELECT NOW() as current_time');
    client.release();
    res.json({
      ok: true,
      message: 'Database connected successfully',
      currentTime: result.rows[0].current_time,
      dbConfig: {
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 5432,
        user: process.env.DB_USER || 'user',
        database: process.env.DB_NAME || 'medisync'
      }
    });
  } catch (error: any) {
    res.status(500).json({
      ok: false,
      message: 'Database connection failed',
      error: error.message,
      dbConfig: {
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 5432,
        user: process.env.DB_USER || 'user',
        database: process.env.DB_NAME || 'medisync'
      }
    });
  }
});

router.get('/email-test', async (req, res) => {
  try {
    const { sendVerificationEmail } = await import('../../services/email.service');
    const result = await sendVerificationEmail('test@example.com', '123456', 'Test User');
    res.json({
      ok: true,
      message: 'Email test completed',
      emailSent: result
    });
  } catch (error: any) {
    res.status(500).json({
      ok: false,
      message: 'Email test failed',
      error: error.message
    });
  }
});

// Simple test endpoint for debugging
router.get('/simple-test', (req, res) => {
  res.json({ 
    ok: true, 
    message: 'Simple endpoint working',
    timestamp: new Date().toISOString(),
    headers: req.headers
  });
});

// Test POST endpoint
router.post('/test-post', (req, res) => {
  res.json({ 
    ok: true, 
    message: 'POST endpoint working',
    body: req.body,
    timestamp: new Date().toISOString()
  });
});



// Cleanup endpoint for expired unverified users
router.post('/cleanup-users', async (req, res) => {
  try {
    const { cleanupExpiredUnverifiedUsers } = await import('../modules/auth/auth.service');
    const count = await cleanupExpiredUnverifiedUsers();
    res.json({
      ok: true,
      message: `Cleanup completed. Removed ${count} expired users.`
    });
  } catch (error: any) {
    res.status(500).json({
      ok: false,
      message: 'Cleanup failed',
      error: error.message
    });
  }
});

router.use('/auth', authRoutes);
router.use('/queue', queueRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/doctor', doctorRoutes);
router.use('/patient', patientRoutes);
router.use('/admin', adminRoutes);
router.use('/staff', staffRoutes);
router.use('/users', usersRoutes);
router.use('/chat', chatRoutes);
router.use('/notifications', notificationsRoutes);

// Conversations endpoint - returns conversations for current user
router.get('/conversations', protect, async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });
    
    console.log('Fetching conversations for user:', userId);
    
    // Get ALL users (with or without messages) - this way users can always find contacts to message
    const { rows } = await pool.query(`
      SELECT 
        u.id, 
        u.email, 
        u.profile_picture_url,
        u.role,
        COALESCE(d.first_name || ' ' || d.last_name, p.first_name || ' ' || p.last_name, s.first_name || ' ' || s.last_name, '') as name,
        COALESCE(d.first_name, p.first_name, s.first_name, '') as first_name,
        COALESCE(d.last_name, p.last_name, s.last_name, '') as last_name,
        m.content as lastMessage, 
        m.created_at as lastMessageTime,
        m.sender_id as lastMessageSenderId,
        COALESCE(un.unreadCount, 0) AS unreadCount
      FROM users u
      LEFT JOIN doctors d ON u.id = d.user_id AND u.role = 'DOCTOR'
      LEFT JOIN patients p ON u.id = p.user_id AND u.role = 'PATIENT'
      LEFT JOIN staff s ON u.id = s.user_id AND u.role = 'STAFF'
      LEFT JOIN LATERAL (
        SELECT content, created_at, sender_id FROM messages
        WHERE (sender_id = u.id AND receiver_id = $1) OR (sender_id = $1 AND receiver_id = u.id)
        ORDER BY created_at DESC LIMIT 1
      ) m ON TRUE
      LEFT JOIN LATERAL (
        SELECT COUNT(*) as unreadCount FROM messages
        WHERE sender_id = u.id AND receiver_id = $1 AND is_read = false
      ) un ON TRUE
      WHERE u.id != $1 AND (u.role = 'DOCTOR' OR u.role = 'PATIENT' OR u.role = 'STAFF')
      ORDER BY COALESCE(m.created_at, '1970-01-01'::timestamp) DESC, COALESCE(d.first_name, p.first_name, s.first_name, '') ASC
    `, [userId]);
    
    console.log(`Returning ${rows.length} contacts/conversations`);
    res.json(rows);
  } catch (error) {
    console.error('Error fetching conversations:', error);
    res.status(500).json({ 
      message: 'Failed to fetch conversations', 
      error: (error as any)?.message || String(error),
      details: (error as any)?.detail 
    });
  }
});
router.use('/inventory', inventoryApiRoutes);
router.use('/inventory/product', productRoutes);
// Note: /inventory/suppliers is handled by inventoryApiRoutes above
router.use('/pos', posRoutes);
router.use('/pos-dashboard', posDashboardRoutes);
// Other routes will be added here

export default router;
