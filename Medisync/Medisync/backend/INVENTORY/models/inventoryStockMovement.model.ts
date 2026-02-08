import { pool } from '../../src/config/database.js';

export type StockMovementType = 'RECEIVE' | 'ADJUST' | 'DISPOSE' | 'SALE' | 'RETURN';

export interface InventoryStockMovement {
  id: string;
  product_id: string;
  batch_id?: string;
  movement_type: StockMovementType;
  quantity: number;
  reason?: string;
  reference?: string;
  performed_by?: string;
  created_at: Date;
}

export const createStockMovement = async (movement: Omit<InventoryStockMovement, 'id' | 'created_at'>): Promise<InventoryStockMovement> => {
  const { product_id, batch_id, movement_type, quantity, reason, reference, performed_by } = movement;
  const { rows } = await pool.query(
    'INSERT INTO inventory_stock_movements (product_id, batch_id, movement_type, quantity, reason, reference, performed_by) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
    [product_id, batch_id, movement_type, quantity, reason, reference, performed_by]
  );
  return rows[0];
};

export const listStockMovementsByProduct = async (product_id: string): Promise<InventoryStockMovement[]> => {
  const { rows } = await pool.query('SELECT * FROM inventory_stock_movements WHERE product_id = $1 ORDER BY created_at DESC', [product_id]);
  return rows;
};

export const listStockMovementsByBatch = async (batch_id: string): Promise<InventoryStockMovement[]> => {
  const { rows } = await pool.query('SELECT * FROM inventory_stock_movements WHERE batch_id = $1 ORDER BY created_at DESC', [batch_id]);
  return rows;
};
