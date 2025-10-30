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
        u.id as id,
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

// Get schedule and exceptions for a doctor by user id
router.get('/doctors/:id/schedule', protect, async (req, res) => {
  try {
    const { id } = req.params;
    // 1. Fetch doctor and user info
    const docResult = await pool.query(`
      SELECT d.*, u.email 
      FROM doctors d
      JOIN users u ON u.id = d.user_id
      WHERE u.id = $1 AND u.role = 'DOCTOR'
    `,[id]);
    if (!docResult.rows.length) {
      return res.status(404).json({ message: 'Doctor not found' });
    }
    const doctor = docResult.rows[0];
    // 2. Fetch schedule blocks for this doctor
    const schedRes = await pool.query(
      `SELECT * FROM doctor_schedule_blocks WHERE doctor_id = $1 ORDER BY weekday, start_time`,
      [doctor.id]
    );
    // 3. Fetch exception blocks for this doctor
    const excRes = await pool.query(
      `SELECT * FROM doctor_exceptions WHERE doctor_id = $1 ORDER BY exception_date, start_time`,
      [doctor.id]
    );
    res.json({
      doctor,
      schedule_blocks: schedRes.rows,
      exception_blocks: excRes.rows
    });
  } catch (error) {
    console.error('Error fetching doctor schedule:', error);
    res.status(500).json({ message: 'Failed to fetch doctor schedule', error: error.message });
  }
});

// Update basic schedule (doctors table) for a doctor by user id
router.put('/doctors/:id/schedule', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      schedule_start_time,
      schedule_end_time,
      days_open,
      max_appointments_per_day,
      blackout_dates,
    } = req.body || {};

    const docResult = await pool.query(
      `SELECT d.id FROM doctors d JOIN users u ON u.id = d.user_id WHERE u.id = $1 AND u.role = 'DOCTOR'`,
      [id]
    );
    if (!docResult.rows.length) return res.status(404).json({ message: 'Doctor not found' });
    const doctorId = docResult.rows[0].id;

    const sets: string[] = [];
    const params: any[] = [];
    let idx = 1;
    if (schedule_start_time !== undefined) { sets.push(`schedule_start_time = $${idx++}`); params.push(schedule_start_time || null); }
    if (schedule_end_time !== undefined) { sets.push(`schedule_end_time = $${idx++}`); params.push(schedule_end_time || null); }
    if (days_open !== undefined) { sets.push(`days_open = $${idx++}::text[]`); params.push(days_open && days_open.length ? days_open : null); }
    if (max_appointments_per_day !== undefined) { sets.push(`max_appointments_per_day = $${idx++}`); params.push(max_appointments_per_day || null); }
    if (blackout_dates !== undefined) { sets.push(`blackout_dates = $${idx++}::date[]`); params.push(blackout_dates && blackout_dates.length ? blackout_dates : null); }

    if (sets.length) {
      params.push(doctorId);
      await pool.query(`UPDATE doctors SET ${sets.join(', ')}, updated_at = NOW() WHERE id = $${idx}`, params);
    }

    const updated = await pool.query(
      `SELECT d.*, u.email FROM doctors d JOIN users u ON u.id = d.user_id WHERE d.id = $1`,
      [doctorId]
    );
    const blocks = await pool.query(`SELECT * FROM doctor_schedule_blocks WHERE doctor_id = $1 ORDER BY weekday, start_time`, [doctorId]);
    const exceptions = await pool.query(`SELECT * FROM doctor_exceptions WHERE doctor_id = $1 ORDER BY exception_date, start_time`, [doctorId]);
    return res.json({ doctor: updated.rows[0], schedule_blocks: blocks.rows, exception_blocks: exceptions.rows });
  } catch (error: any) {
    console.error('Error updating doctor schedule:', error);
    return res.status(500).json({ message: 'Failed to update doctor schedule', error: error.message });
  }
});

// Replace weekly schedule blocks for a doctor by user id
router.put('/doctors/:id/schedule-blocks', protect, async (req, res) => {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const { blocks } = req.body as { blocks: Array<{ weekday: string; start_time: string; end_time: string; capacity_per_block?: number }> };
    const docResult = await client.query(`SELECT d.id FROM doctors d JOIN users u ON u.id = d.user_id WHERE u.id = $1 AND u.role = 'DOCTOR'`, [id]);
    if (!docResult.rows.length) return res.status(404).json({ message: 'Doctor not found' });
    const doctorId = docResult.rows[0].id;

    await client.query('BEGIN');
    await client.query('DELETE FROM doctor_schedule_blocks WHERE doctor_id = $1', [doctorId]);
    if (Array.isArray(blocks) && blocks.length) {
      for (const b of blocks) {
        if (!b.weekday || !b.start_time || !b.end_time) continue;
        await client.query(
          `INSERT INTO doctor_schedule_blocks (doctor_id, weekday, start_time, end_time, capacity_per_block)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (doctor_id, weekday, start_time, end_time) DO UPDATE SET capacity_per_block = EXCLUDED.capacity_per_block, updated_at = NOW()`,
          [doctorId, b.weekday, b.start_time, b.end_time, b.capacity_per_block ?? null]
        );
      }
    }
    await client.query('COMMIT');

    const blocksRes = await pool.query(`SELECT * FROM doctor_schedule_blocks WHERE doctor_id = $1 ORDER BY weekday, start_time`, [doctorId]);
    return res.json({ blocks: blocksRes.rows });
  } catch (error: any) {
    await client.query('ROLLBACK');
    console.error('Error updating schedule blocks:', error);
    return res.status(500).json({ message: 'Failed to update schedule blocks', error: error.message });
  } finally {
    client.release();
  }
});

// Replace exception blocks for a doctor by user id
router.put('/doctors/:id/exception-blocks', protect, async (req, res) => {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const { exceptions } = req.body as { exceptions: Array<{ exception_date: string; is_closed: boolean; start_time?: string; end_time?: string; capacity_per_block?: number }> };
    const docResult = await client.query(`SELECT d.id FROM doctors d JOIN users u ON u.id = d.user_id WHERE u.id = $1 AND u.role = 'DOCTOR'`, [id]);
    if (!docResult.rows.length) return res.status(404).json({ message: 'Doctor not found' });
    const doctorId = docResult.rows[0].id;

    await client.query('BEGIN');
    await client.query('DELETE FROM doctor_exceptions WHERE doctor_id = $1', [doctorId]);
    if (Array.isArray(exceptions) && exceptions.length) {
      for (const e of exceptions) {
        if (!e.exception_date) continue;
        const isClosed = !!e.is_closed;
        const start = isClosed ? null : (e.start_time ?? null);
        const end = isClosed ? null : (e.end_time ?? null);
        const cap = isClosed ? null : (e.capacity_per_block ?? null);
        const reason = typeof e.reason === 'string' ? e.reason : '';
        await client.query(
          `INSERT INTO doctor_exceptions (doctor_id, exception_date, is_available, is_closed, start_time, end_time, capacity_per_block, reason)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [doctorId, e.exception_date, !isClosed, isClosed, start, end, cap, reason]
        );
      }
    }
    await client.query('COMMIT');

    const excRes = await pool.query(`SELECT * FROM doctor_exceptions WHERE doctor_id = $1 ORDER BY exception_date, start_time`, [doctorId]);
    return res.json({ exceptions: excRes.rows });
  } catch (error: any) {
    await client.query('ROLLBACK');
    console.error('Error updating exception blocks:', error);
    return res.status(500).json({ message: 'Failed to update exception blocks', error: error.message });
  } finally {
    client.release();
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
        u.id as id,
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
        u.id as id,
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
