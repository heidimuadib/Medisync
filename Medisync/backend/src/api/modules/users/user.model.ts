import { pool } from '../../../config/database';
import type { User } from './user.interface';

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
    email_verification_token, email_verification_expires
  } = user;
  
  // Only insert columns that exist in the current database schema
  const { rows } = await pool.query(
    `INSERT INTO users (
      email, password_hash, role,
      profile_picture_url, is_active, is_email_verified,
      email_verification_token, email_verification_expires
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
    [email, password_hash, role, profile_picture_url, is_active, is_email_verified, email_verification_token, email_verification_expires]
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
  
  // Update patient table with all personal information
  const { first_name, middle_name, last_name, phone_number, date_of_birth, gender, address } = profileData;
  if (first_name || middle_name || last_name || phone_number || date_of_birth || gender || address) {
    await pool.query(
      `UPDATE patients SET 
       first_name = COALESCE($1, first_name),
       middle_name = COALESCE($2, middle_name),
       last_name = COALESCE($3, last_name),
       phone_number = COALESCE($4, phone_number),
       date_of_birth = COALESCE($5, date_of_birth),
       gender = COALESCE($6, gender),
       address = COALESCE($7, address),
       updated_at = NOW()
       WHERE user_id = $8`,
      [first_name, middle_name, last_name, phone_number, date_of_birth, gender, address, id]
    );
  }
  
  return await findUserById(id);
};


