import { pool } from '../../config/database';
import { User } from '../interfaces/user.interface'; // This interface will be created later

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
    email, 
    password_hash, 
    first_name, 
    last_name, 
    role, 
    phone_number,
    profile_picture_url,
    is_active,
    is_email_verified,
    email_verification_token,
    email_verification_expires
  } = user;
  
  const { rows } = await pool.query(
    `INSERT INTO users (
      email, password_hash, first_name, last_name, role, phone_number, 
      profile_picture_url, is_active, is_email_verified, 
      email_verification_token, email_verification_expires
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING *`,
    [
      email, password_hash, first_name, last_name, role, phone_number,
      profile_picture_url, is_active, is_email_verified,
      email_verification_token, email_verification_expires
    ]
  );
  return rows[0];
};

export const updateUser = async (id: string, updates: Partial<User>): Promise<User | null> => {
  const setClauses: string[] = [];
  const values: any[] = [];
  let paramIndex = 1;

  // Filter out undefined values and build the query safely
  for (const [key, value] of Object.entries(updates)) {
    if (value !== undefined && value !== null) {
      setClauses.push(`${key} = $${paramIndex}`);
      values.push(value);
      paramIndex++;
    }
  }

  if (setClauses.length === 0) {
    return null; // No updates to perform
  }

  values.push(id); // Add id for the WHERE clause
  const query = `UPDATE users SET ${setClauses.join(', ')} WHERE id = $${paramIndex} RETURNING *`;
  
  try {
    const { rows } = await pool.query(query, values);
    return rows[0] || null;
  } catch (error) {
    console.error('Error updating user:', error);
    throw new Error('Failed to update user');
  }
};

export const findUserByResetToken = async (token: string): Promise<User | null> => {
  const { rows } = await pool.query(
    'SELECT * FROM users WHERE reset_password_token = $1 AND reset_password_expires > NOW()',
    [token]
  );
  return rows[0] || null;
};

export const findUserByVerificationToken = async (token: string): Promise<User | null> => {
  const { rows } = await pool.query(
    'SELECT * FROM users WHERE email_verification_token = $1 AND email_verification_expires > NOW()',
    [token]
  );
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
