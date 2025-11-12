import { Router } from 'express';
import { protect } from '../middleware/auth.middleware';
import { getMessages, sendMessage, deleteMessageForMe, deleteMessageForEveryone } from '../modules/chat/chat.controller';

const router = Router();

// Get chat messages between two users
router.get('/messages/:otherUserId', protect, getMessages);

// Send a message (legacy path kept)
router.post('/send', protect, sendMessage);

// Send a message (clean path)
router.post('/messages', protect, sendMessage);

// Soft delete for me
router.delete('/messages/:messageId/me', protect, deleteMessageForMe);

// Soft delete for everyone (sender only)
router.delete('/messages/:messageId/everyone', protect, deleteMessageForEveryone);

export default router;
