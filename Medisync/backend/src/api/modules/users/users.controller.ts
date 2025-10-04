import { Request, Response } from 'express';
import { pool } from '../../../config/database';
import { socketService } from '../../../services/socket.service';
import path from 'path';
import fs from 'fs';

export const updateProfilePicture = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const filePath = req.file.path;
    const fileName = req.file.filename;
    
    // Create the URL for the uploaded file
    const profilePictureUrl = `/uploads/avatars/${fileName}`;

    // Update the user's profile picture URL in the database
    const result = await pool.query(
      'UPDATE users SET profile_picture_url = $1, updated_at = NOW() WHERE id = $2 RETURNING id, first_name, last_name, email, profile_picture_url',
      [profilePictureUrl, userId]
    );

    if (result.rowCount === 0) {
      // If user not found, clean up the uploaded file
      fs.unlinkSync(filePath);
      return res.status(404).json({ message: 'User not found' });
    }

    const updatedUser = result.rows[0];

    // Broadcast the profile update via Socket.IO
    try {
      socketService.broadcastProfileUpdate(userId, profilePictureUrl);
    } catch (socketError) {
      console.error('Socket broadcast failed for profile update:', socketError);
      // Don't fail the request if socket broadcast fails
    }

    res.json({
      message: 'Profile picture updated successfully',
      user: {
        id: updatedUser.id,
        first_name: updatedUser.first_name,
        last_name: updatedUser.last_name,
        email: updatedUser.email,
        profile_picture_url: updatedUser.profile_picture_url
      }
    });

  } catch (error: any) {
    console.error('Error updating profile picture:', error);
    
    // Clean up the uploaded file if there was an error
    if (req.file?.path) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (unlinkError) {
        console.error('Error cleaning up uploaded file:', unlinkError);
      }
    }
    
    res.status(500).json({ 
      message: 'Failed to update profile picture', 
      error: error.message 
    });
  }
};

export const getUserById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const userId = (req as any).user?.id;
    
    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const result = await pool.query(
      'SELECT id, first_name, last_name, email, profile_picture_url, role FROM users WHERE id = $1',
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    const user = result.rows[0];
    res.json({
      id: user.id,
      firstName: user.first_name,
      lastName: user.last_name,
      email: user.email,
      profilePictureUrl: user.profile_picture_url,
      role: user.role
    });

  } catch (error: any) {
    console.error('Error fetching user:', error);
    res.status(500).json({ 
      message: 'Failed to fetch user', 
      error: error.message 
    });
  }
};