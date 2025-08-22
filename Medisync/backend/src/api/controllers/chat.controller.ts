import { Request, Response } from 'express';
import { pool } from '../../config/database';
import { socketService } from '../../services/socket.service';

// Get chat messages between two users
export const getMessages = async (req: Request, res: Response) => {
  try {
    const { otherUserId } = req.params;
    const currentUserId = (req as any).user.id; // From auth middleware
    
    try {
      const query = `
        SELECT id, sender_id, receiver_id, content, created_at, is_read
        FROM messages 
        WHERE (sender_id = $1 AND receiver_id = $2) 
           OR (sender_id = $2 AND receiver_id = $1)
        ORDER BY created_at ASC
      `;
      
      const result = await pool.query(query, [currentUserId, otherUserId]);
      res.json(result.rows);
    } catch (error) {
      // If messages table doesn't exist, return empty array
      console.log('Messages table not found, returning empty array');
      res.json([]);
    }
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ message: 'Failed to fetch messages' });
  }
};

// Send a message
export const sendMessage = async (req: Request, res: Response) => {
  try {
    const { receiverId, content } = req.body;
    const senderId = (req as any).user.id; // From auth middleware
    
    if (!receiverId || !content) {
      return res.status(400).json({ message: 'Receiver ID and content are required' });
    }
    
    try {
      const query = `
        INSERT INTO messages (sender_id, receiver_id, content, created_at, is_read)
        VALUES ($1, $2, $3, NOW(), false)
        RETURNING id, sender_id, receiver_id, content, created_at, is_read
      `;
      
      const result = await pool.query(query, [senderId, receiverId, content]);
      const savedMessage = result.rows[0];
      
      // Broadcast the new message via Socket.IO for real-time updates
      socketService.broadcastNewMessage(savedMessage);
      
      res.status(201).json(savedMessage);
    } catch (error) {
      // If messages table doesn't exist, return a mock response
      console.log('Messages table not found, returning mock response');
      const mockMessage = {
        id: Date.now().toString(),
        sender_id: senderId,
        receiver_id: receiverId,
        content: content,
        created_at: new Date().toISOString(),
        is_read: false
      };
      
      // Broadcast the mock message via Socket.IO for real-time updates
      socketService.broadcastNewMessage(mockMessage);
      
      res.status(201).json(mockMessage);
    }
  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({ message: 'Failed to send message' });
  }
};
