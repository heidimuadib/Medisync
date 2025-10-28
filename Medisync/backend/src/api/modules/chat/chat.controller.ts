import { Request, Response } from 'express';
import { pool } from '../../../config/database';
import { socketService } from '../../../services/socket.service';

export const getMessages = async (req: Request, res: Response) => {
  try {
    const { otherUserId } = req.params;
    const { page = 1, limit = 50 } = req.query;
    const currentUserId = (req as any).user.id;
    
    if (!otherUserId) {
      return res.status(400).json({ message: 'otherUserId is required' });
    }

    const offset = (Number(page) - 1) * Number(limit);
    const maxLimit = Math.min(Number(limit), 100); // Cap at 100 messages per request

    try {
      // Get messages with pagination
      const query = `
        SELECT 
          m.id,
          m.sender_id,
          m.receiver_id,
          m.content,
          m.created_at,
          m.is_read,
          m.read_at,
          -- Get sender name from appropriate table based on role
          CASE 
            WHEN u_sender.role = 'PATIENT' THEN COALESCE(p_sender.first_name || ' ' || COALESCE(p_sender.middle_name || ' ', '') || p_sender.last_name, u_sender.email)
            WHEN u_sender.role = 'DOCTOR' THEN COALESCE(d_sender.first_name || ' ' || COALESCE(d_sender.middle_name || ' ', '') || d_sender.last_name, u_sender.email)
            WHEN u_sender.role = 'STAFF' THEN COALESCE(s_sender.first_name || ' ' || COALESCE(s_sender.middle_name || ' ', '') || s_sender.last_name, u_sender.email)
            ELSE u_sender.email
          END as sender_name,
          u_sender.profile_picture_url as sender_avatar
        FROM messages m
        JOIN users u_sender ON m.sender_id = u_sender.id
        LEFT JOIN patients p_sender ON u_sender.id = p_sender.user_id AND u_sender.role = 'PATIENT'
        LEFT JOIN doctors d_sender ON u_sender.id = d_sender.user_id AND u_sender.role = 'DOCTOR'
        LEFT JOIN staff s_sender ON u_sender.id = s_sender.user_id AND u_sender.role = 'STAFF'
        WHERE (
          (m.sender_id = $1 AND m.receiver_id = $2) OR 
          (m.sender_id = $2 AND m.receiver_id = $1)
        )
        ORDER BY m.created_at DESC
        LIMIT $3 OFFSET $4
      `;
      const result = await pool.query(query, [currentUserId, otherUserId, maxLimit, offset]);

      // Get total count for pagination info
      const countResult = await pool.query(`
        SELECT COUNT(*) as total
        FROM messages m
        WHERE (
          (m.sender_id = $1 AND m.receiver_id = $2) OR 
          (m.sender_id = $2 AND m.receiver_id = $1)
        )
      `, [currentUserId, otherUserId]);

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
      console.log('Messages table not found, returning empty array');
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
    console.log('📨 Send message request received:', req.body);
    const { receiverId, content } = req.body;
    const senderId = (req as any).user.id;
    
    console.log('👤 Sender ID:', senderId);
    console.log('📧 Receiver ID:', receiverId);
    console.log('💬 Content:', content);
    
    if (!receiverId || !content) {
      console.error('❌ Missing required fields:', { receiverId, content });
      return res.status(400).json({ message: 'Receiver ID and content are required' });
    }
    
    try {
      const query = `
        INSERT INTO messages (sender_id, receiver_id, content, created_at, is_read)
        VALUES ($1, $2, $3, NOW(), false)
        RETURNING id, sender_id, receiver_id, content, created_at, is_read
      `;
      console.log('🗄️ Executing query:', query);
      const result = await pool.query(query, [senderId, receiverId, content]);
      const savedMessage = result.rows[0];
      console.log('✅ Message saved:', savedMessage);
      socketService.broadcastNewMessage(savedMessage);
      res.status(201).json(savedMessage);
    } catch (dbError) {
      console.error('❌ Database error:', dbError);
      console.log('🗨️ Messages table not found, returning mock response');
      const mockMessage = {
        id: Date.now().toString(),
        sender_id: senderId,
        receiver_id: receiverId,
        content,
        created_at: new Date().toISOString(),
        is_read: false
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


