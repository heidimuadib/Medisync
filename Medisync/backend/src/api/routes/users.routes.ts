import { Router } from 'express';
import { protect } from '../middleware/auth.middleware';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
// import { 
//   getDoctors, 
//   getDoctorsWithConversations, 
//   getPatientsWithConversations,
//   getUserById,
//   updateProfilePicture,
//   getStaff
// } from '../modules/users/users.controller';
import { pool } from '../../config/database';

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

// Add working endpoints for chat/messages
// Get all doctors
router.get('/doctors', protect, async (req, res) => {
  try {
    const { rows } = await pool.query("SELECT id, first_name, last_name, email, profile_picture_url FROM users WHERE role = 'DOCTOR'");
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch doctors', error: (error as any).message });
  }
});

// Get all staff
router.get('/staff', protect, async (req, res) => {
  try {
    const { rows } = await pool.query("SELECT id, first_name, last_name, email, profile_picture_url FROM users WHERE role = 'STAFF'");
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch staff', error: (error as any).message });
  }
});

// Get doctors with conversations for a specific user (patient)
router.get('/doctors/conversations', protect, async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });
    // This is a sample query. Adjust to your schema for real conversations.
    const { rows } = await pool.query(`
      SELECT d.id, d.first_name, d.last_name, d.email, d.profile_picture_url,
        m.content as lastMessage, m.created_at as lastMessageTime
      FROM users d
      LEFT JOIN LATERAL (
        SELECT content, created_at FROM messages
        WHERE (sender_id = d.id AND receiver_id = $1) OR (sender_id = $1 AND receiver_id = d.id)
        ORDER BY created_at DESC LIMIT 1
      ) m ON TRUE
      WHERE d.role = 'DOCTOR'
      ORDER BY m.created_at DESC NULLS LAST
    `, [userId]);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch doctor conversations', error: (error as any).message });
  }
});

// Get all patients
router.get('/patients', protect, async (req, res) => {
  try {
    const { rows } = await pool.query("SELECT id, first_name, last_name, email, profile_picture_url FROM users WHERE role = 'PATIENT'");
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch patients', error: (error as any).message });
  }
});

// Get patients with conversations for current user (staff)
router.get('/patients/conversations', protect, async (req, res) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) { return res.status(401).json({ message: 'Unauthorized' }); }

    const { rows } = await pool.query(
      `SELECT p.id, p.first_name, p.last_name, p.email, p.profile_picture_url,
              lm.content AS lastMessage, lm.created_at AS lastMessageTime,
              COALESCE(un.unread_count, 0) AS unreadCount
       FROM users p
       LEFT JOIN LATERAL (
         SELECT m.content, m.created_at
         FROM messages m
         WHERE (m.sender_id = p.id AND m.receiver_id = $1)
            OR (m.sender_id = $1 AND m.receiver_id = p.id)
         ORDER BY m.created_at DESC
         LIMIT 1
       ) lm ON TRUE
       LEFT JOIN LATERAL (
         SELECT COUNT(*) AS unread_count
         FROM messages m2
         WHERE m2.sender_id = p.id AND m2.receiver_id = $1 AND m2.is_read = false
       ) un ON TRUE
       WHERE p.role = 'PATIENT'
       ORDER BY lm.created_at DESC NULLS LAST`,
      [userId]
    );

    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch patient conversations', error: (error as any).message });
  }
});

// Get user by ID
// router.get('/:id', protect, getUserById);

// Upload profile picture
// router.post('/me/profile-picture', protect, upload.single('avatar'), updateProfilePicture);

export default router;
