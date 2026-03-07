import multer from 'multer';
import { productStorage } from '../../src/config/cloudinary.js';

// Configure multer for Cloudinary image uploads
export const upload = multer({
  storage: productStorage,
  fileFilter: (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'));
    }
  },
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  }
});

// Middleware for single image upload
export const uploadSingleImage = upload.single('image');

