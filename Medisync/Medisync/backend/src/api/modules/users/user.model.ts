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
  if (profile_completed !== undefined) {
    await updateUser(id, { profile_completed });
  }

  // Get user role first
  const user = await findUserById(id);
  if (!user) return null;

  const { first_name, middle_name, last_name, phone_number, date_of_birth, gender, address } = profileData;
  const { pool } = await import('../../../config/database.js');

  // Determine which table to update based on role
  let tableName = 'patients';
  if (user.role === 'DOCTOR') tableName = 'doctors';
  else if (user.role === 'STAFF') tableName = 'staff';

  // Build dynamic update query
  const updates = [];
  const values = [];
  let paramCount = 0;

  // Function to add update clause based on role logic
  const addUpdate = (column: string, value: any, fallbackValues: string[] = []) => {
    if (value === undefined) return;
    
    // For Patients, we use the "only if NULL/empty" logic to preserve staff-entered data
    // For Doctors and Staff, we allow direct updates
    if (user.role === 'PATIENT') {
      const fallbacks = fallbackValues.map(v => `'${v}'`).join(', ');
      const check = fallbackValues.length > 0 
        ? `OR ${column} IN (${fallbacks})` 
        : '';
      updates.push(`${column} = CASE WHEN ${column} IS NULL OR TRIM(${column}::TEXT) = '' ${check} THEN $${++paramCount} ELSE ${column} END`);
    } else {
      updates.push(`${column} = $${++paramCount}`);
    }
    values.push(value);
  };

  addUpdate('first_name', first_name, ['First Name']);
  addUpdate('middle_name', middle_name);
  addUpdate('last_name', last_name, ['Last Name']);
  addUpdate('phone_number', phone_number);
  
  if (date_of_birth) {
    if (user.role === 'PATIENT') {
      updates.push(`date_of_birth = COALESCE(date_of_birth, $${++paramCount})`);
    } else {
      updates.push(`date_of_birth = $${++paramCount}`);
    }
    values.push(date_of_birth);
  }

  if (gender) {
    if (user.role === 'PATIENT') {
      updates.push(`gender = CASE WHEN gender IS NULL OR gender::TEXT = 'OTHER' OR TRIM(gender::TEXT) = '' THEN $${++paramCount} ELSE gender END`);
    } else {
      updates.push(`gender = $${++paramCount}`);
    }
    values.push(gender);
  }

  addUpdate('address', address, ['Address not provided']);

  if (updates.length > 0) {
    updates.push('updated_at = NOW()');
    values.push(id);
    const query = `UPDATE ${tableName} SET ${updates.join(', ')} WHERE user_id = $${++paramCount}`;
    await pool.query(query, values);
  }

  return user;
};


