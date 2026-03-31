import { Router } from 'express';
import { pool } from '../../config/database.js';
import { protect, authorize } from '../middleware/auth.middleware.js';
import authRoutes from './auth.routes.js';
import queueRoutes from './queue.routes.js';
import dashboardRoutes from './dashboard.routes.js';
import doctorRoutes from './doctor.routes.js';
import adminRoutes from './admin.routes.js';
import patientRoutes from './patient.routes.js';
import usersRoutes from './users.routes.js';
import chatRoutes from './chat.routes.js';
import notificationsRoutes from './notifications.routes.js';
import staffRoutes from './staff.routes.js';
import inventoryApiRoutes from '../../../INVENTORY/routes/inventory.api.routes.js';
import productRoutes from '../../../INVENTORY/routes/product.routes.js';
import supplierRoutes from '../../../INVENTORY/routes/supplier.routes.js';
import inventoryReportsRoutes from '../../../INVENTORY/routes/reports.routes.js';
import posRoutes from '../../../POS/routes/pos.routes.js';
import posDashboardRoutes from '../../../POS/routes/pos-dashboard.routes.js';

console.log('[Routes Debug] inventoryApiRoutes loaded:', !!inventoryApiRoutes);
console.log('[Routes Debug] productRoutes loaded:', !!productRoutes);
console.log('[Routes Debug] supplierRoutes loaded:', !!supplierRoutes);

const router = Router();

router.get('/health', (req, res) => {
  res.json({ ok: true, service: 'medisync-backend', time: new Date().toISOString() });
});

// Add database connection test endpoint
router.get('/db-test', async (req, res) => {
  try {
    const { pool } = await import('../../config/database.js');
    const client = await pool.connect();
    const result = await client.query('SELECT NOW() as current_time');
    client.release();
    res.json({
      ok: true,
      message: 'Database connected successfully',
      currentTime: result.rows[0].current_time,
      dbConfig: {
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 5432,
        user: process.env.DB_USER || 'user',
        database: process.env.DB_NAME || 'medisync'
      }
    });
  } catch (error: any) {
    res.status(500).json({
      ok: false,
      message: 'Database connection failed',
      error: error.message,
      dbConfig: {
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 5432,
        user: process.env.DB_USER || 'user',
        database: process.env.DB_NAME || 'medisync'
      }
    });
  }
});

router.get('/email-test', async (req, res) => {
  try {
    const { sendVerificationEmail } = await import('../../services/email.service.js');
    const result = await sendVerificationEmail('test@example.com', '123456', 'Test User');
    res.json({
      ok: true,
      message: 'Email test completed',
      emailSent: result
    });
  } catch (error: any) {
    res.status(500).json({
      ok: false,
      message: 'Email test failed',
      error: error.message
    });
  }
});

// Simple test endpoint for debugging
router.get('/simple-test', (req, res) => {
  res.json({
    ok: true,
    message: 'Simple endpoint working',
    timestamp: new Date().toISOString(),
    headers: req.headers
  });
});

// Test POST endpoint
router.post('/test-post', (req, res) => {
  res.json({
    ok: true,
    message: 'POST endpoint working',
    body: req.body,
    timestamp: new Date().toISOString()
  });
});



// Cleanup endpoint for expired unverified users
router.post('/cleanup-users', async (req, res) => {
  try {
    const { cleanupExpiredUnverifiedUsers } = await import('../modules/auth/auth.service.js');
    const count = await cleanupExpiredUnverifiedUsers();
    res.json({
      ok: true,
      message: `Cleanup completed. Removed ${count} expired users.`
    });
  } catch (error: any) {
    res.status(500).json({
      ok: false,
      message: 'Cleanup failed',
      error: error.message
    });
  }
});

