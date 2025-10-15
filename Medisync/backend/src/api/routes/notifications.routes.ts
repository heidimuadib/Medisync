import { Router } from 'express';
import { getNotifications, markNotificationAsRead, registerPushToken } from '../modules/notifications/notifications.controller';
import { protect } from '../middleware/auth.middleware';
import { sendPushNotification } from '../../services/fcm.service';

const router = Router();

// All routes require authentication
router.use(protect);

// Get user's notifications
router.get('/', getNotifications);

// Mark notification as read
router.post('/mark-read', markNotificationAsRead);

// Register push token for push notifications
router.post('/register-token', registerPushToken);

// POST /api/notifications/test-fcm
router.post('/test-fcm', async (req, res) => {
  const { deviceToken, title, body, data } = req.body;
  if (!deviceToken || !title || !body) {
    return res.status(400).json({ error: 'deviceToken, title and body are required.' });
  }
  const result = await sendPushNotification(deviceToken, title, body, data || {});
  if (result.success) {
    res.json({ success: true, response: result.response });
  } else {
    res.status(500).json({ success: false, error: result.error });
  }
});

export default router;
