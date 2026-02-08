import { pool } from '../../src/config/database.js';

export interface InventorySupplier {
  id: string;
  name: string;
  code?: string; // Short code for batch generation (e.g., "MED")
  contact_person?: string;
  phone_number?: string;
  email?: string;
  address?: string;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export const createSupplier = async (supplier: Omit<InventorySupplier, 'id' | 'created_at' | 'updated_at'>): Promise<InventorySupplier> => {
  const { name, code, contact_person, phone_number, email, address } = supplier;
  const { rows } = await pool.query(
    'INSERT INTO inventory_suppliers (name, code, contact_person, phone_number, email, address) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
    [name, code || null, contact_person, phone_number, email, address]
  );
  return rows[0];
};

export const listSuppliers = async (): Promise<InventorySupplier[]> => {
  const { rows } = await pool.query(
    `SELECT id, name, code, contact_person, phone_number, email, address, is_active, created_at, updated_at 
     FROM inventory_suppliers 
     ORDER BY name ASC`
  );
  return rows;
};

export const getSupplierById = async (id: string): Promise<InventorySupplier | null> => {
  const { rows } = await pool.query('SELECT * FROM inventory_suppliers WHERE id = $1', [id]);
  return rows[0] || null;
};

export const updateSupplier = async (id: string, updates: Partial<Omit<InventorySupplier, 'id' | 'created_at' | 'updated_at'>>): Promise<InventorySupplier | null> => {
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
  const query = `UPDATE inventory_suppliers SET ${setClauses.join(', ')} WHERE id = $${paramIndex} RETURNING *`;
  const { rows } = await pool.query(query, values);
  return rows[0] || null;
};

export const deleteSupplier = async (id: string): Promise<void> => {
  await pool.query('DELETE FROM inventory_suppliers WHERE id = $1', [id]);
};

export const toggleSupplierActive = async (id: string): Promise<InventorySupplier | null> => {
  const { rows } = await pool.query(
    'UPDATE inventory_suppliers SET is_active = NOT COALESCE(is_active, true), updated_at = NOW() WHERE id = $1 RETURNING *',
    [id]
  );
  return rows[0] || null;
};
