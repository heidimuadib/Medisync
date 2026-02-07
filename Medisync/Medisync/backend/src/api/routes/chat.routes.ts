import { Router } from 'express';
import { protect } from '../middleware/auth.middleware';
import { getMessages, sendMessage, deleteMessageForMe, deleteMessageForEveryone, uploadChatImage, uploadChatFile, uploadChatAudio } from '../modules/chat/chat.controller';
import { chatImageUpload } from '../middleware/chat-upload.middleware';
import { chatFileUpload } from '../middleware/chat-file-upload.middleware';
import { chatAudioUpload } from '../middleware/chat-audio-upload.middleware';

const router = Router();

// Get chat messages between two users
router.get('/messages/:otherUserId', protect, getMessages);

// Send a message (legacy path kept)
router.post('/send', protect, sendMessage);

// Send a message (clean path)
router.post('/messages', protect, sendMessage);

// Upload chat image
router.post('/upload-image', protect, chatImageUpload.single('image'), uploadChatImage);

// Upload chat file
router.post('/upload-file', protect, chatFileUpload.single('image'), uploadChatFile);

// Upload chat audio
router.post('/upload-audio', protect, chatAudioUpload.single('audio'), uploadChatAudio);

// Soft delete for me
router.delete('/messages/:messageId/me', protect, deleteMessageForMe);

// Soft delete for everyone (sender only)
router.delete('/messages/:messageId/everyone', protect, deleteMessageForEveryone);

export default router;
