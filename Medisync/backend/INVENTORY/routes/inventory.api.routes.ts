import { Router, Request } from 'express';
import { pool } from '../../src/config/database';
import { protect } from '../../src/api/middleware/auth.middleware';

const router = Router();

router.get('/low-stock', protect, async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM low_stock ORDER BY qty_on_hand ASC');
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch low stock items', error: error.message });
  }
});

router.get('/expiring-soon', protect, async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM expiring_soon');
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch expiring items', error: error.message });
  }
});

router.get('/total-value', protect, async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM total_inventory_value');
    const total = rows[0]?.total_value ?? 0;
    res.json({ total_value: Number(total) });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch total inventory value', error: error.message });
  }
});

router.get('/stockout', protect, async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM stockout_items');
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch stockout items', error: error.message });
  }
});

router.get('/category-breakdown', protect, async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM category_value_breakdown');
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch category breakdown', error: error.message });
  }
});

router.get('/total-units', protect, async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM total_units_on_hand');
    res.json(rows[0] || { total_units: 0 });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch total units', error: error.message });
  }
});

router.get('/products', protect, async (req, res) => {
  try {
    const { category, subcategory, search } = req.query as { 
      category?: string; 
      subcategory?: string; 
      search?: string; 
    };
    
    let query = `
      SELECT 
        p.id, 
        p.brand_name, 
        p.generic_name, 
        p.category, 
        p.subcategory, 
        s.name AS supplier,
        p.qty_on_hand, 
        p.sell_price, 
        p.cost_price, 
        p.reorder_point, 
        p.next_expiry,
        p.is_active
      FROM products p
      LEFT JOIN suppliers s ON p.supplier_id = s.id
      WHERE p.is_active = true
    `;
    
    const params: any[] = [];
    let paramCount = 1;
    
    // Add category filter
    if (category) {
      query += ` AND p.category = $${paramCount}`;
      params.push(category);
      paramCount++;
    }
    
    // Add subcategory filter
    if (subcategory) {
      query += ` AND p.subcategory = $${paramCount}`;
      params.push(subcategory);
      paramCount++;
    }
    
    // Add search filter
    if (search) {
      query += ` AND (
        p.brand_name ILIKE $${paramCount} OR 
        p.generic_name ILIKE $${paramCount} OR 
        p.category ILIKE $${paramCount} OR 
        p.subcategory ILIKE $${paramCount}
      )`;
      params.push(`%${search}%`);
      paramCount++;
    }
    
    query += ` ORDER BY p.brand_name ASC`;
    
    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch products', error: error.message });
  }
});

// GET /api/inventory/categories
router.get('/categories', protect, async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT DISTINCT category as name FROM products WHERE is_active = true ORDER BY category ASC');
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch categories', error: error.message });
  }
});

// GET /api/inventory/subcategories?category=...
router.get('/subcategories', protect, async (req, res) => {
  try {
    const { category } = req.query as { category?: string };
    const { rows } = await pool.query(
      'SELECT DISTINCT subcategory as name FROM products WHERE is_active = true AND ($1::text IS NULL OR category = $1) ORDER BY subcategory ASC',
      [category || null]
    );
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch subcategories', error: error.message });
  }
});

// GET /api/inventory/suppliers
router.get('/suppliers', protect, async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM supplier_list ORDER BY name ASC');
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch suppliers', error: error.message });
  }
});

// GET /api/inventory/products/stats
router.get('/products/stats', protect, async (_req, res) => {
  try {
    const stats = await Promise.all([
      pool.query('SELECT COUNT(*) as total_products FROM products WHERE is_active = true'),
      pool.query('SELECT COUNT(*) as low_stock_count FROM low_stock'),
      pool.query('SELECT COUNT(*) as stockout_count FROM stockout_items'),
      pool.query('SELECT COUNT(*) as expiring_count FROM expiring_soon')
    ]);
    
    res.json({
      total_products: parseInt(stats[0].rows[0].total_products),
      low_stock_count: parseInt(stats[1].rows[0].low_stock_count),
      stockout_count: parseInt(stats[2].rows[0].stockout_count),
      expiring_count: parseInt(stats[3].rows[0].expiring_count)
    });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch product stats', error: error.message });
  }
});

