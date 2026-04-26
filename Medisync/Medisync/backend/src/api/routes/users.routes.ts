import { Router } from 'express';
import { protect } from '../middleware/auth.middleware.js';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import {
  getUserById,
  updateProfilePicture
} from '../modules/users/users.controller.js';
import { pool } from '../../config/database.js';

const router = Router();

import { avatarStorage } from '../../config/cloudinary.js';

const upload = multer({ storage: avatarStorage });

// Add working endpoints for chat/messages
// Get all doctors with pagination
router.get('/doctors', protect, async (req: any, res: any) => {
  try {
    const { page = 1, limit = 50, search } = req.query;
    const offset = (Number(page) - 1) * Number(limit);
    const maxLimit = Math.min(Number(limit), 100); // Cap at 100 per request

    let query = `
      SELECT 
        d.id as id,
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

    // Filter by assigned doctor if the requester is a STAFF member
    if (req.user?.role === 'STAFF') {
      // Find the doctor assigned to this staff member
      const staffRes = await pool.query('SELECT assigned_doctor_id FROM staff WHERE user_id = $1', [req.user.id]);
      const assignedDoctorId = staffRes.rows[0]?.assigned_doctor_id;
      
      if (assignedDoctorId) {
        paramCount++;
        query += ` AND u.id = $${paramCount}`;
        queryParams.push(assignedDoctorId);
      } else {
        // If unassigned, show nothing (or show all? user said only assigned)
        query += ` AND 1=0`; 
      }
    }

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

    // Filter by assigned doctor for counts too
    if (req.user?.role === 'STAFF') {
       const staffRes = await pool.query('SELECT assigned_doctor_id FROM staff WHERE user_id = $1', [req.user.id]);
       const dId = staffRes.rows[0]?.assigned_doctor_id;
       if (dId) {
         countParamCount++;
         countQuery += ` AND u.id = $${countParamCount}`;
         countParams.push(dId);
       } else {
         countQuery += ` AND 1=0`;
       }
    }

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
router.get('/doctors/:id/schedule', protect, async (req: any, res: any) => {
  try {
    const { id } = req.params;
    // 1. Fetch doctor and user info
    const docResult = await pool.query(`
      SELECT d.*, u.email 
      FROM doctors d
      JOIN users u ON u.id = d.user_id
      WHERE u.id = $1 AND u.role = 'DOCTOR'
    `, [id]);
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
    res.status(500).json({ message: 'Failed to fetch doctor schedule', error: (error as Error).message });
  }
});

// Update basic schedule (doctors table) for a doctor by user id
router.put('/doctors/:id/schedule', protect, async (req: any, res: any) => {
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

    // NOTE: We intentionally do not update the doctors table for schedule-related fields.
    // The system uses dedicated tables: doctor_schedule_blocks and doctor_exceptions.
    // This endpoint now acts as a no-op for basic settings to avoid touching non-existent columns.
    // If needed, you can map blackout_dates to exceptions here in the future.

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
router.put('/doctors/:id/schedule-blocks', protect, async (req: any, res: any) => {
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
router.put('/doctors/:id/exception-blocks', protect, async (req: any, res: any) => {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const { exceptions } = req.body as { exceptions: Array<{ exception_date: string; is_closed: boolean; start_time?: string; end_time?: string; capacity_per_block?: number; reason?: string }> };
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
router.get('/staff', protect, async (req: any, res: any) => {
  try {
    const { page = 1, limit = 50, search } = req.query;
    const offset = (Number(page) - 1) * Number(limit);
    const maxLimit = Math.min(Number(limit), 100);

    let query = `
      SELECT DISTINCT ON (u.id)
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

    // Filter by assigned doctor if the requester is a DOCTOR
    if (req.user?.role === 'DOCTOR') {
      paramCount++;
      query += ` AND s.assigned_doctor_id = $${paramCount}`;
      queryParams.push(req.user.id);
    }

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

    query += ` ORDER BY u.id, s.first_name, s.last_name LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    queryParams.push(maxLimit, offset);

    const { rows } = await pool.query(query, queryParams);

    // Get total count
    let countQuery = `
      SELECT COUNT(DISTINCT u.id) as total
      FROM users u
      JOIN staff s ON u.id = s.user_id
      WHERE u.role = 'STAFF' AND u.is_active = true
    `;

    const countParams: any[] = [];
    let countParamCount = 0;

    // Filter by assigned doctor for counts too
    if (req.user?.role === 'DOCTOR') {
      countParamCount++;
      countQuery += ` AND s.assigned_doctor_id = $${countParamCount}`;
      countParams.push(req.user.id);
    }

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

// Get doctors with conversations for a specific user (patient) - NEW CLEAN STRUCTURE
router.get('/doctors/conversations', protect, async (req: any, res: any) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    // Updated to use NEW clean database structure with message_recipients
    const { rows } = await pool.query(`
      SELECT d.id, u.id as user_id, d.first_name, d.last_name, u.email, u.profile_picture_url,
        m.content as lastMessage, m.created_at as lastMessageTime, 
        m.sender_id as lastMessageSenderId, m.sent_via_staff_id,
        m.audio_url, m.image_url, m.file_url
      FROM users u
      JOIN doctors d ON u.id = d.user_id
      WHERE u.role = 'DOCTOR' AND u.is_active = true
      LEFT JOIN LATERAL (
        SELECT content, image_url, audio_url, created_at, sender_id, sent_via_staff_id FROM messages m
        JOIN message_recipients mr ON m.id = mr.message_id
        WHERE (m.sender_id = u.id AND mr.user_id = $1) 
           OR (m.sender_id = $1 AND mr.user_id = u.id)
        ORDER BY m.created_at DESC LIMIT 1
      ) m ON TRUE
      ORDER BY m.created_at DESC NULLS LAST
    `, [userId]);

    // Process rows to set a descriptive lastMessage for media
    const processedRows = rows.map((r: any) => {
      let msg = r.lastMessage;
      if (!msg) {
        if (r.audio_url) msg = '🎤 Voice Message';
        else if (r.image_url) msg = '📷 Image';
        else if (r.file_url) msg = '📄 Attachment';
      }
      return { ...r, lastMessage: msg };
    });

    res.json(processedRows);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch doctor conversations', error: (error as any).message });
  }
});

// Get staff with conversations for a specific user (patient) - NEW CLEAN STRUCTURE
router.get('/staff/conversations', protect, async (req: any, res: any) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    // Fetch staff members who have conversations with this patient
    const { rows } = await pool.query(`
      SELECT s.id, u.id as user_id, s.first_name, s.last_name, u.email, u.profile_picture_url,
        m.content as lastMessage, m.created_at as lastMessageTime, 
        m.sender_id as lastMessageSenderId, m.sent_via_staff_id,
        m.audio_url, m.image_url, m.file_url,
        COALESCE(unread.count, 0) as unreadCount
      FROM users u
      JOIN staff s ON u.id = s.user_id
      WHERE u.role = 'STAFF' AND u.is_active = true
      LEFT JOIN LATERAL (
        SELECT content, image_url, audio_url, created_at, sender_id, sent_via_staff_id FROM messages m
        JOIN message_recipients mr ON m.id = mr.message_id
        WHERE (m.sender_id = u.id AND mr.user_id = $1) 
           OR (m.sender_id = $1 AND mr.user_id = u.id)
           OR (m.sent_via_staff_id = u.id AND mr.user_id = $1)
        ORDER BY m.created_at DESC LIMIT 1
      ) m ON TRUE
      LEFT JOIN LATERAL (
        SELECT COUNT(*)::int as count FROM messages m2
        JOIN message_recipients mr2 ON m2.id = mr2.message_id
        WHERE (m2.sender_id = u.id OR m2.sent_via_staff_id = u.id)
          AND mr2.user_id = $1 
          AND mr2.is_read = false
          AND mr2.is_deleted = false
      ) unread ON TRUE
      WHERE m.content IS NOT NULL OR m.image_url IS NOT NULL OR m.audio_url IS NOT NULL
      ORDER BY m.created_at DESC NULLS LAST
    `, [userId]);

    // Process rows to set a descriptive lastMessage for media
    console.log('🔍 STAFF CONVERSATIONS DEBUG - Raw rows:', rows.length);
    if (rows.length > 0) {
      console.log('🔍 First raw row:', JSON.stringify(rows[0], null, 2));
    }

    const processedRows = rows.map((r: any) => {
      let msg = r.lastMessage || r.lastmessage; // Try both cases
      const originalMsg = msg;
      if (!msg) {
        if (r.audio_url) msg = '🎤 Voice Message';
        else if (r.image_url) msg = '📷 Image';
        else if (r.file_url) msg = '📄 Attachment';
      }

      if (originalMsg !== msg) {
        console.log(`🔍 Transformed message for ${r.first_name}: "${originalMsg}" → "${msg}"`);
        console.log(`   audio_url: ${r.audio_url}, image_url: ${r.image_url}, file_url: ${r.file_url}`);
      }

      return { ...r, lastMessage: msg, lastmessage: msg };
    });

    if (processedRows.length > 0) {
      console.log('🔍 First processed row:', JSON.stringify(processedRows[0], null, 2));
    }

    res.json(processedRows);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch staff conversations', error: (error as any).message });
  }
});

// Get all patients with pagination
router.get('/patients', protect, async (req: any, res: any) => {
  try {
    const { page = 1, limit = 50, search } = req.query;
    const offset = (Number(page) - 1) * Number(limit);
    const maxLimit = Math.min(Number(limit), 1000);

    let query = `
      SELECT DISTINCT ON (u.id)
        u.id as id,
        p.id as patient_id,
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
      JOIN patients p ON u.id = p.user_id AND p.relationship_to_user = 'SELF'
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

    query += ` ORDER BY u.id, p.first_name, p.last_name LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    queryParams.push(maxLimit, offset);

    const { rows } = await pool.query(query, queryParams);

    // Get total count
    let countQuery = `
      SELECT COUNT(DISTINCT u.id) as total
      FROM users u
      JOIN patients p ON u.id = p.user_id AND p.relationship_to_user = 'SELF'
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

// Get patients with conversations for current user (staff) - UPDATED TO INCLUDE DOCTOR-VIA-STAFF MESSAGES
router.get('/patients/conversations', protect, async (req: any, res: any) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) { return res.status(401).json({ message: 'Unauthorized' }); }

    // Get conversations with PRIMARY patients only (relationship_to_user = 'SELF')
    // This ensures we show the account holder's name, not dependent names
    const { rows } = await pool.query(
      `SELECT p.id, u.id as user_id, p.first_name, p.last_name, u.email, u.profile_picture_url,
              lm.content AS lastMessage, lm.created_at AS lastMessageTime,
              lm.sender_id AS lastMessageSenderId,
              lm.sender_role AS "lastMessageSenderRole",
              lm.sent_via_staff_id AS "sentViaStaffId", lm.sent_by_doctor_id, lm.last_sender_name,
              lm.audio_url, lm.image_url, lm.file_url,
              COALESCE(un.unreadCount, 0) AS "unreadCount"
       FROM users u
       JOIN LATERAL (
         SELECT id, first_name, last_name
         FROM patients
         WHERE user_id = u.id AND relationship_to_user = 'SELF'
         ORDER BY created_at ASC
         LIMIT 1
       ) p ON TRUE
       WHERE u.role = 'PATIENT' AND u.is_active = true
       LEFT JOIN LATERAL (
         SELECT m.content, m.image_url, m.audio_url, m.created_at, m.sender_id, m.sent_via_staff_id, m.sent_by_doctor_id, u_lm.role AS sender_role,
                CASE
                  WHEN m.sent_by_doctor_id IS NOT NULL THEN 
                    COALESCE(d.first_name || ' ' || d.last_name, s.first_name || ' ' || s.last_name)
                  ELSE NULL
                END as last_sender_name
         FROM messages m
         JOIN users u_lm ON m.sender_id = u_lm.id
         JOIN message_recipients mr ON m.id = mr.message_id
         LEFT JOIN staff s ON s.user_id = m.sent_via_staff_id
         LEFT JOIN doctors d ON d.user_id = m.sent_by_doctor_id
         WHERE ((m.sender_id = u.id AND mr.user_id = $1)  -- primary patient sent to staff
             OR (m.sender_id = $1 AND mr.user_id = u.id)  -- staff sent to primary patient
             OR (m.sent_via_staff_id = $1 AND mr.user_id = u.id))  -- doctor sent via this staff to primary patient
           AND m.sent_by_doctor_id IS NULL                 -- exclude doctor-to-staff direct messages
         ORDER BY m.created_at DESC
         LIMIT 1
       ) lm ON TRUE
       LEFT JOIN LATERAL (
         SELECT COUNT(DISTINCT m2.id)::int AS unreadCount
         FROM messages m2
         WHERE m2.sender_id = u.id -- FROM patient
         -- Shared state verify: NONE of the team members have read it yet
         AND NOT EXISTS (
           SELECT 1 FROM message_recipients mr_team_read
           JOIN users u_team_read ON u_team_read.id = mr_team_read.user_id
           WHERE mr_team_read.message_id = m2.id
           AND (u_team_read.role = 'STAFF' OR u_team_read.role = 'DOCTOR')
           AND mr_team_read.is_read = true
         )
       ) un ON TRUE
       -- Only include patients who have actual conversations
       WHERE lm.content IS NOT NULL OR lm.image_url IS NOT NULL OR lm.audio_url IS NOT NULL
       ORDER BY lm.created_at DESC NULLS LAST`,
      [userId]
    );

    // Process rows to set a descriptive lastMessage for media
    const processedRows = rows.map((r: any) => {
      let msg = r.lastMessage;
      if (!msg) {
        if (r.audio_url) msg = '🎤 Voice Message';
        else if (r.image_url) msg = '📷 Image';
        else if (r.file_url) msg = '📄 Attachment';
      }
      return { ...r, lastMessage: msg };
    });

    console.log('🔍 PATIENT CONVERSATIONS DEBUG:');
    console.log('Fetched', rows.length, 'rows');
    if (rows.length > 0) {
      console.log('Sample Row (Raw):', JSON.stringify(rows[0], null, 2));
      console.log('Sample Row (Processed):', JSON.stringify(processedRows[0], null, 2));
    }

    res.json(processedRows);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch patient conversations', error: (error as any).message });
  }
});

// Get user by ID
router.get('/:id', protect, getUserById);

// Upload profile picture
router.post('/me/profile-picture', protect, upload.single('avatar'), updateProfilePicture);

export default router;
