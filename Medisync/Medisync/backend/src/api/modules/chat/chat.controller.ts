export const deleteMessageForMe = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const { messageId } = req.params as { messageId: string };
    if (!messageId) return res.status(400).json({ message: 'messageId is required' });

    // Ensure user is a recipient of the message
    const { rowCount } = await pool.query(
      'UPDATE message_recipients SET is_deleted = true WHERE message_id = $1 AND user_id = $2 AND (is_deleted = false OR is_deleted IS NULL)',
      [messageId, userId]
    );
    if (rowCount === 0) return res.status(404).json({ message: 'Message not found or already deleted' });

    // Notify only this user to remove the message from UI
    try {
      socketService.emitToRoom(`user:${userId}`, 'chat:deleted', { messageId, scope: 'me' });
    } catch { }

    return res.json({ ok: true });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to delete message for me' });
  }
};

export const deleteMessageForEveryone = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const { messageId } = req.params as { messageId: string };
    if (!messageId) return res.status(400).json({ message: 'messageId is required' });

    // Verify requester is the sender of the message
    const msg = await pool.query(
      'SELECT sender_id, image_url, video_url, audio_url, file_url FROM messages WHERE id = $1',
      [messageId]
    );
    if (msg.rows.length === 0) return res.status(404).json({ message: 'Message not found' });
    if (String(msg.rows[0].sender_id) !== String(userId)) return res.status(403).json({ message: 'Not allowed' });

    const { image_url, video_url, audio_url, file_url } = msg.rows[0];

    // Get all recipients
    const rec = await pool.query('SELECT user_id FROM message_recipients WHERE message_id = $1', [messageId]);
    const recipients: string[] = rec.rows.map((r: any) => String(r.user_id));

    await pool.query('UPDATE message_recipients SET is_deleted = true WHERE message_id = $1 AND (is_deleted = false OR is_deleted IS NULL)', [messageId]);

    // 🗑️ Delete associated media from Cloudinary so it no longer shows as a silhouette
    const mediaUrls = [image_url, video_url, audio_url, file_url].filter(Boolean);
    for (const mediaUrl of mediaUrls) {
      try {
        const parsed = extractCloudinaryPublicId(mediaUrl);
        if (parsed) {
          await cloudinary.uploader.destroy(parsed.publicId, { resource_type: parsed.resourceType as any });
          console.log(`🗑️ Deleted Cloudinary asset: ${parsed.publicId} (${parsed.resourceType})`);
        }
      } catch (cloudErr) {
        // Non-critical: log but don't fail the request
        console.warn(`⚠️ Failed to delete Cloudinary asset for message ${messageId}:`, cloudErr);
      }
    }

    // Notify all recipients + sender to remove message from UI
    try {
      const notifyIds = new Set<string>([String(userId), ...recipients]);
      for (const uid of notifyIds) {
        socketService.emitToRoom(`user:${uid}`, 'chat:deleted', { messageId, scope: 'everyone' });
      }
    } catch { }

    return res.json({ ok: true });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to delete message for everyone' });
  }
};


export const editMessage = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const { messageId } = req.params as { messageId: string };
    const { content } = req.body as { content: string };

    if (!messageId || !content) {
      return res.status(400).json({ message: 'messageId and content are required' });
    }

    // Verify requester is the sender of the message
    const msg = await pool.query('SELECT sender_id FROM messages WHERE id = $1', [messageId]);
    if (msg.rows.length === 0) return res.status(404).json({ message: 'Message not found' });
    if (String(msg.rows[0].sender_id) !== String(userId)) return res.status(403).json({ message: 'Not allowed' });

    // Update message
    await pool.query(
      'UPDATE messages SET content = $1, is_edited = true, last_edited_at = NOW() WHERE id = $2',
      [content, messageId]
    );

    // Get all recipients to notify them
    const rec = await pool.query('SELECT user_id FROM message_recipients WHERE message_id = $1', [messageId]);
    const recipients: string[] = rec.rows.map((r: any) => String(r.user_id));

    // Notify all recipients + sender
    try {
      const notifyIds = new Set<string>([String(userId), ...recipients]);
      for (const uid of notifyIds) {
        socketService.emitToRoom(`user:${uid}`, 'chat:edited', { messageId, content });
      }
    } catch { }

    return res.json({ ok: true });
  } catch (error) {
    console.error('Error editing message:', error);
    return res.status(500).json({ message: 'Failed to edit message' });
  }
};

import { Request, Response } from 'express';
import { pool } from '../../../config/database.js';
import { socketService } from '../../../services/socket.service.js';
import { v2 as cloudinary } from 'cloudinary';

