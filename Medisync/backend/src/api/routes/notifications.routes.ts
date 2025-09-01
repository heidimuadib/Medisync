import { Router } from 'express';
import { getNotifications, markNotificationRead } from '../controllers/notifications.controller';
import { protect } from '../middleware/auth.middleware';

const router = Router();

router.get('/', protect, getNotifications);
router.post('/mark-read', protect, markNotificationRead);

export default router;