router.post('/products', protect, async (req, res) => {
  const client = await pool.connect();
  try {
    const {
      brand_name, generic_name, category, subcategory, supplier_id, cost_price, sell_price, reorder_point, qty_on_hand
    } = req.body || {};
    await client.query('BEGIN');
    const created = await client.query(
      `INSERT INTO products (
        brand_name, generic_name, category, subcategory, supplier_id, cost_price, sell_price, reorder_point, qty_on_hand
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [brand_name, generic_name, category, subcategory, supplier_id || null, cost_price, sell_price, reorder_point, qty_on_hand || 0]
    );
    const product = created.rows[0];
    if (qty_on_hand && Number(qty_on_hand) > 0) {
      const batch = await client.query(
        'INSERT INTO product_batches (product_id, batch_number, expiry_date, quantity) VALUES ($1,$2,$3,$4) RETURNING id',
        [product.id, `INIT-${Date.now()}`, '2099-12-31', Number(qty_on_hand)]
      );
      await client.query(
        'INSERT INTO stock_movements (product_id, batch_id, movement_type, quantity, reason, performed_by) VALUES ($1,$2,$3,$4,$5,$6)',
        [product.id, batch.rows[0].id, 'RECEIVE', Number(qty_on_hand), 'Initial stock on create', (req as Request & any).user?.id || null]
      );
    }
    await client.query('COMMIT');
    res.status(201).json(product);
  } catch (error: any) {
    await client.query('ROLLBACK');
    res.status(400).json({ message: 'Failed to create product', error: error.message });
  } finally {
    client.release();
  }
});

router.put('/products/:id', protect, async (req, res) => {
  const client = await pool.connect();
  try {
    const id = req.params.id;
    const { qty_on_hand } = req.body || {};
    const updatable = [
      'brand_name','generic_name','category','subcategory','supplier_id','cost_price','sell_price','reorder_point','is_active'
    ];
    const set: string[] = [];
    const values: any[] = [];
    let idx = 1;
    for (const key of updatable) {
      if (req.body[key] !== undefined) {
        set.push(`${key} = $${idx}`);
        values.push(req.body[key]);
        idx++;
      }
    }
    await client.query('BEGIN');
    let updatedRow = null;
    if (set.length > 0) {
      values.push(id);
      const updated = await client.query(
        `UPDATE products SET ${set.join(', ')}, updated_at = NOW() WHERE id = $${idx} RETURNING *`,
        values
      );
      updatedRow = updated.rows[0];
    } else {
      const existing = await client.query('SELECT * FROM products WHERE id = $1', [id]);
      updatedRow = existing.rows[0];
      if (!updatedRow) return res.status(404).json({ message: 'Product not found' });
    }

    if (qty_on_hand !== undefined) {
      // Update the qty_on_hand directly in the products table
      await client.query(
        'UPDATE products SET qty_on_hand = $1, updated_at = NOW() WHERE id = $2',
        [Number(qty_on_hand), id]
      );
      
      // Record the stock movement
      const currentQty = updatedRow?.qty_on_hand || 0;
      const delta = Number(qty_on_hand) - currentQty;
      if (delta !== 0) {
        await client.query(
          'INSERT INTO stock_movements (product_id, movement_type, quantity, reason, performed_by) VALUES ($1,$2,$3,$4,$5)',
          [id, delta > 0 ? 'ADJUST' : 'ADJUST', delta, 'Quantity adjustment', (req as Request & any).user?.id || null]
        );
      }
    }
    await client.query('COMMIT');
    res.json(updatedRow);
  } catch (error: any) {
    await client.query('ROLLBACK');
    res.status(400).json({ message: 'Failed to update product', error: error.message });
  } finally {
    client.release();
  }
});

router.post('/products/:id/receive', protect, async (req, res) => {
  const client = await pool.connect();
  try {
    const id = req.params.id;
    const { quantity, batch_number, expiry_date } = req.body || {};
    await client.query('BEGIN');
    const batch = await client.query(
      'INSERT INTO product_batches (product_id, batch_number, expiry_date, quantity) VALUES ($1,$2,$3,$4) RETURNING *',
      [id, batch_number, expiry_date, quantity]
    );
    await client.query(
      'INSERT INTO stock_movements (product_id, batch_id, movement_type, quantity, reason, performed_by) VALUES ($1,$2,$3,$4,$5,$6)',
      [id, batch.rows[0].id, 'RECEIVE', quantity, 'Manual receive', (req as Request & any).user?.id || null]
    );
    
    // Update the product's qty_on_hand
    await client.query(
      'UPDATE products SET qty_on_hand = qty_on_hand + $1, updated_at = NOW() WHERE id = $2',
      [quantity, id]
    );
    await client.query('COMMIT');
    res.status(201).json(batch.rows[0]);
  } catch (error: any) {
    await pool.query('ROLLBACK');
    res.status(400).json({ message: 'Failed to receive stock', error: error.message });
  } finally {
    client.release();
  }
});

router.post('/products/:id/adjust', protect, async (req, res) => {
  const client = await pool.connect();
  try {
    const id = req.params.id;
    const { new_quantity, reason } = req.body || {};
    await client.query('BEGIN');
    
    // Get current quantity
    const currentRes = await client.query('SELECT qty_on_hand FROM products WHERE id = $1', [id]);
    const currentQty = Number(currentRes.rows[0]?.qty_on_hand || 0);
    const delta = Number(new_quantity) - currentQty;
    
    if (delta === 0) {
      await client.query('COMMIT');
      return res.json({ ok: true, message: 'No change' });
    }
    
    // Update the product quantity
    await client.query(
      'UPDATE products SET qty_on_hand = $1, updated_at = NOW() WHERE id = $2',
      [Number(new_quantity), id]
    );
    
    // Record the stock movement
    await client.query(
      'INSERT INTO stock_movements (product_id, movement_type, quantity, reason, performed_by) VALUES ($1,$2,$3,$4,$5)',
      [id, 'ADJUST', delta, reason || 'Stock adjustment', (req as Request & any).user?.id || null]
    );
    await client.query('COMMIT');
    res.json({ ok: true });
  } catch (error: any) {
    await client.query('ROLLBACK');
    res.status(400).json({ message: 'Failed to adjust stock', error: error.message });
  } finally {
    client.release();
  }
});

// DELETE /api/inventory/products/:id
router.delete('/products/:id', protect, async (req, res) => {
  const client = await pool.connect();
  try {
    const id = req.params.id;
    await client.query('BEGIN');
    
    // Soft delete by setting is_active to false
    const result = await client.query(
      'UPDATE products SET is_active = false, updated_at = NOW() WHERE id = $1 RETURNING *',
      [id]
    );
    
    if (result.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Product not found' });
    }
    
    await client.query('COMMIT');
    res.json({ message: 'Product deleted successfully', product: result.rows[0] });
  } catch (error: any) {
    await client.query('ROLLBACK');
    res.status(500).json({ message: 'Failed to delete product', error: error.message });
  } finally {
    client.release();
  }
});

// GET /api/inventory/products/:id
router.get('/products/:id', protect, async (req, res) => {
  try {
    const id = req.params.id;
    const { rows } = await pool.query(
      `SELECT 
        p.id, 
        p.brand_name, 
        p.generic_name, 
        p.category, 
        p.subcategory, 
        s.name AS supplier,
        p.qty_on_hand, 
        p.sell_price, 
        p.cost_price, 
        p.reorder_point, 
        p.next_expiry,
        p.image_url,
        p.is_active,
        p.created_at,
        p.updated_at
      FROM products p
      LEFT JOIN suppliers s ON p.supplier_id = s.id
      WHERE p.id = $1`,
      [id]
    );
    
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Product not found' });
    }
    
    res.json(rows[0]);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch product', error: error.message });
  }
});

export default router;


