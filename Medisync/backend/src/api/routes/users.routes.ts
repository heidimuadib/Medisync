import { Router } from 'express';
import { protect } from '../middleware/auth.middleware';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { 
  getUserById,
  updateProfilePicture
} from '../modules/users/users.controller';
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
// Get all doctors with pagination
router.get('/doctors', protect, async (req, res) => {
  try {
    const { page = 1, limit = 50, search } = req.query;
    const offset = (Number(page) - 1) * Number(limit);
    const maxLimit = Math.min(Number(limit), 100); // Cap at 100 per request

    let query = `
      SELECT 
        d.id as doctor_id,
        u.id as user_id,
        u.email,
        u.profile_picture_url,
        d.first_name,
        d.middle_name,
        d.last_name,
        d.phone_number,
        d.consultation_fee,
        d.specialization
      FROM users u
      JOIN doctors d ON u.id = d.user_id
      WHERE u.role = 'DOCTOR' AND u.is_active = true
    `;
    
    const queryParams: any[] = [];
    let paramCount = 0;

    // Add search functionality
    if (search && typeof search === 'string' && search.trim()) {
      paramCount++;
      query += ` AND (
        d.first_name ILIKE $${paramCount} OR 
        d.last_name ILIKE $${paramCount} OR 
        d.middle_name ILIKE $${paramCount} OR
        u.email ILIKE $${paramCount} OR
        d.specialization ILIKE $${paramCount}
      )`;
      queryParams.push(`%${search.trim()}%`);
    }

    query += ` ORDER BY d.first_name, d.last_name LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    queryParams.push(maxLimit, offset);

    const { rows } = await pool.query(query, queryParams);

    // Get total count for pagination
    let countQuery = `
      SELECT COUNT(*) as total
      FROM users u
      JOIN doctors d ON u.id = d.user_id
      WHERE u.role = 'DOCTOR' AND u.is_active = true
    `;
    
    const countParams: any[] = [];
    let countParamCount = 0;

    if (search && typeof search === 'string' && search.trim()) {
      countParamCount++;
      countQuery += ` AND (
        d.first_name ILIKE $${countParamCount} OR 
        d.last_name ILIKE $${countParamCount} OR 
        d.middle_name ILIKE $${countParamCount} OR
        u.email ILIKE $${countParamCount} OR
        d.specialization ILIKE $${countParamCount}
      )`;
      countParams.push(`%${search.trim()}%`);
    }

    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].total);

    res.json({
      doctors: rows,
      pagination: {
        page: Number(page),
        limit: maxLimit,
        total,
        hasMore: offset + rows.length < total,
        nextPage: offset + rows.length < total ? Number(page) + 1 : null
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch doctors', error: (error as any).message });
  }
});

// Get all staff with pagination
router.get('/staff', protect, async (req, res) => {
  try {
    const { page = 1, limit = 50, search } = req.query;
    const offset = (Number(page) - 1) * Number(limit);
    const maxLimit = Math.min(Number(limit), 100);

    let query = `
      SELECT 
        u.id,
        u.email,
        u.profile_picture_url,
        s.first_name,
        s.middle_name,
        s.last_name,
        s.phone_number,
        s.department
      FROM users u
      JOIN staff s ON u.id = s.user_id
      WHERE u.role = 'STAFF' AND u.is_active = true
    `;
    
    const queryParams: any[] = [];
    let paramCount = 0;

    if (search && typeof search === 'string' && search.trim()) {
      paramCount++;
      query += ` AND (
        s.first_name ILIKE $${paramCount} OR 
        s.last_name ILIKE $${paramCount} OR 
        s.middle_name ILIKE $${paramCount} OR
        u.email ILIKE $${paramCount} OR
        s.department ILIKE $${paramCount}
      )`;
      queryParams.push(`%${search.trim()}%`);
    }

    query += ` ORDER BY s.first_name, s.last_name LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    queryParams.push(maxLimit, offset);

    const { rows } = await pool.query(query, queryParams);

    // Get total count
    let countQuery = `
      SELECT COUNT(*) as total
      FROM users u
      JOIN staff s ON u.id = s.user_id
      WHERE u.role = 'STAFF' AND u.is_active = true
    `;
    
    const countParams: any[] = [];
    let countParamCount = 0;

    if (search && typeof search === 'string' && search.trim()) {
      countParamCount++;
      countQuery += ` AND (
        s.first_name ILIKE $${countParamCount} OR 
        s.last_name ILIKE $${countParamCount} OR 
        s.middle_name ILIKE $${countParamCount} OR
        u.email ILIKE $${countParamCount} OR
        s.department ILIKE $${countParamCount}
      )`;
      countParams.push(`%${search.trim()}%`);
    }

    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].total);

    res.json({
      staff: rows,
      pagination: {
        page: Number(page),
        limit: maxLimit,
        total,
        hasMore: offset + rows.length < total,
        nextPage: offset + rows.length < total ? Number(page) + 1 : null
      }
    });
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

// Get all patients with pagination
router.get('/patients', protect, async (req, res) => {
  try {
    const { page = 1, limit = 50, search } = req.query;
    const offset = (Number(page) - 1) * Number(limit);
    const maxLimit = Math.min(Number(limit), 100);

    let query = `
      SELECT 
        u.id,
        u.email,
        u.profile_picture_url,
        p.first_name,
        p.middle_name,
        p.last_name,
        p.phone_number,
        p.date_of_birth,
        p.gender,
        p.address
      FROM users u
      JOIN patients p ON u.id = p.user_id
      WHERE u.role = 'PATIENT' AND u.is_active = true
    `;
    
    const queryParams: any[] = [];
    let paramCount = 0;

    if (search && typeof search === 'string' && search.trim()) {
      paramCount++;
      query += ` AND (
        p.first_name ILIKE $${paramCount} OR 
        p.last_name ILIKE $${paramCount} OR 
        p.middle_name ILIKE $${paramCount} OR
        u.email ILIKE $${paramCount} OR
        p.phone_number ILIKE $${paramCount}
      )`;
      queryParams.push(`%${search.trim()}%`);
    }

    query += ` ORDER BY p.first_name, p.last_name LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    queryParams.push(maxLimit, offset);

    const { rows } = await pool.query(query, queryParams);

    // Get total count
    let countQuery = `
      SELECT COUNT(*) as total
      FROM users u
      JOIN patients p ON u.id = p.user_id
      WHERE u.role = 'PATIENT' AND u.is_active = true
    `;
    
    const countParams: any[] = [];
    let countParamCount = 0;

    if (search && typeof search === 'string' && search.trim()) {
      countParamCount++;
      countQuery += ` AND (
        p.first_name ILIKE $${countParamCount} OR 
        p.last_name ILIKE $${countParamCount} OR 
        p.middle_name ILIKE $${countParamCount} OR
        u.email ILIKE $${countParamCount} OR
        p.phone_number ILIKE $${countParamCount}
      )`;
      countParams.push(`%${search.trim()}%`);
    }

    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].total);

    res.json({
      patients: rows,
      pagination: {
        page: Number(page),
        limit: maxLimit,
        total,
        hasMore: offset + rows.length < total,
        nextPage: offset + rows.length < total ? Number(page) + 1 : null
      }
    });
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
router.get('/:id', protect, getUserById);

// Upload profile picture
router.post('/me/profile-picture', protect, upload.single('avatar'), updateProfilePicture);

export default router;
