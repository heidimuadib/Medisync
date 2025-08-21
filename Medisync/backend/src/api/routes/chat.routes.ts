import { Router } from 'express';
import { protect } from '../middleware/auth.middleware';
import { getMessages, sendMessage } from '../controllers/chat.controller';

const router = Router();

// Get chat messages between two users
router.get('/messages/:otherUserId', protect, getMessages);

// Send a message
router.post('/send', protect, sendMessage);

export default router;