// Helper: Extract Cloudinary public_id from a URL
function extractCloudinaryPublicId(url: string): { publicId: string; resourceType: string } | null {
  try {
    // Cloudinary URLs look like: https://res.cloudinary.com/<cloud>/image/upload/v.../folder/public_id.ext
    const match = url.match(/\/(?:image|video|raw)\/upload\/(?:v\d+\/)?(.+)$/);
    const resourceTypeMatch = url.match(/\/cloudinary\.com\/[^/]+\/(image|video|raw)\/upload/);
    if (!match || !match[1]) return null;
    const pathWithExt = match[1];
    // Remove extension
    const publicId = pathWithExt.replace(/\.[^.]+$/, '');
    const resourceType = resourceTypeMatch?.[1] || 'image';
    return { publicId, resourceType };
  } catch {
    return null;
  }
}

export const getMessages = async (req: Request, res: Response) => {
  try {
    const { otherUserId } = req.params;
    const { page = 1, limit = 50, sentViaStaffId } = req.query;
    const currentUserId = (req as any).user.id;
    const currentUserRole = (req as any).user.role;

    console.log('🔍 getMessages called:', { currentUserId, currentUserRole, otherUserId, page, limit });

    if (!otherUserId) {
      return res.status(400).json({ message: 'otherUserId is required' });
    }

    const offset = (Number(page) - 1) * Number(limit);
    const maxLimit = Math.min(Number(limit), 100); // Cap at 100 messages per request

    // RESOLVE TARGET USER ID
    // ----------------------
    // The frontend might pass a Staff ID or Doctor ID instead of a User ID.
    // We need to resolve it to the underlying User ID to ensure queries match.
    let targetUserId = otherUserId;

    try {
      // Quick check if it's already a user_id
      const userCheck = await pool.query('SELECT id, role FROM users WHERE id = $1', [otherUserId]);
      if (userCheck.rows.length === 0) {
        console.log('🔍 otherUserId not found in users table, checking profiles...');
        // Check Staff
        const staffCheck = await pool.query('SELECT user_id FROM staff WHERE id = $1', [otherUserId]);
        if (staffCheck.rows.length > 0) {
          targetUserId = staffCheck.rows[0].user_id;
          console.log(`✅ Resolved Staff ID ${otherUserId} to User ID ${targetUserId}`);
        } else {
          // Check Doctors
          const doctorCheck = await pool.query('SELECT user_id FROM doctors WHERE id = $1', [otherUserId]);
          if (doctorCheck.rows.length > 0) {
            targetUserId = doctorCheck.rows[0].user_id;
            console.log(`✅ Resolved Doctor ID ${otherUserId} to User ID ${targetUserId}`);
          } else {
            // Check Patients
            const patientCheck = await pool.query('SELECT user_id FROM patients WHERE id = $1', [otherUserId]);
            if (patientCheck.rows.length > 0) {
              targetUserId = patientCheck.rows[0].user_id;
              console.log(`✅ Resolved Patient ID ${otherUserId} to User ID ${targetUserId}`);
            } else {
              console.warn(`⚠️ Could not resolve ID ${otherUserId} to any User ID`);
            }
          }
        }
      } else {
        console.log(`✅ ID ${otherUserId} is a direct User ID (Role: ${userCheck.rows[0].role})`);
      }
    } catch (err) {
      console.warn('⚠️ Error checking ID resolution:', err);
    }

    try {
      // Build query based on whether we need to filter by staff
      let query: string;
      let queryParams: any[];

      if (currentUserRole === 'DOCTOR' && sentViaStaffId) {
        // Doctor viewing messages: filter by sent_via_staff_id
        query = `
          SELECT 
            m.id,
            m.sender_id,
            m.sent_via_staff_id,
            m.content,
            m.image_url,
            m.video_url,
            m.file_url,
            m.file_name,
            m.audio_url,
            m.duration,
            m.created_at,
            u_sender.role as sender_role,
            mr.role as recipient_role,
            (
              EXISTS (
                SELECT 1 FROM message_recipients d 
                WHERE d.message_id = m.id AND d.user_id = $1 AND d.is_read = true
              )
              OR EXISTS (
                SELECT 1 FROM message_recipients s 
                WHERE s.message_id = m.id AND s.user_id = $5 AND s.is_read = true
              )
            ) AS is_read,
            COALESCE(
              (SELECT read_at FROM message_recipients d WHERE d.message_id = m.id AND d.user_id = $1 LIMIT 1),
              (SELECT read_at FROM message_recipients s WHERE s.message_id = m.id AND s.user_id = $5 LIMIT 1)
            ) AS read_at,
            -- Get sender name from appropriate table based on role
            CASE 
              WHEN u_sender.role = 'PATIENT' THEN COALESCE(p_sender.first_name || ' ' || COALESCE(p_sender.middle_name || ' ', '') || p_sender.last_name, u_sender.email)
              WHEN u_sender.role = 'DOCTOR' THEN COALESCE(d_sender.first_name || ' ' || COALESCE(d_sender.middle_name || ' ', '') || d_sender.last_name, u_sender.email)
              WHEN u_sender.role = 'STAFF' THEN COALESCE(s_sender.first_name || ' ' || COALESCE(s_sender.middle_name || ' ', '') || s_sender.last_name, u_sender.email)
              ELSE u_sender.email
            END as sender_name,
            u_sender.profile_picture_url as sender_avatar
          FROM messages m
          JOIN message_recipients mr ON m.id = mr.message_id
          JOIN users u_sender ON m.sender_id = u_sender.id
          LEFT JOIN patients p_sender ON u_sender.id = p_sender.user_id AND u_sender.role = 'PATIENT' AND p_sender.relationship_to_user = 'SELF'
          LEFT JOIN doctors d_sender ON u_sender.id = d_sender.user_id AND u_sender.role = 'DOCTOR'
          LEFT JOIN staff s_sender ON u_sender.id = s_sender.user_id AND u_sender.role = 'STAFF'
          WHERE (
            -- Messages sent by doctor via this specific staff to patient
            (m.sender_id = $1 AND mr.user_id = $2 AND m.sent_via_staff_id = $5) OR
            -- Messages sent by patient to doctor via this specific staff
            (m.sender_id = $2 AND mr.user_id = $1 AND m.sent_via_staff_id = $5) OR
            -- Messages sent by this specific staff to patient
            (m.sender_id = $5 AND mr.user_id = $2) OR
            -- Messages sent by patient to this specific staff
            (m.sender_id = $2 AND mr.user_id = $5)
          )
          AND (mr.is_deleted = false OR mr.is_deleted IS NULL)
          ORDER BY m.created_at DESC
          LIMIT $3 OFFSET $4
        `;
        queryParams = [currentUserId, targetUserId, maxLimit, offset, sentViaStaffId];
      } else if (currentUserRole === 'STAFF') {
        // Resolve assigned doctor for this staff member
        const staffInfo = await pool.query('SELECT assigned_doctor_id FROM staff WHERE user_id = $1', [currentUserId]);
        const assignedDoctorUserId = staffInfo.rows[0]?.assigned_doctor_id;

        // Staff viewing messages with a patient:
        // They should see ANY message between this patient ($2) AND (Me ($1) OR My Doctor)
        query = `
          SELECT DISTINCT
            m.id,
            m.sender_id,
            m.sent_via_staff_id,
            m.content,
            m.image_url,
            m.video_url,
            m.file_url,
            m.file_name,
            m.audio_url,
            m.duration,
            m.created_at,
            u_sender.role as sender_role,
            COALESCE(mr_staff.role, 'staff') as recipient_role,
            COALESCE(mr_staff.is_read, false) AS is_read,
            mr_staff.read_at,
            CASE 
              WHEN u_sender.role = 'PATIENT' THEN COALESCE(p_sender.first_name || ' ' || COALESCE(p_sender.middle_name || ' ', '') || p_sender.last_name, u_sender.email)
              WHEN u_sender.role = 'DOCTOR' THEN COALESCE(d_sender.first_name || ' ' || COALESCE(d_sender.middle_name || ' ', '') || d_sender.last_name, u_sender.email)
              WHEN u_sender.role = 'STAFF' THEN COALESCE(s_sender.first_name || ' ' || COALESCE(s_sender.middle_name || ' ', '') || s_sender.last_name, u_sender.email)
              ELSE u_sender.email
            END as sender_name,
            u_sender.profile_picture_url as sender_avatar
          FROM messages m
          JOIN message_recipients mr ON m.id = mr.message_id
          JOIN users u_sender ON m.sender_id = u_sender.id
          LEFT JOIN patients p_sender ON u_sender.id = p_sender.user_id AND u_sender.role = 'PATIENT' AND p_sender.relationship_to_user = 'SELF'
          LEFT JOIN doctors d_sender ON u_sender.id = d_sender.user_id AND u_sender.role = 'DOCTOR'
          LEFT JOIN staff s_sender ON u_sender.id = s_sender.user_id AND u_sender.role = 'STAFF'
          LEFT JOIN message_recipients mr_staff ON mr_staff.message_id = m.id AND mr_staff.user_id = $1
          WHERE (
            -- Message involves the target patient (as sender or recipient)
            (m.sender_id = $2 OR mr.user_id = $2)
            AND (
              -- AND Message involves the staff (as sender or recipient)
              (m.sender_id = $1 OR mr.user_id = $1)
              OR 
              -- OR Message involves the doctor (as sender or recipient) if staff is assigned to one
              ($5::uuid IS NOT NULL AND (m.sender_id = $5 OR mr.user_id = $5))
              OR
              -- OR Message was sent via this staff member
              (m.sent_via_staff_id = $1)
            )
          )
          AND (mr_staff.is_deleted = false OR mr_staff.is_deleted IS NULL OR mr_staff.id IS NULL)
          ORDER BY m.created_at DESC
          LIMIT $3 OFFSET $4
        `;
        queryParams = [currentUserId, targetUserId, maxLimit, offset, assignedDoctorUserId || null];
      } else if (currentUserRole === 'DOCTOR' && sentViaStaffId) {
        // Doctor viewing messages of an assigned staff member
        query = `
          SELECT 
            m.id,
            m.sender_id,
            m.sent_via_staff_id,
            m.content,
            m.image_url,
            m.video_url,
            m.file_url,
            m.file_name,
            m.audio_url,
            m.duration,
            m.created_at,
            u_sender.role as sender_role,
            mr.role as recipient_role,
            mr.is_read,
            mr.read_at,
            CASE 
              WHEN u_sender.role = 'PATIENT' THEN COALESCE(p_sender.first_name || ' ' || COALESCE(p_sender.middle_name || ' ', '') || p_sender.last_name, u_sender.email)
              WHEN u_sender.role = 'DOCTOR' THEN COALESCE(d_sender.first_name || ' ' || COALESCE(d_sender.middle_name || ' ', '') || d_sender.last_name, u_sender.email)
              WHEN u_sender.role = 'STAFF' THEN COALESCE(s_sender.first_name || ' ' || COALESCE(s_sender.middle_name || ' ', '') || s_sender.last_name, u_sender.email)
              ELSE u_sender.email
            END as sender_name,
            u_sender.profile_picture_url as sender_avatar
          FROM messages m
          JOIN message_recipients mr ON m.id = mr.message_id
          JOIN users u_sender ON m.sender_id = u_sender.id
          LEFT JOIN patients p_sender ON u_sender.id = p_sender.user_id AND u_sender.role = 'PATIENT' AND p_sender.relationship_to_user = 'SELF'
          LEFT JOIN doctors d_sender ON u_sender.id = d_sender.user_id AND u_sender.role = 'DOCTOR'
          LEFT JOIN staff s_sender ON u_sender.id = s_sender.user_id AND u_sender.role = 'STAFF'
          WHERE 
            (
              -- Case 1: Message involves this staff member's context
              m.sent_via_staff_id = $3 OR 
              m.sender_id = $3 OR 
              mr.user_id = $3
            )
            AND
            (
              -- Case 2: Involves the target patient
              m.sender_id = $2 OR 
              mr.user_id = $2
            )
            AND mr.user_id = $1 -- Current doctor is a recipient
          AND (mr.is_deleted = false OR mr.is_deleted IS NULL)
          ORDER BY m.created_at DESC
          LIMIT $4 OFFSET $5
        `;
        queryParams = [currentUserId, targetUserId, sentViaStaffId, maxLimit, offset];
      } else if (currentUserRole === 'PATIENT') {
        // Patient viewing messages with a staff member

        // Resolve My Patient Profile ID to ensure I can see messages sent to that ID too
        let myPatientId = null;
        try {
          const myPatientCheck = await pool.query('SELECT id FROM patients WHERE user_id = $1 AND relationship_to_user = \'SELF\'', [currentUserId]);
          if (myPatientCheck.rows.length > 0) {
            myPatientId = myPatientCheck.rows[0].id;
          }
        } catch (e) { /* non-critical */ }

        query = `
          SELECT DISTINCT
            m.id,
            m.sender_id,
            m.sent_via_staff_id,
            m.content,
            m.image_url,
            m.video_url,
            m.file_url,
            m.file_name,
            m.audio_url,
            m.duration,
            m.created_at,
            u_sender.role as sender_role,
            COALESCE(mr_me.role, 'patient') as recipient_role,
            COALESCE(mr_me.is_read, false) as is_read,
            mr_me.read_at,
            CASE 
              WHEN u_sender.role = 'PATIENT' THEN COALESCE(p_sender.first_name || ' ' || COALESCE(p_sender.middle_name || ' ', '') || p_sender.last_name, u_sender.email)
              WHEN u_sender.role = 'DOCTOR' THEN COALESCE(d_sender.first_name || ' ' || COALESCE(d_sender.middle_name || ' ', '') || d_sender.last_name, u_sender.email)
              WHEN u_sender.role = 'STAFF' THEN COALESCE(s_sender.first_name || ' ' || COALESCE(s_sender.middle_name || ' ', '') || s_sender.last_name, u_sender.email)
              ELSE u_sender.email
            END as sender_name,
            u_sender.profile_picture_url as sender_avatar
          FROM messages m
          JOIN users u_sender ON m.sender_id = u_sender.id
          LEFT JOIN patients p_sender ON u_sender.id = p_sender.user_id AND u_sender.role = 'PATIENT' AND p_sender.relationship_to_user = 'SELF'
          LEFT JOIN doctors d_sender ON u_sender.id = d_sender.user_id AND u_sender.role = 'DOCTOR'
          LEFT JOIN staff s_sender ON u_sender.id = s_sender.user_id AND u_sender.role = 'STAFF'
          LEFT JOIN message_recipients mr_me ON m.id = mr_me.message_id AND (mr_me.user_id = $1 OR mr_me.user_id = $6)
          WHERE 
            (
               m.sender_id = $1
               OR m.sender_id = $6
               OR mr_me.id IS NOT NULL
            )
            AND 
            (
               m.sender_id = $2 OR m.sender_id = $5
               OR 
               EXISTS (
                 SELECT 1 FROM message_recipients mr_other 
                 WHERE mr_other.message_id = m.id 
                 AND (mr_other.user_id = $2 OR mr_other.user_id = $5)
               )
               OR
               m.sent_via_staff_id = $2 OR m.sent_via_staff_id = $5
            )
            AND (mr_me.is_deleted = false OR mr_me.is_deleted IS NULL)
          ORDER BY m.created_at DESC
          LIMIT $3 OFFSET $4
        `;
        queryParams = [currentUserId, targetUserId, maxLimit, offset, otherUserId, myPatientId];

        let result;
        try {
          result = await pool.query(query, queryParams);
        } catch (error) {
          console.error('❌ PATIENT query ERROR:', error);
          throw error;
        }
      } else {
        // Regular message fetching (no staff filtering) - for other roles
        query = `
          SELECT
            m.id,
            m.sender_id,
            m.sent_via_staff_id,
            m.content,
            m.image_url,
            m.video_url,
            m.file_url,
            m.file_name,
            m.audio_url,
            m.duration,
            m.created_at,
            u_sender.role as sender_role,
            mr.role as recipient_role,
            mr.is_read,
            mr.read_at,
            CASE
              WHEN u_sender.role = 'PATIENT' THEN COALESCE(p_sender.first_name || ' ' || COALESCE(p_sender.middle_name || ' ', '') || p_sender.last_name, u_sender.email)
              WHEN u_sender.role = 'DOCTOR' THEN COALESCE(d_sender.first_name || ' ' || COALESCE(d_sender.middle_name || ' ', '') || d_sender.last_name, u_sender.email)
              WHEN u_sender.role = 'STAFF' THEN COALESCE(s_sender.first_name || ' ' || COALESCE(s_sender.middle_name || ' ', '') || s_sender.last_name, u_sender.email)
              ELSE u_sender.email
            END as sender_name,
            u_sender.profile_picture_url as sender_avatar
          FROM messages m
          JOIN message_recipients mr ON m.id = mr.message_id
          JOIN users u_sender ON m.sender_id = u_sender.id
          LEFT JOIN patients p_sender ON u_sender.id = p_sender.user_id AND u_sender.role = 'PATIENT' AND p_sender.relationship_to_user = 'SELF'
          LEFT JOIN doctors d_sender ON u_sender.id = d_sender.user_id AND u_sender.role = 'DOCTOR'
          LEFT JOIN staff s_sender ON u_sender.id = s_sender.user_id AND u_sender.role = 'STAFF'
          WHERE (
            (m.sender_id = $1 AND mr.user_id = $2) OR
            (m.sender_id = $2 AND mr.user_id = $1)
          )
          AND (mr.is_deleted = false OR mr.is_deleted IS NULL)
          ORDER BY m.created_at DESC
          LIMIT $3 OFFSET $4
        `;
        queryParams = [currentUserId, targetUserId, maxLimit, offset];
      }

      const result = await pool.query(query, queryParams);

      // Get total count for pagination info
      let countQuery: string;
      let countParams: any[];

      if (currentUserRole === 'DOCTOR' && sentViaStaffId) {
        countQuery = `
          SELECT COUNT(*) as total
          FROM messages m
          JOIN message_recipients mr ON m.id = mr.message_id
          WHERE (
            (m.sender_id = $1 AND mr.user_id = $2 AND m.sent_via_staff_id = $3) OR
            (m.sender_id = $2 AND mr.user_id = $1 AND m.sent_via_staff_id = $3) OR
            (m.sender_id = $3 AND mr.user_id = $2) OR
            (m.sender_id = $2 AND mr.user_id = $3)
          )
          AND (mr.is_deleted = false OR mr.is_deleted IS NULL)
        `;
        countParams = [currentUserId, targetUserId, sentViaStaffId];
      } else if (currentUserRole === 'STAFF') {
        countQuery = `
          SELECT COUNT(*) as total
          FROM messages m
          WHERE (
            EXISTS (
              SELECT 1 FROM message_recipients mr1
              WHERE mr1.message_id = m.id AND mr1.user_id = $1
            )
            AND EXISTS (
              SELECT 1 FROM message_recipients mr2
              WHERE mr2.message_id = m.id AND mr2.user_id = $2
            )
          )
          OR (
            m.sent_via_staff_id = $1 AND EXISTS (
              SELECT 1 FROM message_recipients mrp
              WHERE mrp.message_id = m.id AND mrp.user_id = $2
            )
          )
        `;
        countParams = [currentUserId, targetUserId];
      } else if (currentUserRole === 'PATIENT') {
        countQuery = `
          SELECT COUNT(DISTINCT m.id) as total
          FROM messages m
          LEFT JOIN message_recipients mr_me ON m.id = mr_me.message_id AND mr_me.user_id = $1
          WHERE (
            -- Ensure I have a valid copy
            mr_me.id IS NOT NULL 
            AND (mr_me.is_deleted = false OR mr_me.is_deleted IS NULL)
            AND (
              -- Case 1: I sent the message, and Target ($2) is a recipient
              (m.sender_id = $1 AND EXISTS (SELECT 1 FROM message_recipients sub WHERE sub.message_id = m.id AND sub.user_id = $2))
              OR
              -- Case 2: Target ($2) sent the message to me
              (m.sender_id = $2)
              OR
              -- Case 3: Message was sent VIA Target ($2) (e.g. Doctor via Staff)
              (m.sent_via_staff_id = $2 OR m.sent_via_staff_id = $3)
            )
          )
        `;
        countParams = [currentUserId, targetUserId, otherUserId];
      } else {
        countQuery = `
          SELECT COUNT(*) as total
          FROM messages m
          JOIN message_recipients mr ON m.id = mr.message_id
          WHERE (
            (m.sender_id = $1 AND mr.user_id = $2) OR 
            (m.sender_id = $2 AND mr.user_id = $1)
          )
          AND (mr.is_deleted = false OR mr.is_deleted IS NULL)
        `;
        countParams = [currentUserId, targetUserId];
      }

      const countResult = await pool.query(countQuery, countParams);

      const total = parseInt(countResult.rows[0].total);
      const hasMore = offset + result.rows.length < total;

      res.json({
        messages: result.rows,
        pagination: {
          page: Number(page),
          limit: maxLimit,
          total,
          hasMore,
          nextPage: hasMore ? Number(page) + 1 : null
        }
      });
    } catch {
      res.json({
        messages: [],
        pagination: {
          page: Number(page),
          limit: maxLimit,
          total: 0,
          hasMore: false,
          nextPage: null
        }
      });
    }
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ message: 'Failed to fetch messages' });
  }
};

