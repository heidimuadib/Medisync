import { Router } from 'express';
import { protect } from '../middleware/auth.middleware';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { 
  getDoctors, 
  getDoctorsWithConversations, 
  getPatientsWithConversations,
  getUserById,
  updateProfilePicture,
  getStaff
} from '../controllers/users.controller';

const router = Router();

// Multer storage for avatars
const avatarsDir = path.join(process.cwd(), 'uploads', 'avatars');
if (!fs.existsSync(avatarsDir)) {
  fs.mkdirSync(avatarsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, avatarsDir);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname) || '.jpg';
    const base = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '');
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `${unique}${ext}`);
  }
});

const upload = multer({ storage });

// Get all doctors
router.get('/doctors', protect, getDoctors);

// Get doctors with conversations for a specific user
router.get('/doctors/conversations', protect, getDoctorsWithConversations);

// Get patients with conversations for a specific user (doctor)
router.get('/patients/conversations', protect, getPatientsWithConversations);

// Get staff list
router.get('/staff', protect, getStaff);

// Get user by ID
router.get('/:id', protect, getUserById);

// Upload profile picture
router.post('/me/profile-picture', protect, upload.single('avatar'), updateProfilePicture);

export default router;
