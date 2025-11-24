export const deleteMessageForMe = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const { messageId } = req.params as { messageId: string };
    if (!messageId) return res.status(400).json({ message: 'messageId is required' });

    // Ensure user is a recipient of the message
    const { rowCount } = await pool.query(
      'UPDATE message_recipients SET is_deleted = true WHERE message_id = $1 AND user_id = $2 AND is_deleted = false',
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
    const msg = await pool.query('SELECT sender_id FROM messages WHERE id = $1', [messageId]);
    if (msg.rows.length === 0) return res.status(404).json({ message: 'Message not found' });
    if (String(msg.rows[0].sender_id) !== String(userId)) return res.status(403).json({ message: 'Not allowed' });

    // Get all recipients
    const rec = await pool.query('SELECT user_id FROM message_recipients WHERE message_id = $1', [messageId]);
    const recipients: string[] = rec.rows.map((r: any) => String(r.user_id));

    await pool.query('UPDATE message_recipients SET is_deleted = true WHERE message_id = $1 AND is_deleted = false', [messageId]);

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

import { Request, Response } from 'express';
import { pool } from '../../../config/database';
import { socketService } from '../../../services/socket.service';

export const getMessages = async (req: Request, res: Response) => {
  try {
    const { otherUserId } = req.params;
    const { page = 1, limit = 50, sentViaStaffId } = req.query;
    const currentUserId = (req as any).user.id;
    const currentUserRole = (req as any).user.role;

    if (!otherUserId) {
      return res.status(400).json({ message: 'otherUserId is required' });
    }

    const offset = (Number(page) - 1) * Number(limit);
    const maxLimit = Math.min(Number(limit), 100); // Cap at 100 messages per request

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
            m.created_at,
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
          AND mr.is_deleted = false
          ORDER BY m.created_at DESC
          LIMIT $3 OFFSET $4
        `;
        queryParams = [currentUserId, otherUserId, maxLimit, offset, sentViaStaffId];
      } else if (currentUserRole === 'STAFF') {
        // Staff viewing messages with a patient: include doctor→patient via this staff
        // Criteria: messages where (staff and patient are both recipients) OR (message was sent via this staff and patient is a recipient)
        query = `
          SELECT 
            m.id,
            m.sender_id,
            m.sent_via_staff_id,
            m.content,
            m.created_at,
            mr_staff.role as recipient_role,
            (
              (mr_staff.is_read = true)
              OR EXISTS (
                SELECT 1 FROM message_recipients d 
                WHERE d.message_id = m.id AND d.role = 'doctor' AND d.is_read = true
              )
            ) AS is_read,
            mr_staff.read_at,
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
          -- Staff recipient row (for read flags)
          LEFT JOIN message_recipients mr_staff ON mr_staff.message_id = m.id AND mr_staff.user_id = $1
          WHERE (
            -- Messages where both staff and patient are recipients (covers staff↔patient and doctor→patient via staff when staff added as recipient)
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
            -- Fallback: doctor→patient via this staff even if staff recipient row is missing
            m.sent_via_staff_id = $1 AND EXISTS (
              SELECT 1 FROM message_recipients mrp
              WHERE mrp.message_id = m.id AND mrp.user_id = $2
            )
          )
          ORDER BY m.created_at DESC
          LIMIT $3 OFFSET $4
        `;
        queryParams = [currentUserId, otherUserId, maxLimit, offset];
      } else if (currentUserRole === 'PATIENT') {
        // Patient viewing messages with a staff member
        // Include: direct staff↔patient messages AND doctor→patient messages via this staff
        query = `
          SELECT 
            m.id,
            m.sender_id,
            m.sent_via_staff_id,
            m.content,
            m.created_at,
            mr_patient.role as recipient_role,
            mr_patient.is_read,
            mr_patient.read_at,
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
          -- Patient recipient row (for read flags)
          LEFT JOIN message_recipients mr_patient ON mr_patient.message_id = m.id AND mr_patient.user_id = $1
          WHERE (
            -- Direct messages between patient and staff
            (
              (m.sender_id = $1 AND EXISTS (SELECT 1 FROM message_recipients mr WHERE mr.message_id = m.id AND mr.user_id = $2))
              OR
              (m.sender_id = $2 AND EXISTS (SELECT 1 FROM message_recipients mr WHERE mr.message_id = m.id AND mr.user_id = $1))
            )
            OR
            -- Doctor→patient messages via this staff
            (
              m.sent_via_staff_id = $2 
              AND EXISTS (SELECT 1 FROM message_recipients mr WHERE mr.message_id = m.id AND mr.user_id = $1)
            )
          )
          AND mr_patient.is_deleted = false
          ORDER BY m.created_at DESC
          LIMIT $3 OFFSET $4
        `;
        queryParams = [currentUserId, otherUserId, maxLimit, offset];
      } else {
        // Regular message fetching (no staff filtering) - for other roles
        query = `
          SELECT 
            m.id,
            m.sender_id,
            m.sent_via_staff_id,
            m.content,
            m.created_at,
            mr.role as recipient_role,
            mr.is_read,
            mr.read_at,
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
            (m.sender_id = $1 AND mr.user_id = $2) OR 
            (m.sender_id = $2 AND mr.user_id = $1)
          )
          AND mr.is_deleted = false
          ORDER BY m.created_at DESC
          LIMIT $3 OFFSET $4
        `;
        queryParams = [currentUserId, otherUserId, maxLimit, offset];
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
          AND mr.is_deleted = false
        `;
        countParams = [currentUserId, otherUserId, sentViaStaffId];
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
        countParams = [currentUserId, otherUserId];
      } else if (currentUserRole === 'PATIENT') {
        countQuery = `
          SELECT COUNT(*) as total
          FROM messages m
          JOIN message_recipients mr_patient ON mr_patient.message_id = m.id AND mr_patient.user_id = $1
          WHERE (
            (
              (m.sender_id = $1 AND EXISTS (SELECT 1 FROM message_recipients mr WHERE mr.message_id = m.id AND mr.user_id = $2))
              OR
              (m.sender_id = $2 AND EXISTS (SELECT 1 FROM message_recipients mr WHERE mr.message_id = m.id AND mr.user_id = $1))
            )
            OR
            (
              m.sent_via_staff_id = $2 
              AND EXISTS (SELECT 1 FROM message_recipients mr WHERE mr.message_id = m.id AND mr.user_id = $1)
            )
          )
          AND mr_patient.is_deleted = false
        `;
        countParams = [currentUserId, otherUserId];
      } else {
        countQuery = `
          SELECT COUNT(*) as total
          FROM messages m
          JOIN message_recipients mr ON m.id = mr.message_id
          WHERE (
            (m.sender_id = $1 AND mr.user_id = $2) OR 
            (m.sender_id = $2 AND mr.user_id = $1)
          )
          AND mr.is_deleted = false
        `;
        countParams = [currentUserId, otherUserId];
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
    const receiverId = (req.body.receiverId || req.body.receiver_id) as string;
    const content = (req.body.content || req.body.messageText) as string;
    const sent_via_staff_id = (req.body.sent_via_staff_id || req.body.sentViaStaffId) as string | undefined;
    const senderId = (req as any).user.id;

    if (!receiverId || !content) {
      console.error('❌ Missing required fields:', { receiverId, content });
      return res.status(400).json({ message: 'Receiver ID and content are required' });
    }

    try {
      // Use transaction for NEW clean structure
      const client = await pool.connect();
      let savedMessage;

      try {
        await client.query('BEGIN');

        // Insert into clean messages table
        const messageQuery = `
          INSERT INTO messages (sender_id, sent_via_staff_id, content, created_at)
          VALUES ($1, $2, $3, NOW())
          RETURNING id, sender_id, sent_via_staff_id, content, created_at
        `;

        const messageResult = await client.query(messageQuery, [senderId, sent_via_staff_id || null, content]);
        savedMessage = messageResult.rows[0];

        // Insert recipients into message_recipients table
        const recipientQuery = `
          INSERT INTO message_recipients (message_id, user_id, role, is_read)
          VALUES ($1, $2, $3, $4)
        `;

        const recipients = [];

        // Always add sender (they've read their own message)
        const senderRoleQuery = await client.query('SELECT role FROM users WHERE id = $1', [senderId]);
        const senderRole = senderRoleQuery.rows[0]?.role;
        recipients.push({
          user_id: senderId,
          role: senderRole.toLowerCase(),
          is_read: true
        });

        // Add receiver with their correct role
        const receiverRoleQuery = await client.query('SELECT role FROM users WHERE id = $1', [receiverId]);
        const receiverRole = receiverRoleQuery.rows[0]?.role;
        recipients.push({
          user_id: receiverId,
          role: receiverRole.toLowerCase(),
          is_read: false
        });

        // If sent via staff, add staff as recipient (unless they're already added)
        if (sent_via_staff_id && sent_via_staff_id !== senderId && sent_via_staff_id !== receiverId) {
          recipients.push({
            user_id: sent_via_staff_id,
            role: 'staff',
            is_read: false
          });
        }

        // For staff↔patient conversations, always include the doctor
        // This ensures doctor can see all messages in staff conversations
        if ((senderRole === 'STAFF' && receiverRole === 'PATIENT') ||
          (senderRole === 'PATIENT' && receiverRole === 'STAFF')) {
          // Find the doctor associated with this staff
          const doctorQuery = await client.query(`
            SELECT DISTINCT u.id
            FROM users u
            WHERE u.role = 'DOCTOR'
            LIMIT 1  -- For now, just get first doctor (you might want to link staff to specific doctors)
          `);

          if (doctorQuery.rows.length > 0) {
            const doctorId = doctorQuery.rows[0].id;
            // Only add if not already in recipients
            if (!recipients.some(r => r.user_id === doctorId)) {
              recipients.push({
                user_id: doctorId,
                role: 'doctor',
                is_read: false
              });
            }
          }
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


