import { pool } from '../../config/database';

export interface InventoryProduct {
  id: string;
  product_name: string;
  generic_name?: string;
  description?: string;
  category_id?: string;
  supplier_id?: string;
  cost_price: number;
  selling_price: number;
  reorder_point: number;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export const createProduct = async (product: Omit<InventoryProduct, 'id' | 'created_at' | 'updated_at' | 'is_active'> & { is_active?: boolean }): Promise<InventoryProduct> => {
  const {
    product_name, generic_name, description, category_id, supplier_id, cost_price, selling_price, reorder_point, is_active
  } = product;
  const { rows } = await pool.query(
    `INSERT INTO inventory_products (
      product_name, generic_name, description, category_id, supplier_id, cost_price, selling_price, reorder_point, is_active
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,COALESCE($9,true)) RETURNING *`,
    [product_name, generic_name, description, category_id, supplier_id, cost_price, selling_price, reorder_point, is_active]
  );
  return rows[0];
};

export const getProductById = async (id: string): Promise<InventoryProduct | null> => {
  const { rows } = await pool.query('SELECT * FROM inventory_products WHERE id = $1', [id]);
  return rows[0] || null;
};

export const listProducts = async (): Promise<InventoryProduct[]> => {
  const { rows } = await pool.query('SELECT * FROM inventory_products WHERE is_active = true ORDER BY product_name ASC');
  return rows;
};

export const updateProduct = async (id: string, updates: Partial<InventoryProduct>): Promise<InventoryProduct | null> => {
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
  const query = `UPDATE inventory_products SET ${setClauses.join(', ')} WHERE id = $${paramIndex} RETURNING *`;
  const { rows } = await pool.query(query, values);
  return rows[0] || null;
};

export const deleteProduct = async (id: string): Promise<void> => {
  await pool.query('UPDATE inventory_products SET is_active = false WHERE id = $1', [id]);
};
