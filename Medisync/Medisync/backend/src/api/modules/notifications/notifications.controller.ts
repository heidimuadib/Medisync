import { Request, Response } from 'express';
import { pool } from '../../../config/database.js';
import axios from 'axios';
import { JWT } from 'google-auth-library';

export const getUserPushToken = async (userId: string): Promise<string | null> => {
  try {
    // Get token from device_tokens table
    const deviceTokenResult = await pool.query(
      'SELECT expo_push_token FROM device_tokens WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1',
      [userId]
    );
    
    if (deviceTokenResult.rows.length > 0 && deviceTokenResult.rows[0].expo_push_token) {
      return deviceTokenResult.rows[0].expo_push_token;
    }
    
    return null;
  } catch (error) {
    console.error('Error getting user push token:', error);
    return null;
  }
};

const getUserFcmToken = async (userId: string): Promise<string | null> => {
  try {
    const result = await pool.query(
      'SELECT fcm_token FROM device_tokens WHERE user_id = $1 AND fcm_token IS NOT NULL ORDER BY created_at DESC LIMIT 1',
      [userId]
    );
    if (result.rows.length > 0 && result.rows[0].fcm_token) {
      return result.rows[0].fcm_token as string;
    }
    return null;
  } catch (error) {
    console.error('Error getting user FCM token:', error);
    return null;
  }
};

export const getNotifications = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) { return res.status(401).json({ message: 'User not authenticated' }); }
    
    // First check if notifications table exists
    const tableCheck = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'notifications'
      );
    `);
    
    if (!tableCheck.rows[0].exists) {
      console.log('Notifications table does not exist, creating it...');
      // Create the notifications table
      await pool.query(`
        CREATE TABLE IF NOT EXISTS notifications (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          notification_type VARCHAR(50) NOT NULL,
          title VARCHAR(255) NOT NULL,
          message TEXT NOT NULL,
          is_read BOOLEAN DEFAULT false,
          related_entity_id UUID,
          push_token TEXT,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
      `);
      
      // Create indexes
      await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
        CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);
        CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at);
        CREATE INDEX IF NOT EXISTS idx_notifications_push_token ON notifications(push_token);
      `);
      
      console.log('Notifications table created successfully');
    }
    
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
    const { push_token, platform = 'unknown', token_type = 'expo' } = req.body;
    
    if (!userId) { 
      return res.status(401).json({ message: 'User not authenticated' }); 
    }
    if (!push_token) { 
      return res.status(400).json({ message: 'Push token is required' }); 
    }
    
    // Check if device_tokens table exists first
    const tableCheck = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'device_tokens'
      );
    `);
    
    if (!tableCheck.rows[0].exists) {
      console.log('device_tokens table does not exist, creating it...');
      // Create the device_tokens table
      await pool.query(`
        CREATE TABLE IF NOT EXISTS device_tokens (
          id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          expo_push_token TEXT,
          platform VARCHAR(20) NOT NULL,
          created_at TIMESTAMPTZ DEFAULT NOW(),
          UNIQUE (user_id, expo_push_token)
        );
      `);
      
      // Create indexes
      await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_device_tokens_user_id ON device_tokens(user_id);
      `);
      
      console.log('device_tokens table created successfully');
    }

    // Ensure FCM column exists
    await pool.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name='device_tokens' AND column_name='fcm_token'
        ) THEN
          ALTER TABLE device_tokens ADD COLUMN fcm_token TEXT;
        END IF;
      END $$;
    `);

    // Ensure expo_push_token is nullable (drop NOT NULL if present)
    await pool.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name='device_tokens' AND column_name='expo_push_token' AND is_nullable = 'NO'
        ) THEN
          ALTER TABLE device_tokens ALTER COLUMN expo_push_token DROP NOT NULL;
        END IF;
      END $$;
    `);
    
    // Store/update token
    if (token_type === 'fcm') {
      // Upsert FCM token row for user
      const existing = await pool.query(
        'SELECT id FROM device_tokens WHERE user_id = $1 AND fcm_token = $2',
        [userId, push_token]
      );
      if (existing.rows.length === 0) {
        await pool.query(
          `INSERT INTO device_tokens (user_id, expo_push_token, fcm_token, platform, created_at)
           VALUES ($1, NULL, $2, $3, NOW())`,
          [userId, push_token, platform]
        );
      }
    } else {
      // Expo token path (default)
      const existingToken = await pool.query(
        'SELECT id FROM device_tokens WHERE user_id = $1 AND expo_push_token = $2',
        [userId, push_token]
      );
      if (existingToken.rows.length === 0) {
        await pool.query(
          `INSERT INTO device_tokens (user_id, expo_push_token, platform, created_at) 
           VALUES ($1, $2, $3, NOW())
           ON CONFLICT (user_id, expo_push_token) DO NOTHING`,
          [userId, push_token, platform]
        );
      }
    }
    
    res.status(200).json({ message: 'Push token registered successfully' });
  } catch (error: any) {
    console.error('❌ Error registering push token:', error);
    res.status(500).json({ message: 'Failed to register push token', error: error.message });
  }
};