export const sendMessage = async (req: Request, res: Response) => {
  try {
    let receiverId = (req.body.receiverId || req.body.receiver_id) as string;
    const content = (req.body.content || req.body.messageText) as string;
    const image_url = (req.body.image_url || req.body.imageUrl) as string | undefined;
    const video_url = (req.body.video_url || req.body.videoUrl) as string | undefined;
    const file_url = (req.body.file_url || req.body.fileUrl) as string | undefined;
    const file_name = (req.body.file_name || req.body.fileName) as string | undefined;
    // Audio payload (from mobile emits audioUrl & audio_url + optional duration)
    const audio_url = (req.body.audioUrl || req.body.audio_url) as string | undefined;
    const audio_duration = req.body.duration ? Number(req.body.duration) : undefined;
    let sent_via_staff_id = (req.body.sent_via_staff_id || req.body.sentViaStaffId) as string | undefined;
    const senderId = (req as any).user.id;

    // Helper to resolve generic ID to User ID
    const resolveToUserId = async (id: string, label: string): Promise<string> => {
      try {
        const userCheck = await pool.query('SELECT id FROM users WHERE id = $1', [id]);
        if (userCheck.rows.length > 0) return id;

        const staffCheck = await pool.query('SELECT user_id FROM staff WHERE id = $1', [id]);
        if (staffCheck.rows.length > 0) {
          console.log(`✅ Resolved ${label} Staff ID ${id} to User ID ${staffCheck.rows[0].user_id}`);
          return staffCheck.rows[0].user_id;
        }

        const doctorCheck = await pool.query('SELECT user_id FROM doctors WHERE id = $1', [id]);
        if (doctorCheck.rows.length > 0) {
          console.log(`✅ Resolved ${label} Doctor ID ${id} to User ID ${doctorCheck.rows[0].user_id}`);
          return doctorCheck.rows[0].user_id;
        }

        const patientCheck = await pool.query('SELECT user_id FROM patients WHERE id = $1', [id]);
        if (patientCheck.rows.length > 0) {
          console.log(`✅ Resolved ${label} Patient ID ${id} to User ID ${patientCheck.rows[0].user_id}`);
          return patientCheck.rows[0].user_id;
        }
        console.log(`⚠️ Could not resolve ${label} ID ${id} (keeping as is)`);
        return id;
      } catch (e) {
        console.error(`❌ Error resolving ${label} ID:`, e);
        return id;
      }
    };

    // Resolve IDs
    if (receiverId) {
      receiverId = await resolveToUserId(receiverId, 'Receiver');
    }
    if (sent_via_staff_id) {
      sent_via_staff_id = await resolveToUserId(sent_via_staff_id, 'SentViaStaff');
    }

    if (!receiverId || (!content && !image_url && !video_url && !file_url && !audio_url)) {
      console.error('❌ Missing required fields:', { receiverId, content, image_url, video_url, file_url, audio_url });
      return res.status(400).json({ message: 'Receiver ID and either content, image, video, file, or audio are required' });
    }

    try {
      // Use transaction for NEW clean structure
      const client = await pool.connect();
      let savedMessage;

      try {
        await client.query('BEGIN');

        // Insert into clean messages table
        const messageQuery = `
          INSERT INTO messages (sender_id, sent_via_staff_id, content, image_url, video_url, file_url, file_name, audio_url, duration, created_at)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
          RETURNING id, sender_id, sent_via_staff_id, content, image_url, video_url, file_url, file_name, audio_url, duration, created_at
        `;

        const messageResult = await client.query(messageQuery, [
          senderId,
          sent_via_staff_id || null,
          content || null,
          image_url || null,
          video_url || null,
          file_url || null,
          file_name || null,
          audio_url || null,
          audio_duration || null,
        ]);
        savedMessage = messageResult.rows[0];

        // Insert recipients into message_recipients table
        const recipientQuery = `
          INSERT INTO message_recipients (message_id, user_id, role, is_read, is_deleted)
          VALUES ($1, $2, $3, $4, false)
        `;

        const recipients = [];

        // Always add sender (they've read their own message)
        const senderRoleQuery = await client.query('SELECT role FROM users WHERE id = $1', [senderId]);
        const senderRoleRaw = senderRoleQuery.rows[0]?.role;
        const senderRole = (senderRoleRaw || 'patient').toUpperCase();

        recipients.push({
          user_id: senderId,
          role: senderRole,
          is_read: true
        });

        // Add receiver with their correct role
        const receiverRoleQuery = await client.query('SELECT role FROM users WHERE id = $1', [receiverId]);
        const receiverRoleRaw = receiverRoleQuery.rows[0]?.role;
        const receiverRole = (receiverRoleRaw || 'patient').toUpperCase();

        // 🔑 TEAM SYNC LOGIC: If a STAFF or DOCTOR sends a message, it should be marked as READ
        // for ALL other doctors and staff members involved in the message thread.
        const isTeamOutgoing = senderRole === 'STAFF' || senderRole === 'DOCTOR';

        // ➕ TEAM SYNC: In MediSync, Staff and Doctors operate as a team.
        // We must ensure the message is associated with the correct Staff channel.
        if (senderRole === 'DOCTOR' && !sent_via_staff_id && receiverRole === 'PATIENT') {
          // If a Doctor sends to a patient without a staff ID, try to find their staff member
          const staffQuery = 'SELECT user_id FROM staff WHERE assigned_doctor_id = $1 LIMIT 1';
          const staffRes = await client.query(staffQuery, [senderId]);
          if (staffRes.rows.length > 0) {
            sent_via_staff_id = staffRes.rows[0].user_id;
            // Update the message record with the inferred staff ID
            await client.query('UPDATE messages SET sent_via_staff_id = $1 WHERE id = $2', [sent_via_staff_id, savedMessage.id]);
            savedMessage.sent_via_staff_id = sent_via_staff_id;
          }
        }

        // Add main receiver
        recipients.push({
          user_id: receiverId,
          role: receiverRole,
          // If it's team-outgoing and receiver is also team, it's read
          is_read: isTeamOutgoing && (receiverRole === 'STAFF' || receiverRole === 'DOCTOR')
        });

        // If sent via staff, add staff as recipient
        if (sent_via_staff_id && sent_via_staff_id !== senderId && sent_via_staff_id !== receiverId) {
          recipients.push({
            user_id: sent_via_staff_id,
            role: 'STAFF',
            is_read: isTeamOutgoing // Always read for team if team sent it
          });
        }

        // ➕ TEAM SYNC (RECIPIENTS): Resolve the entire team (Doctor + Staff)
        // If one is involved, add the other to the recipients so they both see it.
        const teamStaffId = (senderRole === 'STAFF' ? senderId : (receiverRole === 'STAFF' ? receiverId : sent_via_staff_id));
        
        if (teamStaffId) {
          const teamQuery = `
            SELECT assigned_doctor_id, user_id as staff_user_id 
            FROM staff 
            WHERE user_id = $1 OR assigned_doctor_id = $1
            LIMIT 1
          `;
          const teamRes = await client.query(teamQuery, [teamStaffId]);
          if (teamRes.rows.length > 0) {
            const { assigned_doctor_id, staff_user_id } = teamRes.rows[0];
            
            // Add Doctor if not already there
            if (assigned_doctor_id && !recipients.some(r => r.user_id === assigned_doctor_id)) {
              recipients.push({
                user_id: assigned_doctor_id,
                role: 'DOCTOR',
                is_read: isTeamOutgoing
              });
            }
            
            // Add Staff if not already there
            if (staff_user_id && !recipients.some(r => r.user_id === staff_user_id)) {
              recipients.push({
                user_id: staff_user_id,
                role: 'STAFF',
                is_read: isTeamOutgoing
              });
            }
          }
        }

        // 🔑 TEAM SYNC: If a team member sends a message, mark ALL previous unread messages 
        // in this conversation (from the patient) as READ for the entire team.
        if (isTeamOutgoing) {
          await client.query(`
            UPDATE message_recipients 
            SET is_read = true, read_at = NOW() 
            WHERE is_read = false
            AND user_id IN (SELECT id FROM users WHERE role IN ('STAFF', 'DOCTOR'))
            AND message_id IN (
              SELECT m.id FROM messages m
              WHERE m.sender_id = $1 -- Messages from the patient
            )
          `, [receiverId]);
        }

        // Insert all recipients with correct roles
        for (const recipient of recipients) {
          await client.query(recipientQuery, [
            savedMessage.id,
            recipient.user_id,
            recipient.role,
            recipient.is_read
          ]);
        }

        await client.query('COMMIT');

      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }

      socketService.broadcastNewMessage(savedMessage);
      res.status(201).json(savedMessage);

    } catch (dbError) {
      console.error('❌ Database error:', dbError);
      const mockMessage = {
        id: Date.now().toString(),
        sender_id: senderId,
        sent_via_staff_id: sent_via_staff_id,
        content,
        image_url,
        video_url,
        file_url,
        audio_url,
        duration: audio_duration,
        created_at: new Date().toISOString(),
      };
      socketService.broadcastNewMessage(mockMessage);
      res.status(201).json(mockMessage);
    }
  } catch (error) {
    console.error('❌ Error sending message:', error);
    res.status(500).json({
      message: 'Failed to send message',
      error: (error as any)?.message || String(error)
    });
  }
};

