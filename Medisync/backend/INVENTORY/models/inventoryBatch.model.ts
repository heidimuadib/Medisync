import { pool } from '../../config/database';

export interface InventoryBatch {
  id: string;
  product_id: string;
  batch_number: string;
  expiry_date: Date;
  quantity: number;
  created_at: Date;
  updated_at: Date;
}

export const createBatch = async (batch: Omit<InventoryBatch, 'id' | 'created_at' | 'updated_at'>): Promise<InventoryBatch> => {
  const { product_id, batch_number, expiry_date, quantity } = batch;
  const { rows } = await pool.query(
    'INSERT INTO inventory_product_batches (product_id, batch_number, expiry_date, quantity) VALUES ($1, $2, $3, $4) RETURNING *',
    [product_id, batch_number, expiry_date, quantity]
  );
  return rows[0];
};

export const listBatchesByProduct = async (product_id: string): Promise<InventoryBatch[]> => {
  const { rows } = await pool.query('SELECT * FROM inventory_product_batches WHERE product_id = $1 ORDER BY expiry_date ASC', [product_id]);
  return rows;
};

export const updateBatch = async (id: string, updates: Partial<Omit<InventoryBatch, 'id' | 'created_at' | 'updated_at'>>): Promise<InventoryBatch | null> => {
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
  const query = `UPDATE inventory_product_batches SET ${setClauses.join(', ')} WHERE id = $${paramIndex} RETURNING *`;
  const { rows } = await pool.query(query, values);
  return rows[0] || null;
};

export const deleteBatch = async (id: string): Promise<void> => {
  await pool.query('DELETE FROM inventory_product_batches WHERE id = $1', [id]);
};
