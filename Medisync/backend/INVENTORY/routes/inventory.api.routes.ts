import { Router, Request } from 'express';
import { pool } from '../../src/config/database';
import { protect } from '../../src/api/middleware/auth.middleware';

const router = Router();

router.get('/low-stock', protect, async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM inventory_low_stock ORDER BY quantity_on_hand ASC');
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch low stock items', error: error.message });
  }
});

router.get('/expiring-soon', protect, async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM inventory_expiring_soon');
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch expiring items', error: error.message });
  }
});

router.get('/total-value', protect, async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM inventory_total_value');
    const total = rows[0]?.total_value ?? 0;
    res.json({ total_value: Number(total) });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch total inventory value', error: error.message });
  }
});

router.get('/stockout', protect, async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM inventory_stockout_items');
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch stockout items', error: error.message });
  }
});

router.get('/category-breakdown', protect, async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM inventory_category_value_breakdown');
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch category breakdown', error: error.message });
  }
});

router.get('/total-units', protect, async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM inventory_total_units_on_hand');
    res.json(rows[0] || { total_units: 0 });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch total units', error: error.message });
  }
});

router.get('/products', protect, async (req, res) => {
  try {
    const { category_id, subcategory_id } = req.query as { category_id?: string; subcategory_id?: string };
    if (category_id || subcategory_id) {
      const { rows } = await pool.query(
        `SELECT p.id, p.product_name, p.generic_name, p.description, c.id as category_id, c.name AS category, s.name AS supplier,
                sc.id as subcategory_id, sc.name AS subcategory,
                COALESCE(SUM(b.quantity), 0) AS quantity_on_hand, p.selling_price, p.cost_price, p.reorder_point,
                MIN(CASE WHEN b.quantity > 0 THEN b.expiry_date END) AS next_expiry
         FROM inventory_products p
         LEFT JOIN inventory_categories c ON p.category_id = c.id
         LEFT JOIN inventory_subcategories sc ON p.subcategory_id = sc.id
         LEFT JOIN inventory_suppliers s ON p.supplier_id = s.id
         LEFT JOIN inventory_product_batches b ON p.id = b.product_id
         WHERE p.is_active = true
         AND ($1::uuid IS NULL OR c.id = $1)
         AND ($2::uuid IS NULL OR sc.id = $2)
         GROUP BY p.id, p.product_name, p.generic_name, p.description, c.id, c.name, sc.id, sc.name, s.name, p.selling_price, p.cost_price, p.reorder_point
         ORDER BY p.product_name ASC`,
        [category_id || null, subcategory_id || null]
      );
      return res.json(rows);
    }
    const { rows } = await pool.query('SELECT * FROM inventory_product_list ORDER BY product_name ASC');
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch inventory products', error: error.message });
  }
});

// GET /api/inventory/categories
router.get('/categories', protect, async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT id, name FROM inventory_categories ORDER BY name ASC');
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch categories', error: error.message });
  }
});

// GET /api/inventory/subcategories?category_id=...
router.get('/subcategories', protect, async (req, res) => {
  try {
    const { category_id } = req.query as { category_id?: string };
    const { rows } = await pool.query(
      'SELECT id, name FROM inventory_subcategories WHERE ($1::uuid IS NULL OR category_id = $1) ORDER BY name ASC',
      [category_id || null]
    );
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch subcategories', error: error.message });
  }
});

