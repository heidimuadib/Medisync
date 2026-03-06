import multer from 'multer';
import { chatImagesStorage } from '../../config/cloudinary.js';

export const chatImageUpload = multer({
  storage: chatImagesStorage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB for images/videos
});
