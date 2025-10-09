import { Request, Response } from 'express';
import { pool } from '../../../config/database';
import axios from 'axios';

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
    if (!userId) { return res.status(401).json({ message: 'User not authenticated' }); }
    const result = await pool.query(
      `SELECT id, user_id, notification_type, title, message, is_read, related_entity_id, created_at
       FROM notifications 
       WHERE user_id = $1 
       AND notification_type != 'SYSTEM'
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
    if (!userId) { return res.status(401).json({ message: 'User not authenticated' }); }
    if (!notification_id) { return res.status(400).json({ message: 'Notification ID is required' }); }
    const result = await pool.query(
      `UPDATE notifications 
       SET is_read = true 
       WHERE id = $1 AND user_id = $2`,
      [notification_id, userId]
    );
    if (result.rowCount === 0) { return res.status(404).json({ message: 'Notification not found' }); }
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
    
    console.log('📱 Registering push token:', { userId, push_token: push_token?.substring(0, 20) + '...' });
    
    if (!userId) { 
      console.log('❌ No user ID found');
      return res.status(401).json({ message: 'User not authenticated' }); 
    }
    if (!push_token) { 
      console.log('❌ No push token provided');
      return res.status(400).json({ message: 'Push token is required' }); 
    }
    
    const existingToken = await pool.query(
      'SELECT id FROM notifications WHERE user_id = $1 AND push_token IS NOT NULL LIMIT 1',
      [userId]
    );
    
    if (existingToken.rows.length > 0) {
      console.log('📱 Updating existing push token for user:', userId);
      await pool.query(
        'UPDATE notifications SET push_token = $1, updated_at = NOW() WHERE user_id = $2 AND push_token IS NOT NULL',
        [push_token, userId]
      );
    } else {
      console.log('📱 Creating new push token record for user:', userId);
      await pool.query(
        `INSERT INTO notifications (user_id, notification_type, title, message, push_token, created_at, updated_at) 
         VALUES ($1, 'SYSTEM', 'Push Notifications Enabled', 'You will now receive push notifications for important updates.', $2, NOW(), NOW())`,
        [userId, push_token]
      );
    }
    
    console.log('✅ Push token registered successfully for user:', userId);
    res.status(200).json({ message: 'Push token registered successfully' });
  } catch (error: any) {
    console.error('❌ Error registering push token:', error);
    res.status(500).json({ message: 'Failed to register push token', error: error.message });
  }
};

// Send push notification via Expo Push Service
export const sendPushNotification = async (
  userId: string,
  title: string,
  message: string,
  data?: any
): Promise<boolean> => {
  try {
    // Get user's push token
    const pushToken = await getUserPushToken(userId);
    if (!pushToken) {
      console.log(`No push token found for user ${userId}`);
      return false;
    }

    // Prepare notification payload
    const notification = {
      to: pushToken,
      title,
      body: message,
      data: data || {},
      sound: 'default',
      priority: 'high',
      channelId: 'default'
    };

    console.log('📱 Sending push notification:', { userId, title, message, pushToken });

    // Send via Expo Push API
    const response = await axios.post('https://exp.host/--/api/v2/push/send', notification, {
      headers: {
        'Accept': 'application/json',
        'Accept-encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
    });

    if (response.data.data && response.data.data.status === 'ok') {
      console.log('✅ Push notification sent successfully');
      
      // Store notification in database
      await pool.query(
        `INSERT INTO notifications (user_id, notification_type, title, message, created_at, updated_at) 
         VALUES ($1, 'QUEUE_UPDATE', $2, $3, NOW(), NOW())`,
        [userId, title, message]
      );
      
      return true;
    } else {
      console.error('❌ Push notification failed:', response.data);
      return false;
    }
  } catch (error) {
    console.error('❌ Error sending push notification:', error);
    return false;
  }
};


