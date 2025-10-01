import { Router } from 'express';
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
import posRoutes from '../../../POS/routes/pos.routes';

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
router.use('/inventory', inventoryApiRoutes);
router.use('/inventory/product', productRoutes);
router.use('/pos', posRoutes);
// Other routes will be added here

export default router;
