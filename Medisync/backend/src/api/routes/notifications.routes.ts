import { Router } from 'express';
import { getNotifications, markNotificationAsRead, registerPushToken } from '../modules/notifications/notifications.controller';
import { protect } from '../middleware/auth.middleware';

const router = Router();

// All routes require authentication
router.use(protect);

// Get user's notifications
router.get('/', getNotifications);

// Mark notification as read
router.post('/mark-read', markNotificationAsRead);

// Register push token for push notifications
router.post('/register-token', registerPushToken);

export default router;
