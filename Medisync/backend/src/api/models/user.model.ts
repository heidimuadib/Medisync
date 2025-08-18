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
