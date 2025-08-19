import { pool } from '../../config/database';
import { User } from '../interfaces/user.interface'; // This interface will be created later

export const findUserByEmail = async (email: string): Promise<User | null> => {
  const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
  return rows[0] || null;
};

export const createUser = async (user: Omit<User, 'id' | 'created_at' | 'updated_at'>): Promise<User> => {
  const { email, password_hash, first_name, last_name, role } = user;
  const { rows } = await pool.query(
    'INSERT INTO users (email, password_hash, first_name, last_name, role) VALUES ($1, $2, $3, $4, $5) RETURNING *',
    [email, password_hash, first_name, last_name, role]
  );
  return rows[0];
};

export const updateUser = async (id: string, updates: Partial<User>): Promise<User | null> => {
  const setClauses: string[] = [];
  const values: any[] = [];
  let paramIndex = 1;

  for (const key in updates) {
    if (updates.hasOwnProperty(key)) {
      setClauses.push(`${key} = ${paramIndex}`);
      values.push((updates as any)[key]);
      paramIndex++;
    }
  }

  if (setClauses.length === 0) {
    return findUserByEmail((updates as any).email); // No updates, return current user
  }

  values.push(id); // Add id for WHERE clause
  const query = `UPDATE users SET ${setClauses.join(', ')} WHERE id = ${paramIndex} RETURNING *`;
  const { rows } = await pool.query(query, values);
  return rows[0] || null;
};

export const findUserByResetToken = async (token: string): Promise<User | null> => {
  const { rows } = await pool.query(
    'SELECT * FROM users WHERE reset_password_token = $1 AND reset_password_expires > NOW()',
    [token]
  );
  return rows[0] || null;
};
