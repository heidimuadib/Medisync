import { pool } from '../../../config/database.js';
import type { User } from './user.interface.js';

export const findUserByEmail = async (email: string): Promise<User | null> => {
  const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
  return rows[0] || null;
};

export const findUserById = async (id: string): Promise<User | null> => {
  const { rows } = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
  return rows[0] || null;
};

export const createUser = async (user: Omit<User, 'id' | 'created_at' | 'updated_at'>): Promise<User> => {
  const { 
    email, password_hash, role,
    profile_picture_url, is_active, is_email_verified,
    email_verification_token, email_verification_expires,
    auth_provider, profile_completed
  } = user;
  
  // Only insert columns that exist in the current database schema
  const { rows } = await pool.query(
    `INSERT INTO users (
      email, password_hash, role,
      profile_picture_url, is_active, is_email_verified,
      email_verification_token, email_verification_expires,
      auth_provider, profile_completed
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
    [email, password_hash, role, profile_picture_url, is_active, is_email_verified, email_verification_token, email_verification_expires, auth_provider, profile_completed]
  );
  return rows[0];
};

export const updateUser = async (id: string, updates: Partial<User>): Promise<User | null> => {
  const setClauses: string[] = [];
  const values: any[] = [];
  let paramIndex = 1;
  for (const [key, value] of Object.entries(updates)) {
    if (value !== undefined && value !== null) { setClauses.push(`${key} = $${paramIndex}`); values.push(value); paramIndex++; }
  }
  if (setClauses.length === 0) { return null; }
  values.push(id);
  const query = `UPDATE users SET ${setClauses.join(', ')} WHERE id = $${paramIndex} RETURNING *`;
  const { rows } = await pool.query(query, values);
  return rows[0] || null;
};

export const findUserByResetToken = async (token: string): Promise<User | null> => {
  const { rows } = await pool.query('SELECT * FROM users WHERE reset_password_token = $1 AND reset_password_expires > NOW()', [token]);
  return rows[0] || null;
};

export const findUserByVerificationToken = async (token: string): Promise<User | null> => {
  const { rows } = await pool.query('SELECT * FROM users WHERE email_verification_token = $1 AND email_verification_expires > NOW()', [token]);
  return rows[0] || null;
};

export const findUserByEmailAndVerificationToken = async (email: string, token: string): Promise<User | null> => {
  const { rows } = await pool.query('SELECT * FROM users WHERE email = $1 AND email_verification_token = $2 AND email_verification_expires > NOW()', [email, token]);
  return rows[0] || null;
};

export const verifyUserEmail = async (id: string): Promise<User | null> => {
  const { rows } = await pool.query(
    `UPDATE users SET 
     is_email_verified = true, 
     email_verification_token = NULL, 
     email_verification_expires = NULL, 
     updated_at = NOW() 
     WHERE id = $1 RETURNING *`,
    [id]
  );
  return rows[0] || null;
};

export const findUserByGoogleId = async (googleId: string): Promise<User | null> => {
  const { rows } = await pool.query('SELECT * FROM users WHERE google_id = $1', [googleId]);
  return rows[0] || null;
};

export const updateUserProfile = async (id: string, profileData: {
  first_name?: string;
  middle_name?: string;
  last_name?: string;
  phone_number?: string;
  date_of_birth?: string;
  gender?: string;
  address?: string;
  profile_completed?: boolean;
}): Promise<User | null> => {
  const { profile_completed } = profileData;
  
  // Update user table (only profile_completed field)
  const userUpdates: any = {};
  if (profile_completed !== undefined) userUpdates.profile_completed = profile_completed;
  
  if (Object.keys(userUpdates).length > 0) {
    await updateUser(id, userUpdates);
  }
  
  // Update patient table with personal information
  // Only update fields that are currently NULL (preserve existing staff-entered data)
  const { first_name, middle_name, last_name, phone_number, date_of_birth, gender, address } = profileData;
  
  // First, check what's currently in the database
  const currentPatient = await pool.query('SELECT first_name, last_name, phone_number, address FROM patients WHERE user_id = $1', [id]);
  console.log('🔍 Current patient data in DB:', currentPatient.rows[0]);
  
  // Build dynamic query to only update NULL fields
  const updates = [];
  const values = [];
  let paramCount = 0;
  
  if (first_name) {
    updates.push(`first_name = CASE WHEN first_name IS NULL OR first_name = 'First Name' OR TRIM(first_name::TEXT) = '' THEN $${++paramCount} ELSE first_name END`);
    values.push(first_name);
  }
  if (middle_name) {
    updates.push(`middle_name = CASE WHEN middle_name IS NULL OR TRIM(middle_name::TEXT) = '' THEN $${++paramCount} ELSE middle_name END`);
    values.push(middle_name);
  }
  if (last_name) {
    updates.push(`last_name = CASE WHEN last_name IS NULL OR last_name = 'Last Name' OR TRIM(last_name::TEXT) = '' THEN $${++paramCount} ELSE last_name END`);
    values.push(last_name);
  }
  if (phone_number) {
    updates.push(`phone_number = CASE WHEN phone_number IS NULL OR TRIM(phone_number::TEXT) = '' THEN $${++paramCount} ELSE phone_number END`);
    values.push(phone_number);
  }
  if (date_of_birth) {
    updates.push(`date_of_birth = COALESCE(date_of_birth, $${++paramCount})`);
    values.push(date_of_birth);
  }
  if (gender) {
    updates.push(`gender = CASE WHEN gender IS NULL OR gender::TEXT = 'OTHER' OR TRIM(gender::TEXT) = '' THEN $${++paramCount} ELSE gender END`);
    values.push(gender);
  }
  if (address) {
    updates.push(`address = CASE WHEN address IS NULL OR address = 'Address not provided' OR TRIM(address::TEXT) = '' THEN $${++paramCount} ELSE address END`);
    values.push(address);
  }
  
  if (updates.length > 0) {
    updates.push('updated_at = NOW()');
    values.push(id); // user_id parameter
    
    console.log('🔍 Updating patient with COALESCE:', {
      query: `UPDATE patients SET ${updates.join(', ')} WHERE user_id = $${values.length}`,
      values,
      user_id: id
    });
    
    await pool.query(
      `UPDATE patients SET ${updates.join(', ')} WHERE user_id = $${values.length}`,
      values
    );
  }
  
  return await findUserById(id);
};


