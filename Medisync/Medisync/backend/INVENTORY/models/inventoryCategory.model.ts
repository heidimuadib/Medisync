import { pool } from '../../src/config/database.js';

export interface InventoryCategory {
  id: string;
  name: string;
  description?: string;
  parent_id?: string;
  created_at: Date;
  updated_at: Date;
}

export const createCategory = async (name: string, description?: string, parent_id?: string): Promise<InventoryCategory> => {
  const { rows } = await pool.query(
    'INSERT INTO inventory_categories (name, description, parent_id) VALUES ($1, $2, $3) RETURNING *',
    [name, description, parent_id || null]
  );
  return rows[0];
};

export const listCategories = async (): Promise<InventoryCategory[]> => {
  const { rows } = await pool.query('SELECT * FROM inventory_categories WHERE parent_id IS NULL ORDER BY name ASC');
  return rows;
};

export const listSubcategories = async (parent_id?: string): Promise<InventoryCategory[]> => {
  const { rows } = await pool.query(
    'SELECT * FROM inventory_categories WHERE parent_id IS NOT NULL AND ($1::uuid IS NULL OR parent_id = $1) ORDER BY name ASC',
    [parent_id || null]
  );
  return rows;
};

export const updateCategory = async (id: string, updates: Partial<Omit<InventoryCategory, 'id' | 'created_at' | 'updated_at'>>): Promise<InventoryCategory | null> => {
  const setClauses: string[] = [];
  const values: any[] = [];
  let paramIndex = 1;
  for (const [key, value] of Object.entries(updates)) {
    if (value !== undefined && value !== null) {
      setClauses.push(`${key} = $${paramIndex}`);
      values.push(value);
      paramIndex++;
    }
  }
  if (setClauses.length === 0) return null;
  values.push(id);
  const query = `UPDATE inventory_categories SET ${setClauses.join(', ')}, updated_at = NOW() WHERE id = $${paramIndex} RETURNING *`;
  const { rows } = await pool.query(query, values);
  return rows[0] || null;
};

export const deleteCategory = async (id: string): Promise<void> => {
  await pool.query('DELETE FROM inventory_categories WHERE id = $1', [id]);
};
