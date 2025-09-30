import { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { pool } from '../../config/database';
import { updateUser } from '../models/user.model';

export const getStaff = async (req: Request, res: Response) => {
  try {
    const query = `
      SELECT 
        u.id,
        u.first_name,
        u.last_name,
        u.email,
        u.role,
        u.is_active,
        s.department,
        s.job_title
      FROM users u
      JOIN staff s ON u.id = s.user_id
      WHERE u.role = 'STAFF' AND u.is_active = true AND s.is_active = true
      ORDER BY u.first_name, u.last_name
    `;
    const result = await pool.query(query);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching staff:', error);
    res.status(500).json({ message: 'Failed to fetch staff' });
  }
};

export const getDoctors = async (req: Request, res: Response) => {
  try {
    const query = `
      SELECT 
        u.id, 
        u.first_name, 
        u.last_name, 
        u.email, 
        u.role, 
        u.is_active, 
        u.created_at,
        COALESCE(s.name, 'General Medicine') as specialization
      FROM users u
      LEFT JOIN doctors d ON u.id = d.user_id
      LEFT JOIN specializations s ON d.specialization_id = s.id
      WHERE u.role = 'DOCTOR' AND u.is_active = true
      ORDER BY u.first_name, u.last_name
    `;
    const result = await pool.query(query);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching doctors:', error);
    res.status(500).json({ message: 'Failed to fetch doctors' });
  }
};

export const getDoctorsWithConversations = async (req: Request, res: Response) => {
  try {
    const currentUserId = (req as any).user.id;
    console.log('Fetching doctors with conversations for user:', currentUserId);
    
    // Get doctors with their latest conversation info
    const query = `
      SELECT 
        u.id, 
        u.first_name, 
        u.last_name, 
        u.email, 
        u.role, 
        u.is_active, 
        u.created_at,
        COALESCE(s.name, 'General Medicine') as specialization,
        COALESCE(
          (SELECT m.content 
           FROM messages m 
           WHERE (m.sender_id = u.id AND m.receiver_id = $1) 
              OR (m.sender_id = $1 AND m.receiver_id = u.id)
           ORDER BY m.created_at DESC 
           LIMIT 1), 
          'No messages yet'
        ) as last_message,
        COALESCE(
          (SELECT m.created_at 
           FROM messages m 
           WHERE (m.sender_id = u.id AND m.receiver_id = $1) 
              OR (m.sender_id = $1 AND m.receiver_id = u.id)
           ORDER BY m.created_at DESC 
           LIMIT 1), 
          NULL
        ) as last_message_time,
        COALESCE(
          (SELECT COUNT(*) 
           FROM messages m 
           WHERE m.sender_id = u.id 
              AND m.receiver_id = $1 
              AND m.is_read = false), 
          0
        ) as unread_count
      FROM users u
      LEFT JOIN doctors d ON u.id = d.user_id
      LEFT JOIN specializations s ON d.specialization_id = s.id
      WHERE u.role = 'DOCTOR' AND u.is_active = true
      ORDER BY last_message_time DESC NULLS LAST, u.first_name, u.last_name
    `;
    
    const result = await pool.query(query, [currentUserId]);
    console.log('Query result:', result.rows.length, 'doctors found');
    
    // Transform the data to include formatted time and online status
    const doctorsWithConversations = result.rows.map((doctor: any) => ({
      id: doctor.id,
      first_name: doctor.first_name,
      last_name: doctor.last_name,
      email: doctor.email,
      specialization: doctor.specialization,
      lastMessage: doctor.last_message,
      lastMessageTime: doctor.last_message_time,
      unreadCount: parseInt(doctor.unread_count),
      isOnline: false, // This would be updated with real-time online status
      lastSeen: doctor.last_message_time ? formatTimeAgo(doctor.last_message_time) : 'No recent activity'
    }));
    
    console.log('Returning', doctorsWithConversations.length, 'doctors with conversations');
    res.json(doctorsWithConversations);
  } catch (error) {
    console.error('Error fetching doctors with conversations:', error);
    res.status(500).json({ message: 'Failed to fetch doctors with conversations' });
  }
};

export const getPatientsWithConversations = async (req: Request, res: Response) => {
  try {
    const currentUserId = (req as any).user.id;
    
    // Get patients with their latest conversation info
    const query = `
      SELECT 
        u.id, 
        u.first_name, 
        u.last_name, 
        u.email, 
        u.role, 
        u.is_active, 
        u.created_at,
        COALESCE(
          (SELECT m.content 
           FROM messages m 
           WHERE (m.sender_id = u.id AND m.receiver_id = $1) 
              OR (m.sender_id = $1 AND m.receiver_id = u.id)
           ORDER BY m.created_at DESC 
           LIMIT 1), 
          'No messages yet'
        ) as last_message,
        COALESCE(
          (SELECT m.created_at 
           FROM messages m 
           WHERE (m.sender_id = u.id AND m.receiver_id = $1) 
              OR (m.sender_id = $1 AND m.receiver_id = u.id)
           ORDER BY m.created_at DESC 
           LIMIT 1), 
          NULL
        ) as last_message_time,
        COALESCE(
          (SELECT COUNT(*) 
           FROM messages m 
           WHERE m.sender_id = u.id 
              AND m.receiver_id = $1 
              AND m.is_read = false), 
          0
        ) as unread_count
      FROM users u
      WHERE u.role = 'PATIENT' AND u.is_active = true
      ORDER BY last_message_time DESC NULLS LAST, u.first_name, u.last_name
    `;
    
    const result = await pool.query(query, [currentUserId]);
    
    // Transform the data to include formatted time
    const patientsWithConversations = result.rows.map((patient: any) => ({
      id: patient.id,
      first_name: patient.first_name,
      last_name: patient.last_name,
      email: patient.email,
      lastMessage: patient.last_message,
      lastMessageTime: patient.last_message_time,
      unreadCount: parseInt(patient.unread_count),
    }));
    
    res.json(patientsWithConversations);
  } catch (error) {
    console.error('Error fetching patients with conversations:', error);
    res.status(500).json({ message: 'Failed to fetch patients with conversations' });
  }
};

export const getUserById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const query = `
      SELECT 
        u.id, 
        u.first_name, 
        u.last_name, 
        u.email, 
        u.role, 
        u.is_active, 
        u.created_at,
        COALESCE(s.name, 'General Medicine') as specialization
      FROM users u
      LEFT JOIN doctors d ON u.id = d.user_id
      LEFT JOIN specializations s ON d.specialization_id = s.id
      WHERE u.id = $1
    `;
    const result = await pool.query(query, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ message: 'Failed to fetch user' });
  }
};

