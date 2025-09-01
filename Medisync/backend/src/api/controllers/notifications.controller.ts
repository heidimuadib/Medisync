import { Request, Response } from 'express';
import { pool } from '../../config/database';

// Helper function to get user's push token
export const getUserPushToken = async (userId: string): Promise<string | null> => {
  try {
    const result = await pool.query(
      'SELECT push_token FROM notifications WHERE user_id = $1 AND push_token IS NOT NULL ORDER BY created_at DESC LIMIT 1',
      [userId]
    );
    return result.rows.length > 0 ? result.rows[0].push_token : null;
  } catch (error) {
    console.error('Error getting user push token:', error);
    return null;
  }
};

export const getNotifications = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    
    if (!userId) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    const result = await pool.query(
      `SELECT id, user_id, notification_type, title, message, is_read, related_entity_id, created_at
       FROM notifications 
       WHERE user_id = $1 
       AND notification_type != 'SYSTEM' -- Exclude system notifications used for push tokens
       ORDER BY created_at DESC 
       LIMIT 50`,
      [userId]
    );

    res.status(200).json(result.rows);
  } catch (error: any) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ message: 'Failed to fetch notifications', error: error.message });
  }
};

export const markNotificationAsRead = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    const { notification_id } = req.body;
    
    if (!userId) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    if (!notification_id) {
      return res.status(400).json({ message: 'Notification ID is required' });
    }

    const result = await pool.query(
      `UPDATE notifications 
       SET is_read = true 
       WHERE id = $1 AND user_id = $2`,
      [notification_id, userId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    res.status(200).json({ message: 'Notification marked as read' });
  } catch (error: any) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({ message: 'Failed to mark notification as read', error: error.message });
  }
};

export const registerPushToken = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    const { push_token } = req.body;
    
    if (!userId) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    if (!push_token) {
      return res.status(400).json({ message: 'Push token is required' });
    }

    // Check if user already has a push token in notifications table
    const existingToken = await pool.query(
      'SELECT id FROM notifications WHERE user_id = $1 AND push_token IS NOT NULL LIMIT 1',
      [userId]
    );

    if (existingToken.rows.length > 0) {
      // Update existing token
      await pool.query(
        'UPDATE notifications SET push_token = $1, updated_at = NOW() WHERE user_id = $1 AND push_token IS NOT NULL',
        [push_token, userId]
      );
    } else {
      // Insert new token as a system notification
      await pool.query(
        `INSERT INTO notifications (user_id, notification_type, title, message, push_token, created_at, updated_at) 
         VALUES ($1, 'SYSTEM', 'Push Notifications Enabled', 'You will now receive push notifications for important updates.', $2, NOW(), NOW())`,
        [userId, push_token]
      );
    }

    res.status(200).json({ message: 'Push token registered successfully' });
  } catch (error: any) {
    console.error('Error registering push token:', error);
    res.status(500).json({ message: 'Failed to register push token', error: error.message });
  }
};