router.use('/auth', authRoutes);
router.use('/queue', queueRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/doctor', doctorRoutes);
router.use('/patient', patientRoutes);
router.use('/admin', adminRoutes);
router.use('/staff', staffRoutes);
router.use('/users', usersRoutes);
router.use('/chat', chatRoutes);
router.use('/notifications', notificationsRoutes);

// Conversations endpoint - returns conversations for current user (NEW CLEAN STRUCTURE)
router.get('/conversations', protect, async (req, res) => {
  try {
    const userId = req.user?.id;
    const userRole = req.user?.role;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const { selectedStaffId } = req.query; // Add selectedStaffId parameter

    // Different logic for different user roles
    if (userRole === 'STAFF') {
      // STAFF: Only see patients, never doctors - find patients who have messages with this staff
      const { rows } = await pool.query(`
        SELECT
          u.id,
          u.email,
          u.profile_picture_url,
          u.role,
          p.first_name,
          p.last_name,
          COALESCE(NULLIF(lm.content, ''), CASE WHEN lm.audio_url IS NOT NULL THEN '🎤 Voice Message' WHEN lm.video_url IS NOT NULL THEN '🎥 Video' WHEN lm.image_url IS NOT NULL THEN '📷 Image' WHEN lm.file_url IS NOT NULL THEN '📄 Attachment' ELSE NULL END) AS "lastMessage",
          lm.image_url AS "lastMessageImageUrl",
          lm.video_url AS "lastMessageVideoUrl",
          lm.file_url AS "lastMessageFileUrl",
          lm.audio_url AS "lastMessageAudioUrl",
          lm.created_at AS "lastMessageTime",
          lm.sender_id AS "lastMessageSenderId",
          lm.sent_via_staff_id AS "sentViaStaffId",
          COALESCE(un.unread_count, 0)::int AS "unreadCount"
        FROM users u
        JOIN patients p ON u.id = p.user_id AND p.relationship_to_user = 'SELF'
        -- Latest message between this staff and patient (direct or via staff)
        LEFT JOIN LATERAL (
          SELECT m2.content, m2.image_url, m2.video_url, m2.file_url, m2.audio_url, m2.created_at, m2.sender_id, m2.sent_via_staff_id, m2.image_url as "lastMessageImageUrl", m2.file_url as "lastMessageFileUrl", m2.audio_url as "lastMessageAudioUrl"
          FROM messages m2
          WHERE
            EXISTS (
              SELECT 1 FROM message_recipients mrp2
              WHERE mrp2.message_id = m2.id AND mrp2.user_id = u.id
            )
            AND (
              EXISTS (
                SELECT 1 FROM message_recipients mrs2
                WHERE mrs2.message_id = m2.id AND mrs2.user_id = $1
              )
              OR m2.sent_via_staff_id = $1
            )
            AND NOT EXISTS (
              SELECT 1 FROM message_recipients mrdel
              WHERE mrdel.message_id = m2.id AND mrdel.user_id = $1 AND mrdel.is_deleted = true
            )
          ORDER BY m2.created_at DESC
          LIMIT 1
        ) lm ON TRUE
        -- Unread count of messages relevant to this staff–patient pair
        -- Count messages addressed to ANY staff or involving this staff that are still unread by SOME team member
        LEFT JOIN LATERAL (
          SELECT COUNT(*)::int AS unread_count
          FROM messages m3
          WHERE m3.sender_id = u.id
          -- SHARED READ Logic: Message from patient is unread if NO team member (Staff or Doctor) has read it yet.
          AND NOT EXISTS (
             SELECT 1 FROM message_recipients mrt
             JOIN users ut ON mrt.user_id = ut.id
             WHERE mrt.message_id = m3.id 
             AND (ut.role = 'STAFF' OR ut.role = 'DOCTOR')
             AND mrt.is_read = true
          )
        ) un ON TRUE

        WHERE u.role = 'PATIENT' AND u.is_active = true
          AND EXISTS (
            SELECT 1
            FROM messages m
            WHERE
              EXISTS (
                SELECT 1 FROM message_recipients mrp
                WHERE mrp.message_id = m.id AND mrp.user_id = u.id
              )
              AND (
                -- Show if ANY staff member is involved (recipient or sender via staff)
                EXISTS (
                  SELECT 1 FROM message_recipients mrs_any
                  JOIN users u_staff ON mrs_any.user_id = u_staff.id
                  WHERE mrs_any.message_id = m.id AND u_staff.role = 'STAFF'
                )
                OR m.sent_via_staff_id IS NOT NULL
              )
          )
        ORDER BY lm.created_at DESC NULLS LAST, p.first_name ASC
      `, [userId]);

      return res.json(rows);
    }

    // DOCTOR: Get patient conversations (grouped by patient). Doctor sees ONE conversation per patient.
    // IMPORTANT: Doctors are not guaranteed to be explicit recipients of staff↔patient messages.
    // Therefore, when selectedStaffId is provided, derive conversations by staff involvement, not doctor recipient rows.
    if (userRole === 'DOCTOR') {
      let query: string;
      let params: any[];

      if (selectedStaffId) {
        // 🔹 Doctor viewing patients associated with a SPECIFIC Staff member
        query = `
          WITH patient_conversations AS (
            SELECT DISTINCT mr_patient.user_id AS patient_id
            FROM messages m
            JOIN message_recipients mr_staff ON mr_staff.message_id = m.id AND mr_staff.user_id = $1
            JOIN message_recipients mr_patient ON mr_patient.message_id = m.id
            JOIN users u_patient ON u_patient.id = mr_patient.user_id AND u_patient.role = 'PATIENT'
          )
          SELECT
            u.id,
            u.email,
            u.profile_picture_url,
            u.role,
            COALESCE(p.first_name || ' ' || p.last_name, '') as name,
            COALESCE(p.first_name, '') as first_name,
            COALESCE(p.last_name, '') as last_name,
            COALESCE(NULLIF(lm.content, ''), CASE WHEN lm.audio_url IS NOT NULL THEN '🎤 Voice Message' WHEN lm.video_url IS NOT NULL THEN '🎥 Video' WHEN lm.image_url IS NOT NULL THEN '📷 Image' WHEN lm.file_url IS NOT NULL THEN '📄 Attachment' ELSE '' END) as "lastMessage",
            lm.image_url as "lastMessageImageUrl",
            lm.video_url as "lastMessageVideoUrl",
            lm.file_url as "lastMessageFileUrl",
            lm.audio_url as "lastMessageAudioUrl",
            lm.created_at as "lastMessageTime",
            lm.sender_id as "lastMessageSenderId",
            lm.sender_role as "lastMessageSenderRole",
            $1 as "sentViaStaffId",
            COALESCE(un.unread_count, 0)::int AS "unreadCount"
          FROM patient_conversations pc
          JOIN users u ON u.id = pc.patient_id
          LEFT JOIN LATERAL (
            SELECT first_name, last_name
            FROM patients
            WHERE user_id = u.id AND relationship_to_user = 'SELF'
            ORDER BY created_at ASC
            LIMIT 1
          ) p ON TRUE
          -- Latest message between this patient and the selected staff
          LEFT JOIN LATERAL (
            SELECT m.id, m.content, m.image_url, m.video_url, m.file_url, m.audio_url, m.created_at, m.sender_id, u_lm.role as sender_role, m.sent_via_staff_id, m.image_url as "lastMessageImageUrl", m.file_url as "lastMessageFileUrl", m.audio_url as "lastMessageAudioUrl"
            FROM messages m
            JOIN users u_lm ON m.sender_id = u_lm.id
            WHERE EXISTS (
              SELECT 1 FROM message_recipients mr_patient
              WHERE mr_patient.message_id = m.id AND mr_patient.user_id = pc.patient_id
            )
            AND (
              EXISTS (
                SELECT 1 FROM message_recipients mr_staff
                WHERE mr_staff.message_id = m.id AND mr_staff.user_id = $1
              )
              OR m.sent_via_staff_id = $1
            )
            AND NOT EXISTS (
              SELECT 1 FROM message_recipients mrdel
              WHERE mrdel.message_id = m.id AND mrdel.user_id = $2 AND mrdel.is_deleted = true
            )
            ORDER BY m.created_at DESC
            LIMIT 1
          ) lm ON TRUE
          -- 🏆 SHARED READ Logic: Count patient messages NO team member has read yet
          LEFT JOIN LATERAL (
            SELECT COUNT(DISTINCT m3.id)::int AS unread_count
            FROM messages m3
            WHERE m3.sender_id = pc.patient_id
            AND NOT EXISTS (
              SELECT 1 FROM message_recipients mr_team
              JOIN users u_team ON u_team.id = mr_team.user_id
              WHERE mr_team.message_id = m3.id
              AND (u_team.role = 'STAFF' OR u_team.role = 'DOCTOR')
              AND mr_team.is_read = true
            )
          ) un ON TRUE
          ORDER BY lm.created_at DESC NULLS LAST, p.first_name ASC
        `;
        params = [selectedStaffId, userId];
      } else {
        // 🔹 Doctor viewing ALL patients involved with ANY staff
        query = `
          WITH patient_conversations AS (
            SELECT DISTINCT mr_patient.user_id AS patient_id
            FROM messages m
            JOIN message_recipients mr_patient ON mr_patient.message_id = m.id
            JOIN users u_patient ON u_patient.id = mr_patient.user_id AND u_patient.role = 'PATIENT'
            WHERE EXISTS (
              SELECT 1 FROM message_recipients mr_staff_any
              JOIN users u_staff ON u_staff.id = mr_staff_any.user_id AND u_staff.role = 'STAFF'
              WHERE mr_staff_any.message_id = m.id
            )
          )
          SELECT
            u.id,
            u.email,
            u.profile_picture_url,
            u.role,
            COALESCE(p.first_name || ' ' || p.last_name, '') as name,
            COALESCE(p.first_name, '') as first_name,
            COALESCE(p.last_name, '') as last_name,
            COALESCE(NULLIF(lm.content, ''), CASE WHEN lm.audio_url IS NOT NULL THEN '🎤 Voice Message' WHEN lm.video_url IS NOT NULL THEN '🎥 Video' WHEN lm.image_url IS NOT NULL THEN '📷 Image' WHEN lm.file_url IS NOT NULL THEN '📄 Attachment' ELSE '' END) as "lastMessage",
            lm.image_url as "lastMessageImageUrl",
            lm.video_url as "lastMessageVideoUrl",
            lm.file_url as "lastMessageFileUrl",
            lm.audio_url as "lastMessageAudioUrl",
            lm.created_at as "lastMessageTime",
            lm.sender_id as "lastMessageSenderId",
            lm.sender_role as "lastMessageSenderRole",
            lm.sent_via_staff_id as "sentViaStaffId",
            COALESCE(un.unread_count, 0)::int AS "unreadCount"
          FROM patient_conversations pc
          JOIN users u ON u.id = pc.patient_id
          LEFT JOIN LATERAL (
            SELECT first_name, last_name
            FROM patients
            WHERE user_id = u.id AND relationship_to_user = 'SELF'
            ORDER BY created_at ASC
            LIMIT 1
          ) p ON TRUE
          -- Latest message context
          LEFT JOIN LATERAL (
            SELECT 
              m.id, m.content, m.image_url, m.video_url, m.file_url, m.audio_url, m.created_at, m.sender_id, u_lm.role as sender_role,
              COALESCE(m.sent_via_staff_id, (
                SELECT mr_s.user_id FROM message_recipients mr_s 
                JOIN users u_s ON mr_s.user_id = u_s.id 
                WHERE mr_s.message_id = m.id AND u_s.role = 'STAFF' LIMIT 1
              )) as sent_via_staff_id
            FROM messages m
            JOIN users u_lm ON m.sender_id = u_lm.id
            WHERE EXISTS (
              SELECT 1 FROM message_recipients mr_patient
              WHERE mr_patient.message_id = m.id AND mr_patient.user_id = pc.patient_id
            )
            AND NOT EXISTS (
              SELECT 1 FROM message_recipients mrdel
              WHERE mrdel.message_id = m.id AND mrdel.user_id = $1 AND mrdel.is_deleted = true
            )
            ORDER BY m.created_at DESC
            LIMIT 1
          ) lm ON TRUE
          -- 🏆 SHARED READ Logic: Count patient messages NO team member has read yet
          LEFT JOIN LATERAL (
            SELECT COUNT(DISTINCT m3.id)::int AS unread_count
            FROM messages m3
            WHERE m3.sender_id = pc.patient_id
            AND NOT EXISTS (
              SELECT 1 FROM message_recipients mr_team
              JOIN users u_team ON u_team.id = mr_team.user_id
              WHERE mr_team.message_id = m3.id
              AND (u_team.role = 'STAFF' OR u_team.role = 'DOCTOR')
              AND mr_team.is_read = true
            )
          ) un ON TRUE
          ORDER BY lm.created_at DESC NULLS LAST, p.first_name ASC
        `;
        params = [userId];
      }

      const { rows } = await pool.query(query, params);
      return res.json(rows);
    }


    if (userRole === 'PATIENT') {
      const { rows } = await pool.query(`
        WITH recent_messages AS (
          SELECT
            m.id,
            m.sender_id,
            m.content,
            m.image_url,
            m.video_url,
            m.file_url,
            m.audio_url,
            m.created_at,
            m.sent_via_staff_id,
            u_sender.role as sender_role,
            -- Robust Partner ID calculation for Patients
            CASE 
              -- 1. If I received the message, the partner is either the staff who sent it 
              --    on behalf of a doctor, or the sender themselves (if they are Staff/Doctor).
              WHEN m.sender_id != $1 THEN 
                COALESCE(
                  (SELECT u_staff.id FROM users u_staff WHERE u_staff.id = m.sent_via_staff_id AND u_staff.role = 'STAFF'),
                  (SELECT u_sender_check.id FROM users u_sender_check WHERE u_sender_check.id = m.sender_id AND u_sender_check.role IN ('STAFF', 'DOCTOR')),
                  m.sender_id -- Fallback
                )
              -- 2. If I sent the message, the partner is the Staff or Doctor I sent it to.
              ELSE (
                SELECT mr_o.user_id 
                FROM message_recipients mr_o 
                JOIN users u_o ON mr_o.user_id = u_o.id
                WHERE mr_o.message_id = m.id 
                AND mr_o.user_id != $1
                AND u_o.role IN ('STAFF', 'DOCTOR')
                ORDER BY CASE WHEN u_o.role = 'STAFF' THEN 1 ELSE 2 END
                LIMIT 1
              )
            END AS partner_id
          FROM messages m
          JOIN message_recipients mr_me ON m.id = mr_me.message_id
          JOIN users u_sender ON m.sender_id = u_sender.id
          WHERE (m.sender_id = $1 OR mr_me.user_id = $1)
            AND (mr_me.is_deleted = false OR mr_me.is_deleted IS NULL)
        ),
        conversation_latest_msg AS (
          -- Extract the ONE latest message per distinct staff/doctor partner
          SELECT DISTINCT ON (partner_id)
            partner_id,
            id as message_id,
            sender_id,
            sender_role,
            content,
            image_url,
            video_url,
            file_url,
            audio_url,
            created_at
          FROM recent_messages
          WHERE partner_id IS NOT NULL AND partner_id != $1 -- CRITICAL: Never chat with yourself
          ORDER BY partner_id, created_at DESC
        )
        SELECT
          u.id,
          u.email,
          u.role,
          COALESCE(
            NULLIF(TRIM(COALESCE(s.first_name, '') || ' ' || COALESCE(s.last_name, '')), ''),
            NULLIF(TRIM(COALESCE(d.first_name, '') || ' ' || COALESCE(d.last_name, '')), ''),
            u.email,
            'Medical Staff'
          ) as name,
          COALESCE(s.first_name, d.first_name, '') as first_name,
          COALESCE(s.last_name, d.last_name, '') as last_name,
          u.profile_picture_url,
          COALESCE(NULLIF(clm.content, ''), 
            CASE 
              WHEN clm.audio_url IS NOT NULL THEN '🎤 Voice Message' 
              WHEN clm.video_url IS NOT NULL THEN '🎥 Video'
              WHEN clm.image_url IS NOT NULL THEN '📷 Image' 
              WHEN clm.file_url IS NOT NULL THEN '📄 Attachment' 
              ELSE '' 
            END
          ) AS "lastMessage",
          clm.image_url AS "lastMessageImageUrl",
          clm.file_url AS "lastMessageFileUrl",
          clm.audio_url AS "lastMessageAudioUrl",
          clm.created_at AS "lastMessageTime",
          clm.sender_id AS "lastMessageSenderId",
          clm.sender_role AS "lastMessageSenderRole",
          COALESCE(un.unread_count, 0)::int AS "unreadCount"
        FROM conversation_latest_msg clm
        JOIN users u ON clm.partner_id = u.id
        LEFT JOIN staff s ON u.id = s.user_id AND u.role = 'STAFF'
        LEFT JOIN doctors d ON u.id = d.user_id AND u.role = 'DOCTOR'
        -- Compute unread count specifically for this conversation partner
        LEFT JOIN LATERAL (
          SELECT COUNT(*)::int AS unread_count
          FROM messages m3
          JOIN message_recipients mr3 ON m3.id = mr3.message_id
          WHERE mr3.user_id = $1
            AND mr3.is_read = false
            AND (mr3.is_deleted = false OR mr3.is_deleted IS NULL)
            -- Match messages from this partner (either sent by them or via them)
            AND (m3.sender_id = clm.partner_id OR m3.sent_via_staff_id = clm.partner_id)
        ) un ON TRUE
        WHERE (u.role = 'STAFF' OR u.role = 'DOCTOR')
        ORDER BY clm.created_at DESC
      `, [userId]);

      return res.json(rows);
    }

    // Fallback: return empty array for unknown roles
    res.json([]);
  } catch (error) {
    console.error('Error fetching conversations:', error);
    res.status(500).json({
      message: 'Failed to fetch conversations',
      error: (error as any)?.message || String(error),
      details: (error as any)?.detail
    });
  }
});
router.use('/inventory', (req, res, next) => {
  console.log('[Routes Debug] /inventory hit:', req.method, req.path, 'user:', (req as any).user?.role);
  next();
}, protect, authorize('SUPERADMIN', 'INVENTORY_ADMIN', 'POS_ADMIN'), inventoryApiRoutes);
router.use('/inventory/product', (req, res, next) => {
  console.log('[Routes Debug] /inventory/product hit:', req.method, req.path);
  next();
}, protect, authorize('SUPERADMIN', 'INVENTORY_ADMIN', 'POS_ADMIN'), productRoutes);
router.use('/inventory/supplier', (req, res, next) => {
  console.log('[Routes Debug] /inventory/supplier hit:', req.method, req.path);
  next();
}, protect, authorize('SUPERADMIN', 'INVENTORY_ADMIN', 'POS_ADMIN'), supplierRoutes);
router.use('/inventory/reports', inventoryReportsRoutes);
router.use('/pos', posRoutes);
router.use('/pos-dashboard', posDashboardRoutes);
// Other routes will be added here

export default router;