// Helper function to format time ago
function formatTimeAgo(timestamp: string): string {
  const now = new Date();
  const messageTime = new Date(timestamp);
  const diffInMinutes = Math.floor((now.getTime() - messageTime.getTime()) / (1000 * 60));
  
  if (diffInMinutes < 1) return 'Just now';
  if (diffInMinutes < 60) return `${diffInMinutes} minute${diffInMinutes > 1 ? 's' : ''} ago`;
  
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`;
  
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) return `${diffInDays} day${diffInDays > 1 ? 's' : ''} ago`;
  
  return messageTime.toLocaleDateString();
}

export const updateProfilePicture = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const file = (req as any).file as Express.Multer.File | undefined;
    if (!file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    console.log('Profile picture upload:', {
      userId,
      filename: file.filename,
      originalName: file.originalname,
      size: file.size,
      path: file.path
    });

    // Build a public URL for the uploaded file
    const filename = file.filename;
    const publicUrl = `/uploads/avatars/${filename}`;

    console.log('Public URL:', publicUrl);

    // Update user record
    const updated = await updateUser(userId, { profile_picture_url: publicUrl });
    if (!updated) {
      return res.status(404).json({ message: 'User not found' });
    }

    console.log('User updated:', updated);

    // Broadcast profile update to all connected clients
    try {
      const { socketService } = await import('../../services/socket.service');
      socketService.broadcastProfileUpdate(userId, publicUrl);
    } catch (error) {
      console.warn('Failed to broadcast profile update:', error);
    }

    return res.json({ profile_picture_url: publicUrl, user: updated });
  } catch (error) {
    console.error('Error updating profile picture:', error);
    return res.status(500).json({ message: 'Failed to update profile picture' });
  }
};
