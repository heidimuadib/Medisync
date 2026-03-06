import multer from 'multer';
import { chatAudioStorage } from '../../config/cloudinary.js';

export const chatAudioUpload = multer({
    storage: chatAudioStorage,
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
});
