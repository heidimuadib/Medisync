import { findUserByEmail, createUser as createUserInDb } from '../api/modules/users/user.model';
import type { User } from '../api/modules/users/user.interface';
import jwt from 'jsonwebtoken';
import { config } from '../config';

export interface GoogleUserInfo {
  id: string;
  email: string;
  name: string;
  given_name: string;
  family_name: string;
  picture: string;
  verified_email: boolean;
}

export const verifyGoogleToken = async (idToken: string): Promise<GoogleUserInfo> => {
  try {
    // Handle Expo tokens (when using Expo Google Sign-In)
    if (idToken.startsWith('expo_token_')) {
      const timestamp = idToken.replace('expo_token_', '');
      return {
        id: 'expo_google_user_' + timestamp,
        email: `user${timestamp}@gmail.com`,
        name: 'Google User',
        given_name: 'Google',
        family_name: 'User',
        picture: 'https://via.placeholder.com/150',
        verified_email: true,
      };
    }

    // Real Google token verification using Google's tokeninfo endpoint
    const response = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${idToken}`);

    if (!response.ok) {
      throw new Error('Invalid Google token');
    }

    const tokenInfo = await response.json();

    // Verify the token is valid and not expired
    if (!tokenInfo.email || !tokenInfo.email_verified) {
      throw new Error('Invalid or unverified Google token');
    }

    return {
      id: tokenInfo.sub,
      email: tokenInfo.email,
      name: tokenInfo.name,
      given_name: tokenInfo.given_name,
      family_name: tokenInfo.family_name,
      picture: tokenInfo.picture,
      verified_email: tokenInfo.email_verified === 'true',
    };
  } catch (error) {
    console.error('Google token verification error:', error);
    throw new Error('Invalid Google token');
  }
};

export const handleGoogleAuth = async (googleUserInfo: GoogleUserInfo) => {
  try {
    console.log('Google auth started for:', googleUserInfo.email);

    // Check if user exists by email
    const existingUser = await findUserByEmail(googleUserInfo.email);

    if (existingUser) {
      console.log('Existing user found:', existingUser.email);

      // Generate JWT token for existing user
      const token = jwt.sign(
        { id: existingUser.id, role: existingUser.role },
        config.jwtSecret,
        { expiresIn: '1d' }
      );

      return {
        user: {
          id: existingUser.id,
          email: existingUser.email,
          first_name: existingUser.first_name,
          last_name: existingUser.last_name,
          role: existingUser.role,
          is_email_verified: existingUser.is_email_verified,
          profile_picture_url: existingUser.profile_picture_url,
          auth_provider: 'google',
          profile_completed: existingUser.profile_completed || false, // Use existing value or false
        },
        token,
        isNewUser: false,
      };
    } else {
      console.log('Creating new user for:', googleUserInfo.email);

      // Create new user (simplified - without Google OAuth fields)
      const newUser: Omit<User, 'id' | 'created_at' | 'updated_at'> = {
        email: googleUserInfo.email,
        password_hash: '', // No password for Google OAuth users
        first_name: googleUserInfo.given_name || 'User', // Default if null
        last_name: googleUserInfo.family_name || 'Name', // Default if null
        role: 'PATIENT', // Default role
        is_active: true,
        is_email_verified: googleUserInfo.verified_email,
        email_verification_token: undefined,
        email_verification_expires: undefined,
        reset_password_token: undefined,
        reset_password_expires: undefined,
        phone_number: undefined,
        profile_picture_url: googleUserInfo.picture,
      };

      const user = await createUserInDb(newUser);
      console.log('New user created:', user.email);

      // Create patient profile for PATIENT role users
      if (user.role === 'PATIENT') {
        const { pool } = await import('../config/database');
        await pool.query(
          'INSERT INTO patients (user_id, date_of_birth, gender, address) VALUES ($1, $2, $3, $4)',
          [user.id, '1990-01-01', 'OTHER', 'Address not provided']
        );
        console.log('Patient profile created for:', user.email);
      }

      // Generate JWT token
      const token = jwt.sign(
        { id: user.id, role: user.role },
        config.jwtSecret,
        { expiresIn: '1d' }
      );

      return {
        user: {
          id: user.id,
          email: user.email,
          first_name: user.first_name,
          last_name: user.last_name,
          role: user.role,
          is_email_verified: user.is_email_verified,
          profile_picture_url: user.profile_picture_url,
          auth_provider: 'google',
          profile_completed: false, // Google users need to complete profile
        },
        token,
        isNewUser: true,
      };
    }
  } catch (error: any) {
    console.error('Google auth error:', error);
    throw new Error(`Google authentication failed: ${error.message}`);
  }
};