router.post('/products', protect, async (req, res) => {
  const client = await pool.connect();
  try {
    const {
      product_name, generic_name, description, category_id, subcategory_id, supplier_id, cost_price, selling_price, reorder_point, quantity_on_hand
    } = req.body || {};
    await client.query('BEGIN');
    const created = await client.query(
      `INSERT INTO inventory_products (
        product_name, generic_name, description, category_id, subcategory_id, supplier_id, cost_price, selling_price, reorder_point
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [product_name, generic_name, description, category_id || null, subcategory_id || null, supplier_id || null, cost_price, selling_price, reorder_point]
    );
    const product = created.rows[0];
    if (quantity_on_hand && Number(quantity_on_hand) > 0) {
      const batch = await client.query(
        'INSERT INTO inventory_product_batches (product_id, batch_number, expiry_date, quantity) VALUES ($1,$2,$3,$4) RETURNING id',
        [product.id, `INIT-${Date.now()}`, '2099-12-31', Number(quantity_on_hand)]
      );
      await client.query(
        'INSERT INTO inventory_stock_movements (product_id, batch_id, movement_type, quantity, reason, performed_by) VALUES ($1,$2,$3,$4,$5,$6)',
        [product.id, batch.rows[0].id, 'RECEIVE', Number(quantity_on_hand), 'Initial stock on create', (req as Request & any).user?.id || null]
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
    const { quantity_on_hand } = req.body || {};
    const updatable = [
      'product_name','generic_name','description','category_id','subcategory_id','supplier_id','cost_price','selling_price','reorder_point','is_active'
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
        `UPDATE inventory_products SET ${set.join(', ')}, updated_at = NOW() WHERE id = $${idx} RETURNING *`,
        values
      );
      updatedRow = updated.rows[0];
    } else {
      const existing = await client.query('SELECT * FROM inventory_products WHERE id = $1', [id]);
      updatedRow = existing.rows[0];
      if (!updatedRow) return res.status(404).json({ message: 'Product not found' });
    }

    if (quantity_on_hand !== undefined) {
      // adjust absolute quantity to requested value
      const currentRes = await client.query(
        'SELECT COALESCE(SUM(quantity),0) AS qoh FROM inventory_product_batches WHERE product_id = $1',
        [id]
      );
      const qoh = Number(currentRes.rows[0]?.qoh || 0);
      const target = Number(quantity_on_hand);
      const delta = target - qoh;
      if (delta > 0) {
        const batch = await client.query(
          'INSERT INTO inventory_product_batches (product_id, batch_number, expiry_date, quantity) VALUES ($1,$2,$3,$4) RETURNING id',
          [id, `ADJ-${Date.now()}`, '2099-12-31', delta]
        );
        await client.query(
          'INSERT INTO inventory_stock_movements (product_id, batch_id, movement_type, quantity, reason, performed_by) VALUES ($1,$2,$3,$4,$5,$6)',
          [id, batch.rows[0].id, 'ADJUST', delta, 'Edit quantity increase', (req as Request & any).user?.id || null]
        );
      } else if (delta < 0) {
        let toReduce = Math.abs(delta);
        const batches = await client.query(
          'SELECT id, quantity FROM inventory_product_batches WHERE product_id = $1 AND quantity > 0 ORDER BY expiry_date ASC',
          [id]
        );
        for (const b of batches.rows) {
          if (toReduce <= 0) break;
          const take = Math.min(b.quantity, toReduce);
          await client.query('UPDATE inventory_product_batches SET quantity = quantity - $1 WHERE id = $2', [take, b.id]);
          await client.query(
            'INSERT INTO inventory_stock_movements (product_id, batch_id, movement_type, quantity, reason, performed_by) VALUES ($1,$2,$3,$4,$5,$6)',
            [id, b.id, 'ADJUST', -take, 'Edit quantity decrease', (req as Request & any).user?.id || null]
          );
          toReduce -= take;
        }
        if (toReduce > 0) throw new Error('Insufficient stock to reduce to requested quantity');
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
      'INSERT INTO inventory_product_batches (product_id, batch_number, expiry_date, quantity) VALUES ($1,$2,$3,$4) RETURNING *',
      [id, batch_number, expiry_date, quantity]
    );
    await client.query(
      'INSERT INTO inventory_stock_movements (product_id, batch_id, movement_type, quantity, reason, performed_by) VALUES ($1,$2,$3,$4,$5,$6)',
      [id, batch.rows[0].id, 'RECEIVE', quantity, 'Manual receive', (req as Request & any).user?.id || null]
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
    const currentRes = await client.query(
      'SELECT COALESCE(SUM(quantity),0) AS qoh FROM inventory_product_batches WHERE product_id = $1',
      [id]
    );
    let qoh = Number(currentRes.rows[0]?.qoh || 0);
    const delta = Number(new_quantity) - qoh;
    if (delta === 0) {
      await client.query('COMMIT');
      return res.json({ ok: true, message: 'No change' });
    }
    if (delta > 0) {
      const batch = await client.query(
        'INSERT INTO inventory_product_batches (product_id, batch_number, expiry_date, quantity) VALUES ($1,$2,$3,$4) RETURNING id',
        [id, `ADJ-${Date.now()}`, '2099-12-31', delta]
      );
      await client.query(
        'INSERT INTO inventory_stock_movements (product_id, batch_id, movement_type, quantity, reason, performed_by) VALUES ($1,$2,$3,$4,$5,$6)',
        [id, batch.rows[0].id, 'ADJUST', delta, reason || 'Adjustment increase', (req as Request & any).user?.id || null]
      );
    } else {
      let toReduce = Math.abs(delta);
      const batches = await client.query(
        'SELECT id, quantity FROM inventory_product_batches WHERE product_id = $1 AND quantity > 0 ORDER BY expiry_date ASC',
        [id]
      );
      for (const b of batches.rows) {
        if (toReduce <= 0) break;
        const take = Math.min(b.quantity, toReduce);
        await client.query('UPDATE inventory_product_batches SET quantity = quantity - $1 WHERE id = $2', [take, b.id]);
        await client.query(
          'INSERT INTO inventory_stock_movements (product_id, batch_id, movement_type, quantity, reason, performed_by) VALUES ($1,$2,$3,$4,$5,$6)',
          [id, b.id, 'ADJUST', -take, reason || 'Adjustment decrease', (req as Request & any).user?.id || null]
        );
        toReduce -= take;
      }
      if (toReduce > 0) {
        throw new Error('Insufficient stock to reduce to requested quantity');
      }
    }
    await client.query('COMMIT');
    res.json({ ok: true });
  } catch (error: any) {
    await client.query('ROLLBACK');
    res.status(400).json({ message: 'Failed to adjust stock', error: error.message });
  } finally {
    client.release();
  }
});

export default router;


