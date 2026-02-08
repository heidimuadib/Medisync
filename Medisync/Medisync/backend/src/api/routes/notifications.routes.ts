import { Router } from 'express';
import { getNotifications, markNotificationAsRead, registerPushToken } from '../modules/notifications/notifications.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = Router();

// All routes require authentication
router.use(protect);

// Get user's notifications
router.get('/', getNotifications);

// Mark notification as read
router.post('/mark-read', markNotificationAsRead);

// Register push token for push notifications
router.post('/register-token', registerPushToken);

// Test endpoint to check if user has push token
router.get('/check-token', async (req, res) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) {
      return res.status(401).json({ message: 'User not authenticated' });
    }
    
    const { getUserPushToken } = await import('../modules/notifications/notifications.controller.js');
    const token = await getUserPushToken(userId);
    
    // Check device_tokens table directly for debugging
    const { pool } = await import('../../config/database.js');
    
    const deviceTokenResult = await pool.query(
      'SELECT expo_push_token, platform, created_at FROM device_tokens WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1',
      [userId]
    );
    
    res.json({
      userId,
      hasToken: !!token,
      token: token ? token.substring(0, 20) + '...' : null,
      debug: {
        deviceTokensTable: {
          count: deviceTokenResult.rows.length,
          token: deviceTokenResult.rows.length > 0 ? deviceTokenResult.rows[0].expo_push_token?.substring(0, 20) + '...' : null,
          platform: deviceTokenResult.rows.length > 0 ? deviceTokenResult.rows[0].platform : null,
          created_at: deviceTokenResult.rows.length > 0 ? deviceTokenResult.rows[0].created_at : null
        }
      }
    });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to check token', error: error.message });
  }
});

export default router;
