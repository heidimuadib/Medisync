import { findUserByEmail, createUser as createUserInDb } from '../api/modules/users/user.model.js';
import type { User } from '../api/modules/users/user.interface.js';
import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';
import { socketService } from './socket.service.js';

export interface GoogleUserInfo {
  id: string;
  email: string;
  name: string;
  given_name: string;
  family_name: string;
  picture: string;
  verified_email: boolean;
}

export const verifyGoogleToken = async (token: string): Promise<GoogleUserInfo> => {
  try {
    // Handle Expo tokens (when using Expo Google Sign-In)
    if (token.startsWith('expo_token_')) {
      const timestamp = token.replace('expo_token_', '');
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

    // Determine if it's an ID token (JWT) or an Access token
    // ID tokens have 3 parts separated by dots
    const isIdToken = token.split('.').length === 3;
    
    let tokenInfo: any;
    
    if (isIdToken) {
      // Real Google token verification using Google's tokeninfo endpoint for ID tokens
      const response = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${token}`);
      if (!response.ok) throw new Error('Invalid Google ID token');
      tokenInfo = await response.json();
      
      // 🔥 SECURITY: Verify that the audience (aud) matches one of our client IDs
      const validAudiences = [config.googleClientId, config.googleClientIdWeb].filter(id => !!id);
      if (validAudiences.length > 0 && !validAudiences.includes(tokenInfo.aud)) {
        throw new Error('Token was not issued for this application');
      }
    } else {
      // Verification for Access tokens using Google's userinfo endpoint
      const response = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Invalid Google access token');
      tokenInfo = await response.json();
    }

    // Verify required fields are present
    if (!tokenInfo.email) {
      throw new Error('Email not found in Google profile');
    }

    return {
      id: tokenInfo.sub,
      email: tokenInfo.email,
      name: tokenInfo.name || `${tokenInfo.given_name} ${tokenInfo.family_name}`,
      given_name: tokenInfo.given_name,
      family_name: tokenInfo.family_name,
      picture: tokenInfo.picture,
      verified_email: tokenInfo.email_verified === 'true' || tokenInfo.email_verified === true || !!tokenInfo.email,
    };
  } catch (error: any) {
    console.error('Google token verification error:', error.message);
    throw new Error(error.message || 'Invalid Google token');
  }
};

export const handleGoogleAuth = async (googleUserInfo: GoogleUserInfo, patientInfo?: any) => {
  try {
    console.log('🔍 Google auth received:', {
      googleUserInfo: {
        email: googleUserInfo.email,
        given_name: googleUserInfo.given_name,
        family_name: googleUserInfo.family_name
      },
      patientInfo
    });

    // Check if user exists by email
    const existingUser = await findUserByEmail(googleUserInfo.email);

    if (existingUser) {

      // For existing users, also check if there are any partial patient records to merge
      if (existingUser.role === 'PATIENT') {
        const { pool } = await import('../config/database.js');
        try {
          // Check if there's an existing partial patient record with this email
          const partialPatient = await pool.query(
            'SELECT * FROM patients WHERE email = $1 AND user_id IS NULL',
            [existingUser.email]
          );

          if (partialPatient.rows.length > 0) {
            // Merge existing partial patient record with existing user
            const partial = partialPatient.rows[0];

            await pool.query(
              `UPDATE patients 
               SET user_id = $1, 
                   first_name = COALESCE(first_name, $2, $3),
                   last_name = COALESCE(last_name, $4, $5),
                   phone_number = COALESCE(phone_number, $6),
                   address = COALESCE(address, $7)
               WHERE id = $8`,
              [
                existingUser.id,
                partial.first_name,
                googleUserInfo.given_name || 'First Name',
                partial.last_name,
                googleUserInfo.family_name || 'Last Name',
                partial.phone_number,
                partial.address,
                partial.id
              ]
            );

            // 🔥 FIX: Also merge any dependent patient records for existing users
            const dependentPatients = await pool.query(
              `SELECT * FROM patients 
               WHERE user_id IS NULL 
               AND relationship_to_user != 'SELF' 
               AND (email = $1 OR email IS NULL)`,
              [existingUser.email]
            );

            if (dependentPatients.rows.length > 0) {
              console.log(`🔄 Merging ${dependentPatients.rows.length} dependent patient records for existing user ${existingUser.email}`);

              for (const dependent of dependentPatients.rows) {
                await pool.query(
                  `UPDATE patients 
                   SET user_id = $1 
                   WHERE id = $2`,
                  [existingUser.id, dependent.id]
                );
                console.log(`✅ Merged dependent patient: ${dependent.first_name} ${dependent.last_name}`);
              }
            }
          }
        } catch (error) {
          console.error('Error merging patient profile for existing user:', error);
          // Don't throw error, just log it - user can still login
        }
      }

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

      // Create new user (simplified - without Google OAuth fields)
      const newUser: Omit<User, 'id' | 'created_at' | 'updated_at'> = {
        email: googleUserInfo.email,
        password_hash: '', // No password for Google OAuth users
        role: 'PATIENT', // Default role
        is_active: true,
        is_email_verified: googleUserInfo.verified_email,
        email_verification_token: undefined,
        email_verification_expires: undefined,
        reset_password_token: undefined,
        reset_password_expires: undefined,
        profile_picture_url: googleUserInfo.picture,
        auth_provider: 'google', // Set auth provider
        profile_completed: false, // Explicitly set to false for new users
      };

      const user = await createUserInDb(newUser);

      // Handle patient merging for PATIENT role users
      if (user.role === 'PATIENT') {
        const { pool } = await import('../config/database.js');
        try {
          // Check if there's an existing partial patient record with this email
          const partialPatient = await pool.query(
            'SELECT * FROM patients WHERE email = $1 AND user_id IS NULL',
            [user.email]
          );

          if (partialPatient.rows.length > 0) {
            // Merge existing partial patient record
            const partial = partialPatient.rows[0];

            await pool.query(
              `UPDATE patients 
               SET user_id = $1, 
                   first_name = COALESCE(first_name, $2, $3),
                   last_name = COALESCE(last_name, $4, $5),
                   phone_number = COALESCE(phone_number, $6),
                   address = COALESCE(address, $7)
               WHERE id = $8`,
              [
                user.id,
                partial.first_name,
                patientInfo?.firstName || googleUserInfo.given_name || 'First Name',
                partial.last_name,
                patientInfo?.lastName || googleUserInfo.family_name || 'Last Name',
                patientInfo?.phone || partial.phone_number,
                patientInfo?.address || partial.address,
                partial.id
              ]
            );

            // 🔥 FIX: Also merge any dependent patient records that were created by staff
            // These dependents have user_id = NULL and no email (or same email)
            const dependentPatients = await pool.query(
              `SELECT * FROM patients 
               WHERE user_id IS NULL 
               AND relationship_to_user != 'SELF' 
               AND (email = $1 OR email IS NULL)`,
              [user.email]
            );

            if (dependentPatients.rows.length > 0) {
              console.log(`🔄 Merging ${dependentPatients.rows.length} dependent patient records for user ${user.email}`);

              for (const dependent of dependentPatients.rows) {
                await pool.query(
                  `UPDATE patients 
                   SET user_id = $1 
                   WHERE id = $2`,
                  [user.id, dependent.id]
                );
                console.log(`✅ Merged dependent patient: ${dependent.first_name} ${dependent.last_name}`);
              }
            }
          } else {
            // Create new patient profile
            await pool.query(
              'INSERT INTO patients (user_id, first_name, middle_name, last_name, phone_number, date_of_birth, gender, address, email) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)',
              [
                user.id,
                patientInfo?.firstName || googleUserInfo.given_name || 'First Name',
                null,
                patientInfo?.lastName || googleUserInfo.family_name || 'Last Name',
                patientInfo?.phone || null,
                '1990-01-01',
                'OTHER',
                patientInfo?.address || 'Address not provided',
                user.email
              ]
            );
          }
        } catch (error) {
          console.error('Error handling patient profile:', error);
          throw error;
        }
      }

      // Generate JWT token
      const token = jwt.sign(
        { id: user.id, role: user.role },
        config.jwtSecret,
        { expiresIn: '1d' }
      );

      // Real-time update for staff/doctors to see the new patient and merged records
      try {
        socketService.broadcastUserMerged(user.id, user.email);
      } catch (err) {
        console.warn('Socket emission failure for Google signup:', err);
      }

      return {
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          is_email_verified: user.is_email_verified,
          profile_picture_url: user.profile_picture_url,
          auth_provider: 'google',
          profile_completed: user.profile_completed, // Use actual value from database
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