// Smart lookup: fetch both tokens for user and decide which to use
export const getBestUserPushToken = async (userId: string): Promise<
  { type: 'fcm' | 'expo'; value: string } | null> => {
  try {
    // Prefer most recent FCM token, then Expo token
    const result = await pool.query(
      `SELECT fcm_token, expo_push_token, platform, created_at FROM device_tokens
        WHERE user_id = $1
        ORDER BY created_at DESC`, [userId]);
    for (const row of result.rows) {
      if (typeof row.fcm_token === 'string' && row.fcm_token.trim().length > 0) {
        // Found FCM token
        return { type: 'fcm', value: row.fcm_token };
      }
      if (typeof row.expo_push_token === 'string' && row.expo_push_token.trim().startsWith('ExponentPushToken[')) {
        // Found Expo token
        return { type: 'expo', value: row.expo_push_token };
      }
    }
    return null;
  } catch (error) {
    console.error('Error getting user device tokens:', error);
    return null;
  }
};

// Unified send: prefer FCM v1, fallback Expo; logs and stores notification appropriately
export const sendPushNotification = async (
  userId: string,
  title: string,
  message: string,
  data?: any,
  notificationType: string = 'QUEUE_UPDATE'
): Promise<boolean> => {
  try {
    const userToken = await getBestUserPushToken(userId);
    if (!userToken) {
      // No token found
      return false;
    }
    // FCM v1
    if (userToken.type === 'fcm') {
      const fcmProjectId = process.env.FIREBASE_PROJECT_ID;
      const fcmClientEmail = process.env.FIREBASE_CLIENT_EMAIL;
      let fcmPrivateKey = process.env.FIREBASE_PRIVATE_KEY;
      if (fcmPrivateKey) fcmPrivateKey = fcmPrivateKey.replace(/\\n/g, '\n');
      if (fcmProjectId && fcmClientEmail && fcmPrivateKey) {
        try {
          const { JWT } = await import('google-auth-library');
          const jwtClient = new JWT({
            email: fcmClientEmail,
            key: fcmPrivateKey,
            scopes: ['https://www.googleapis.com/auth/firebase.messaging'],
          });
          const { access_token } = await jwtClient.authorize();
          const payload = {
            message: {
              token: userToken.value,
              notification: { title, body: message },
              data: data || {},
              android: { priority: 'HIGH' },
            },
          };
          const url = `https://fcm.googleapis.com/v1/projects/${fcmProjectId}/messages:send`;
          const resp = await axios.post(url, payload, {
            headers: {
              Authorization: `Bearer ${access_token}`,
              'Content-Type': 'application/json',
            },
          });
          if (resp.status >= 200 && resp.status < 300) {
            // Only keep success log
            console.log(`[NOTIFY] FCM push sent for user ${userId}`);
            await pool.query(
              `INSERT INTO notifications (user_id, notification_type, title, message, created_at, updated_at) 
               VALUES ($1, $2, $3, $4, NOW(), NOW())`,
              [userId, notificationType, title, message]
            );
            return true;
          }
        } catch (err) {
          console.error(`[NOTIFY] FCM send failed for user ${userId}:`, err);
        }
      }
    }
    // Expo fallback
    if (userToken.type === 'expo') {
      const notification = {
        to: userToken.value,
        title,
        body: message,
        data: data || {},
        sound: 'default',
        priority: 'high',
        channelId: 'default'
      };
      try {
        const response = await axios.post('https://exp.host/--/api/v2/push/send', notification, {
          headers: {
            'Accept': 'application/json',
            'Accept-encoding': 'gzip, deflate',
            'Content-Type': 'application/json',
          },
        });
        if (response.data.data && response.data.data.status === 'ok') {
          console.log(`[NOTIFY] Expo push sent for user ${userId}`);
          await pool.query(
            `INSERT INTO notifications (user_id, notification_type, title, message, created_at, updated_at) 
             VALUES ($1, $2, $3, $4, NOW(), NOW())`,
            [userId, notificationType, title, message]
          );
          return true;
        } else {
          console.error(`[NOTIFY] Expo push failed:`, response.data);
        }
      } catch (error) {
        console.error(`[NOTIFY] Expo push error:`, error);
      }
    }
    // All fail
    return false;
  } catch (error) {
    console.error('[NOTIFY] Error sending notification:', error);
    return false;
  }
};


