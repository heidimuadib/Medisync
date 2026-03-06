import multer from 'multer';
import { chatFilesStorage } from '../../config/cloudinary.js';

export const chatFileUpload = multer({
    storage: chatFilesStorage,
    limits: { fileSize: 20 * 1024 * 1024 }, // 20MB limit
});