export const uploadChatImage = async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file provided' });
    }

    const isVideo = req.file.mimetype.startsWith('video/');
    const url = req.file.path; // Multer-Storage-Cloudinary provides the URL in req.file.path

    if (isVideo) {
      return res.status(200).json({
        videoUrl: url,
        message: 'Video uploaded successfully'
      });
    }

    res.status(200).json({
      imageUrl: url,
      message: 'Image uploaded successfully'
    });
  } catch (error) {
    console.error('Error uploading chat image:', error);
    res.status(500).json({ message: 'Failed to upload image' });
  }
};

export const uploadChatFile = async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file provided' });
    }

    const fileUrl = req.file.path; // Cloudinary URL

    res.status(200).json({
      fileUrl,
      fileName: req.file.originalname,
      message: 'File uploaded successfully'
    });
  } catch (error) {
    console.error('❌ uploadChatFile: Error uploading chat file:', error);
    res.status(500).json({ message: 'Failed to upload file' });
  }
};

export const uploadChatAudio = async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No audio file provided' });
    }

    const audioUrl = req.file.path; // Cloudinary URL

    res.status(200).json({
      audioUrl,
      message: 'Audio uploaded successfully'
    });
  } catch (error) {
    console.error('❌ uploadChatAudio: Error uploading chat audio:', error);
    res.status(500).json({ message: 'Failed to upload audio' });
  }
};


export const getDoctorStaff = async (req: Request, res: Response) => {
  try {
    const doctorUserId = (req as any).user?.id;
    if (!doctorUserId) return res.status(401).json({ message: 'Unauthorized' });

    const query = `
      SELECT 
        u.id, 
        s.first_name, 
        s.last_name, 
        u.email, 
        u.profile_picture_url,
        s.id as staff_profile_id
      FROM staff s
      JOIN users u ON s.user_id = u.id
      JOIN doctors d ON s.assigned_doctor_id = d.id
      WHERE d.user_id = $1 AND u.is_active = true
    `;
    const { rows } = await pool.query(query, [doctorUserId]);
    res.json(rows);
  } catch (error) {
    console.error('Error fetching doctor staff:', error);
    res.status(500).json({ message: 'Failed to fetch doctor staff' });
  }
};
