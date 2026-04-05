import { Router } from 'express';
import { protect } from '../middleware/auth.middleware.js';
import { getMessages, sendMessage, deleteMessageForMe, deleteMessageForEveryone, editMessage, uploadChatImage, uploadChatFile, uploadChatAudio, getDoctorStaff } from '../modules/chat/chat.controller.js';
import { chatImageUpload } from '../middleware/chat-upload.middleware.js';
import { chatFileUpload } from '../middleware/chat-file-upload.middleware.js';
import { chatAudioUpload } from '../middleware/chat-audio-upload.middleware.js';

const router = Router();

// Get chat messages between two users
router.get('/messages/:otherUserId', protect, getMessages);

// Send a message (legacy path kept)
router.post('/send', protect, sendMessage);

// Send a message (clean path)
router.post('/messages', protect, sendMessage);

// Upload chat image
router.post('/upload-image', protect, (req: any, res: any, next: any) => {
    chatImageUpload.single('image')(req, res, (err: any) => {
        if (err) {
            console.error('❌ Multer error (image):', err.message);
            return res.status(400).json({ message: err.message });
        }
        next();
    });
}, uploadChatImage);

// Upload chat file
router.post('/upload-file', protect, (req: any, res: any, next: any) => {
    chatFileUpload.single('image')(req, res, (err: any) => {
        if (err) {
            console.error('❌ Multer error (file):', err.message);
            return res.status(400).json({ message: err.message });
        }
        next();
    });
}, uploadChatFile);

// Upload chat audio
router.post('/upload-audio', protect, (req: any, res: any, next: any) => {
    chatAudioUpload.single('audio')(req, res, (err: any) => {
        if (err) {
            console.error('❌ Multer error (audio):', err.message);
            return res.status(400).json({ message: err.message });
        }
        next();
    });
}, uploadChatAudio);

// Soft delete for me
router.delete('/messages/:messageId/me', protect, deleteMessageForMe);

// Edit message (sender only)
router.put('/messages/:messageId', protect, editMessage);

// Soft delete for everyone (sender only)
router.delete('/messages/:messageId/everyone', protect, deleteMessageForEveryone);

export default router;
