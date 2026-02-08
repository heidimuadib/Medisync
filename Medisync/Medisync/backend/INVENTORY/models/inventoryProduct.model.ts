import { pool } from '../../src/config/database.js';

export interface Product {
  id: string;
  brand_name: string;
  generic_name: string;
  code?: string; // Short code for batch generation (e.g., "AMP" for Amoxicillin)
  category: string;
  subcategory: string;
  supplier_id?: string;
  // qty_on_hand removed - now in inventory_stock_items.quantity_on_hand
  // next_expiry removed - now in inventory_stock_items.next_expiry
  reorder_point: number;
  cost_price: number;
  sell_price: number;
  image_url?: string;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export const createProduct = async (product: Omit<Product, 'id' | 'created_at' | 'updated_at' | 'is_active'> & { is_active?: boolean }): Promise<Product> => {
  const {
    brand_name, generic_name, code, category, subcategory, supplier_id, reorder_point, cost_price, sell_price, image_url, is_active
  } = product;
  const { rows } = await pool.query(
    `INSERT INTO inventory_products (
      brand_name, generic_name, code, category, subcategory, supplier_id, reorder_point, cost_price, sell_price, image_url, is_active
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,COALESCE($11,true)) RETURNING *`,
    [brand_name, generic_name, code || null, category, subcategory, supplier_id, reorder_point, cost_price, sell_price, image_url, is_active]
  );
  return rows[0];
};

export const getProductById = async (id: string): Promise<Product | null> => {
  const { rows } = await pool.query('SELECT * FROM inventory_products WHERE id = $1', [id]);
  return rows[0] || null;
};

export const listProducts = async (): Promise<Product[]> => {
  const { rows } = await pool.query('SELECT * FROM inventory_products WHERE is_active = true ORDER BY brand_name ASC');
  return rows;
};

export const updateProduct = async (id: string, updates: Partial<Product>): Promise<Product | null> => {
  const setClauses = [];
  const values = [];
  let paramIndex = 1;
  // Filter out qty_on_hand and next_expiry if present (removed from table)
  const filteredUpdates = { ...updates };
  delete (filteredUpdates as any).qty_on_hand;
  delete (filteredUpdates as any).next_expiry;
  for (const [key, value] of Object.entries(filteredUpdates)) {
    if (value !== undefined) {
      setClauses.push(`${key} = $${paramIndex}`);
      values.push(value);
      paramIndex++;
    }
  }
  if (setClauses.length === 0) return null;
  values.push(id);
  const query = `UPDATE inventory_products SET ${setClauses.join(', ')}, updated_at = NOW() WHERE id = $${paramIndex} RETURNING *`;
  const { rows } = await pool.query(query, values);
  return rows[0] || null;
};

export const deleteProduct = async (id: string): Promise<void> => {
  await pool.query('UPDATE inventory_products SET is_active = false, updated_at = NOW() WHERE id = $1', [id]);
};
