import { pool } from '../../src/config/database.js';

export interface InventoryBatch {
  id: string;
  product_id: string;
  batch_no: string;
  expiry_date: Date;
  quantity: number;
  receive_stock_id: string;
  cost_price: number;
  subtotal: number;
  created_at?: Date;
}

// List batches by product from inventory_receive_stock_items
export const listBatchesByProduct = async (product_id: string): Promise<InventoryBatch[]> => {
  const { rows } = await pool.query(
    `SELECT 
      i.id,
      i.product_id,
      i.batch_no,
      i.expiry_date,
      i.quantity,
      i.receive_stock_id,
      i.cost_price,
      i.subtotal,
      rs.created_at
    FROM inventory_receive_stock_items i
    JOIN inventory_receive_stocks rs ON i.receive_stock_id = rs.id
    WHERE i.product_id = $1 AND i.quantity > 0
    ORDER BY i.expiry_date ASC`,
    [product_id]
  );
  return rows;
};

// Get batch details by receive_stock_item id
export const getBatchById = async (id: string): Promise<InventoryBatch | null> => {
  const { rows } = await pool.query(
    `SELECT 
      i.id,
      i.product_id,
      i.batch_no,
      i.expiry_date,
      i.quantity,
      i.receive_stock_id,
      i.cost_price,
      i.subtotal,
      rs.created_at
    FROM inventory_receive_stock_items i
    JOIN inventory_receive_stocks rs ON i.receive_stock_id = rs.id
    WHERE i.id = $1`,
    [id]
  );
  return rows[0] || null;
};

// Note: Batch creation/deletion/update is now handled through inventory_receive_stock_items
// which are part of receiving transactions. Use receive stock endpoints instead.
