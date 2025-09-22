import { Router, Request } from 'express';
import { pool } from '../../src/config/database';
import { protect } from '../../src/api/middleware/auth.middleware';

const router = Router();

router.get('/low-stock', protect, async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM inventory_low_stock ORDER BY qty_on_hand ASC');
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
    const { rows } = await pool.query('SELECT * FROM inventory_total_inventory_value');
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
        p.image_url,
        p.is_active
         FROM inventory_products p
         LEFT JOIN inventory_suppliers s ON p.supplier_id = s.id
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
    const { rows } = await pool.query('SELECT DISTINCT category as name FROM inventory_products WHERE is_active = true ORDER BY category ASC');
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
      'SELECT DISTINCT subcategory as name FROM inventory_products WHERE is_active = true AND ($1::text IS NULL OR category = $1) ORDER BY subcategory ASC',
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
    const { rows } = await pool.query('SELECT * FROM inventory_supplier_list ORDER BY name ASC');
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch suppliers', error: error.message });
  }
});

// GET /api/inventory/products/stats
router.get('/products/stats', protect, async (_req, res) => {
  try {
    const stats = await Promise.all([
      pool.query('SELECT COUNT(*) as total_products FROM inventory_products WHERE is_active = true'),
      pool.query('SELECT COUNT(*) as low_stock_count FROM inventory_low_stock'),
      pool.query('SELECT COUNT(*) as stockout_count FROM inventory_stockout_items'),
      pool.query('SELECT COUNT(*) as expiring_count FROM inventory_expiring_soon')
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





export default router;


