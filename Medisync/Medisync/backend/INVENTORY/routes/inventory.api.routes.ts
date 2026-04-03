import { Router, Request } from 'express';
import { pool } from '../../src/config/database.js';
import { protect } from '../../src/api/middleware/auth.middleware.js';
import { socketService } from '../../src/services/socket.service.js';
const router = Router();

router.get('/low-stock', protect, async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM inventory_low_stock ORDER BY qty_on_hand ASC');
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch low stock items', error: error.message });
  }
});

// POST /api/inventory/receive
// Creates a receiving header and multiple receiving items in a single transaction
// GET /api/inventory/receive/:id - Get receive stock details by ID
router.get('/receive/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Get header
    const headerQuery = `
      SELECT 
        rs.*,
        s.name AS supplier_name,
        u.email AS created_by_email
      FROM inventory_receive_stocks rs
      LEFT JOIN inventory_suppliers s ON rs.supplier_id = s.id
      LEFT JOIN users u ON rs.created_by = u.id
      WHERE rs.id = $1
    `;
    const headerResult = await pool.query(headerQuery, [id]);
    
    if (headerResult.rows.length === 0) {
      return res.status(404).json({ message: 'Receiving transaction not found' });
    }
    
    // Get items
    const itemsQuery = `
      SELECT 
        rsi.*,
        p.brand_name,
        p.generic_name,
        p.category,
        p.subcategory
      FROM inventory_receive_stock_items rsi
      INNER JOIN inventory_products p ON rsi.product_id = p.id
      WHERE rsi.receive_stock_id = $1
      ORDER BY rsi.id
    `;
    const itemsResult = await pool.query(itemsQuery, [id]);
    
    res.json({
      receive: headerResult.rows[0],
      items: itemsResult.rows
    });
  } catch (error: any) {
    console.error('Error fetching receive stock details:', error);
    res.status(500).json({ 
      message: 'Failed to fetch receiving transaction details', 
      error: error.message 
    });
  }
});

router.post('/receive', protect, async (req, res) => {
  const client = await pool.connect();
  try {
    const {
      supplier_id,
      reference_no,
      receive_date, // optional, defaults to today
      remarks,
      items,
      create_sub_batches,
    } = req.body as {
      supplier_id?: string;
      reference_no?: string;
      receive_date?: string;
      remarks?: string;
      items: Array<{
        product_id: string;
        batch_no?: string;
        expiry_date?: string;
        quantity: number;
        cost_price: number;
      }>;
      create_sub_batches?: Array<{
        item_index: number;
        create_sub_batch: boolean;
      }>;
    };

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'items is required and must contain at least one line' });
    }

    // Basic validation for each line
    for (const [index, it] of items.entries()) {
      if (!it?.product_id) return res.status(400).json({ message: `items[${index}].product_id is required` });
      if (it?.quantity === undefined || it?.quantity === null || Number(it.quantity) <= 0) {
        return res.status(400).json({ message: `items[${index}].quantity must be > 0` });
      }
      if (it?.cost_price === undefined || it?.cost_price === null) {
        return res.status(400).json({ message: `items[${index}].cost_price is required` });
      }
    }

    await client.query('BEGIN');

    // Validate supplier exists if supplier_id is provided
    if (supplier_id) {
      const supplierCheck = await client.query(
        'SELECT id FROM inventory_suppliers WHERE id = $1',
        [supplier_id]
      );
      if (supplierCheck.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          message: 'Invalid supplier',
          error: `Supplier with ID ${supplier_id} does not exist`,
          detail: 'Please select a valid supplier from the list'
        });
      }
    }

    // Validate user exists before using created_by (to avoid FK constraint violation)
    let createdBy = null;
    if ((req as any).user?.id) {
      const userCheck = await client.query('SELECT id FROM users WHERE id = $1', [(req as any).user.id]);
      if (userCheck.rows.length > 0) {
        createdBy = (req as any).user.id;
      }
    }
    
    const headerRes = await client.query(
      `INSERT INTO inventory_receive_stocks (supplier_id, reference_no, receive_date, remarks, created_by)
       VALUES ($1, $2, COALESCE($3::date, CURRENT_DATE), $4, $5)
       RETURNING *`,
      [supplier_id || null, reference_no || null, receive_date || null, remarks || null, createdBy]
    );
    const receiveId = headerRes.rows[0].id;

    // Insert all items
    const createdItems: any[] = [];
    for (const it of items) {
      // Validate product exists
      if (!it.product_id) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          message: 'Invalid product',
          error: 'Product ID is required for all items'
        });
      }
      
      const productCheck = await client.query(
        'SELECT id FROM inventory_products WHERE id = $1',
        [it.product_id]
      );
      if (productCheck.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          message: 'Invalid product',
          error: `Product with ID ${it.product_id} does not exist`,
          detail: 'Please select a valid product from the list'
        });
      }
      
      // Validate quantity and cost_price
      if (!it.quantity || Number(it.quantity) <= 0) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          message: 'Invalid quantity',
          error: 'Quantity must be greater than 0'
        });
      }
      
      if (!it.cost_price || Number(it.cost_price) < 0) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          message: 'Invalid cost price',
          error: 'Cost price must be 0 or greater'
        });
      }
      
      // Only pass batch_no if it has a value, otherwise let trigger auto-generate
      let batchNo = it.batch_no && it.batch_no.trim() !== '' ? it.batch_no : null;
      
      // If batch_no is provided, validate batch existence and cost_price
      // Collect warnings for cost mismatches (user can choose to create sub-batch)
      const warnings: any[] = [];
      if (batchNo) {
        const existingBatch = await client.query(
          `SELECT id, batch_no, cost_price, quantity_on_hand 
           FROM inventory_stock_items 
           WHERE product_id = $1 AND batch_no = $2`,
          [it.product_id, batchNo]
        );
        
        if (existingBatch.rows.length > 0) {
          const existing = existingBatch.rows[0];
          const existingCost = Number(existing.cost_price);
          const newCost = Number(it.cost_price);
          
          // Check if cost_price differs (with tolerance for floating point)
          if (Math.abs(existingCost - newCost) > 0.01) {
            // Check if user wants to create sub-batch for this item
            // item_index should match the position in the items array (createdItems.length at this point)
            const currentItemIndex = createdItems.length;
            const subBatchDecision = create_sub_batches?.find(
              sb => sb.item_index === currentItemIndex
            );
            
            if (!subBatchDecision) {
              // User hasn't decided yet - collect warning to show modal
              warnings.push({
                item_index: currentItemIndex,
                batch_no: batchNo,
                existing_cost: existingCost,
                new_cost: newCost,
                existing_quantity: existing.quantity_on_hand,
                product_id: it.product_id,
                suggested_sub_batch: `${batchNo}-1`
              });
            } else {
              const flag = subBatchDecision.create_sub_batch;
              const wantsSubBatch = flag === true || String(flag) === 'true';
              if (wantsSubBatch) {
                // User CHECKED the box - generate sub-batch name (e.g., batch-01-1, batch-01-2, etc.)
                console.log('Creating sub-batch for batch:', batchNo, 'item_index:', currentItemIndex, 'subBatchDecision:', JSON.stringify(subBatchDecision));
                let subBatchIndex = 1;
                let newBatchNo = `${batchNo}-${subBatchIndex}`;
              
              // Check if sub-batch already exists, increment until we find available one
              while (true) {
                const subBatchCheck = await client.query(
                  `SELECT id FROM inventory_stock_items 
                   WHERE product_id = $1 AND batch_no = $2`,
                  [it.product_id, newBatchNo]
                );
                
                if (subBatchCheck.rows.length === 0) {
                  // Available sub-batch found
                  batchNo = newBatchNo;
                  break;
                }
                
                subBatchIndex++;
                newBatchNo = `${batchNo}-${subBatchIndex}`;
              }
              
              // Sub-batch name generated, proceed with insert
              } else {
                // User DID NOT CHECK the box (create_sub_batch === false or falsy) - prompt error
                console.log('Rejecting - user did not check box. item_index:', currentItemIndex, 'subBatchDecision:', JSON.stringify(subBatchDecision));
                await client.query('ROLLBACK');
                return res.status(400).json({
                  message: 'Cannot proceed without sub-batch',
                  error: `Batch ${batchNo} exists with cost ₱${existingCost.toFixed(2)}. New cost ₱${newCost.toFixed(2)}. Please check the box to create a sub-batch.`,
                  code: 'BATCH_COST_MISMATCH_REQUIRES_SUBBATCH',
                  debug: {
                    item_index: currentItemIndex,
                    subBatchDecision,
                    all_create_sub_batches: create_sub_batches
                  }
                });
              }
            }
          }
          // Batch exists and cost matches - will just add quantity (handled by database function)
        }
        // Batch does not exist - will create new (handled by database function)
      }
      // If batch_no is NULL/empty, trigger will auto-generate unique batch
      
      // If there are warnings, return them so frontend can show modal
      if (warnings.length > 0) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          message: 'Batch cost mismatch detected',
          code: 'BATCH_COST_MISMATCH',
          warnings: warnings,
          detail: 'Some batches already exist with different cost prices. Would you like to create sub-batches?'
        });
      }
      
      const subtotal = Number(it.quantity) * Number(it.cost_price);
      const itemRes = await client.query(
        `INSERT INTO inventory_receive_stock_items (receive_stock_id, product_id, batch_no, expiry_date, quantity, cost_price, subtotal)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [receiveId, it.product_id, batchNo, it.expiry_date || null, Number(it.quantity), Number(it.cost_price), subtotal]
      );
      createdItems.push(itemRes.rows[0]);
    }

    const totalTransactionCost = createdItems.reduce((sum, item) => sum + Number(item.subtotal), 0);
    const updatedHeader = await client.query(
      'UPDATE inventory_receive_stocks SET total_cost = $1 WHERE id = $2 RETURNING *',
      [totalTransactionCost, receiveId]
    );

    await client.query('COMMIT');
    try {
      socketService.emitGlobal('inventory:updated', { ts: Date.now() });
    } catch (socketError) {
      console.error('Socket emission failed', socketError);
    }
    res.status(201).json({ receive: updatedHeader.rows[0], items: createdItems });
  } catch (error: any) {
    await client.query('ROLLBACK');
    console.error('Error creating receiving transaction:', error);
    console.error('Error details:', {
      message: error.message,
      detail: error.detail,
      code: error.code,
      constraint: error.constraint,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
    res.status(400).json({ 
      message: 'Failed to create receiving', 
      error: error.message,
      detail: error.detail,
      code: error.code
    });
  } finally {
    client.release();
  }
});

router.get('/expiring-soon', protect, async (_req, res) => {
  try {
    const q = `
      SELECT 
        p.id AS product_id,
        p.brand_name,
        p.generic_name,
        p.category,
        p.subcategory,
        i.batch_no AS batch_number,
        i.expiry_date,
        i.quantity
      FROM inventory_receive_stock_items i
      JOIN inventory_products p ON i.product_id = p.id
      WHERE i.expiry_date BETWEEN CURRENT_DATE AND (CURRENT_DATE + INTERVAL '60 days')
        AND p.is_active = true
      ORDER BY i.expiry_date ASC
      LIMIT 100`;
    const { rows } = await pool.query(q);
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch expiring items', error: error.message });
  }
});

router.get('/total-value', protect, async (req, res) => {
  const role = (req as any).user?.role;
  if (role !== 'SUPERADMIN') {
    return res.status(403).json({ message: 'Forbidden: total inventory value is restricted to superadmin.' });
  }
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

// GET /api/inventory/stock-items - Batch-level stock items from inventory_stock_items (all batches, even if same product)
router.get('/stock-items', protect, async (req, res) => {
  try {
    const { search } = req.query as { search?: string };
    
    let query = `
      SELECT 
        si.id,
        si.batch_no,
        si.quantity_on_hand AS qty_on_hand,
        si.cost_price,
        si.next_expiry,
        si.last_updated AS batch_created_at,
        p.id AS product_id,
        p.brand_name,
        p.generic_name,
        p.category,
        p.subcategory,
        p.reorder_point,
        p.supplier_id,
        s.name AS supplier
      FROM inventory_stock_items si
      INNER JOIN inventory_products p ON si.product_id = p.id
      LEFT JOIN inventory_suppliers s ON p.supplier_id = s.id
      WHERE p.is_active = true
        AND COALESCE(si.quantity_on_hand, 0) > 0
    `;
    
    const params: any[] = [];
    let paramCount = 1;
    
    // Add search filter
    if (search) {
      query += ` AND (
        p.brand_name ILIKE $${paramCount} OR 
        p.generic_name ILIKE $${paramCount} OR 
        p.category ILIKE $${paramCount} OR
        COALESCE(s.name, '') ILIKE $${paramCount} OR
        COALESCE(si.batch_no, '') ILIKE $${paramCount}
      )`;
      params.push(`%${search}%`);
      paramCount++;
    }
    
    query += ` ORDER BY p.brand_name ASC, si.batch_no ASC, si.last_updated DESC`;
    
    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (error: any) {
    console.error('Error fetching stock items:', error);
    console.error('Error stack:', error.stack);
    console.error('Error code:', error.code);
    console.error('Error detail:', error.detail);
    res.status(500).json({ 
      message: 'Failed to fetch stock items', 
      error: error.message,
      detail: error.detail,
      code: error.code,
      hint: error.hint,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// GET /api/inventory/receive - List all receive stock transactions with filters
router.get('/receive', protect, async (req, res) => {
  try {
    const { search, supplier_id, date_from, date_to } = req.query;
    
    // Build WHERE clause
    const conditions: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (search && typeof search === 'string') {
      conditions.push(`(rs.reference_no ILIKE $${paramIndex} OR rs.remarks ILIKE $${paramIndex})`);
      params.push(`%${search}%`);
      paramIndex++;
    }

    if (supplier_id && typeof supplier_id === 'string') {
      conditions.push(`rs.supplier_id = $${paramIndex}`);
      params.push(supplier_id);
      paramIndex++;
    }

    if (date_from && typeof date_from === 'string') {
      conditions.push(`rs.receive_date >= $${paramIndex}`);
      params.push(date_from);
      paramIndex++;
    }

    if (date_to && typeof date_to === 'string') {
      conditions.push(`rs.receive_date <= $${paramIndex}`);
      params.push(date_to);
      paramIndex++;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const query = `
      SELECT 
        rs.id,
        rs.reference_no,
        rs.receive_date,
        rs.total_cost,
        rs.remarks,
        rs.created_at,
        s.name AS supplier_name,
        u.email AS created_by_email,
        COUNT(rsi.id) AS item_count
      FROM inventory_receive_stocks rs
      LEFT JOIN inventory_suppliers s ON rs.supplier_id = s.id
      LEFT JOIN users u ON rs.created_by = u.id
      LEFT JOIN inventory_receive_stock_items rsi ON rs.id = rsi.receive_stock_id
      ${whereClause}
      GROUP BY rs.id, s.name, u.email
      ORDER BY rs.created_at DESC
      LIMIT 100
    `;

    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch receive stock transactions', error: error.message });
  }
});

// GET /api/inventory/receive/:id - Get receive stock details with items
router.get('/receive/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Get header
    const headerRes = await pool.query(`
      SELECT 
        rs.*,
        s.name AS supplier_name,
        u.email AS created_by_email
      FROM inventory_receive_stocks rs
      LEFT JOIN inventory_suppliers s ON rs.supplier_id = s.id
      LEFT JOIN users u ON rs.created_by = u.id
      WHERE rs.id = $1
    `, [id]);
    
    if (headerRes.rows.length === 0) {
      return res.status(404).json({ message: 'Receive stock transaction not found' });
    }
    
    // Get items
    const itemsRes = await pool.query(`
      SELECT 
        rsi.*,
        p.brand_name,
        p.generic_name
      FROM inventory_receive_stock_items rsi
      JOIN inventory_products p ON rsi.product_id = p.id
      WHERE rsi.receive_stock_id = $1
      ORDER BY rsi.created_at ASC
    `, [id]);
    
    res.json({
      receive: headerRes.rows[0],
      items: itemsRes.rows
    });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch receive stock details', error: error.message });
  }
});

router.get('/products', protect, async (req, res) => {
  let query = '';
  let params: any[] = [];
  
  try {
    const { category, subcategory, search } = req.query as { 
      category?: string; 
      subcategory?: string; 
      search?: string; 
    };
    
    query = `
      SELECT 
        p.id, 
        p.brand_name, 
        p.generic_name, 
        p.category, 
        p.subcategory, 
        s.name AS supplier,
        p.sell_price, 
        p.cost_price, 
        p.reorder_point,
        p.image_url,
        p.is_active,
        COALESCE(SUM(si.quantity_on_hand), 0) AS qty_on_hand
         FROM inventory_products p
         LEFT JOIN inventory_suppliers s ON p.supplier_id = s.id
         LEFT JOIN inventory_stock_items si ON si.product_id = p.id
         WHERE p.is_active = true
    `;
    
    params = [];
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
    
    // Add GROUP BY if stock items join is present
    query += ` GROUP BY p.id, p.brand_name, p.generic_name, p.category, p.subcategory, 
                  s.name, p.sell_price, p.cost_price, p.reorder_point, 
                  p.image_url, p.is_active
              ORDER BY p.brand_name ASC`;
    
    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (error: any) {
    console.error('Error fetching products:', error);
    console.error('Query:', query);
    console.error('Params:', params);
    res.status(500).json({ 
      message: 'Failed to fetch products', 
      error: error.message,
      detail: error.detail,
      code: error.code,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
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
    const { rows } = await pool.query('SELECT id, name FROM inventory_suppliers ORDER BY name ASC');
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch suppliers', error: error.message });
  }
});

// GET /api/inventory/dashboard
// Optimized single endpoint for dashboard data with month/year filtering
router.get('/dashboard', protect, async (req, res) => {
  const role = (req as any).user?.role;
  const isSuperadmin = role === 'SUPERADMIN';
  
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();

  try {
    // Single optimized query to get all dashboard data at once
    const dashboardQuery = `
      WITH current_stats AS (
        SELECT 
          (SELECT COUNT(*)::int FROM inventory_products WHERE is_active = true AND brand_name IS NOT NULL AND brand_name != '' AND brand_name NOT ILIKE 'baw') as total_products,
          (
            SELECT COALESCE(SUM(p.cost_price * si.quantity_on_hand), 0)::numeric
            FROM inventory_products p 
            JOIN inventory_stock_items si ON p.id = si.product_id 
            WHERE p.is_active = true AND p.brand_name IS NOT NULL AND p.brand_name != '' AND p.brand_name NOT ILIKE 'baw'
          ) as current_total_value,
          (
            SELECT COALESCE(SUM(p.sell_price * si.quantity_on_hand), 0)::numeric
            FROM inventory_products p 
            JOIN inventory_stock_items si ON p.id = si.product_id 
            WHERE p.is_active = true AND p.brand_name IS NOT NULL AND p.brand_name != '' AND p.brand_name NOT ILIKE 'baw'
          ) as current_retail_value,
          (
            SELECT COALESCE(SUM(quantity_on_hand), 0)::int
            FROM inventory_stock_items si
            JOIN inventory_products p ON si.product_id = p.id
            WHERE p.is_active = true AND p.brand_name IS NOT NULL AND p.brand_name != '' AND p.brand_name NOT ILIKE 'baw'
          ) as current_total_units,
          (
            SELECT COUNT(*)::int FROM inventory_products p2
            LEFT JOIN (SELECT product_id, SUM(quantity_on_hand) as q FROM inventory_stock_items GROUP BY product_id) si2 ON p2.id = si2.product_id
            WHERE p2.is_active = true AND p2.brand_name IS NOT NULL AND p2.brand_name != '' AND p2.brand_name NOT ILIKE 'baw' AND COALESCE(si2.q, 0) > (p2.reorder_point / 2.0) AND COALESCE(si2.q, 0) <= p2.reorder_point
          ) as low_stock_count,
          (
            SELECT COUNT(*)::int FROM inventory_products p3
            LEFT JOIN (SELECT product_id, SUM(quantity_on_hand) as q FROM inventory_stock_items GROUP BY product_id) si3 ON p3.id = si3.product_id
            WHERE p3.is_active = true AND p3.brand_name IS NOT NULL AND p3.brand_name != '' AND p3.brand_name NOT ILIKE 'baw' AND COALESCE(si3.q, 0) > 0 AND COALESCE(si3.q, 0) <= (p3.reorder_point / 2.0)
          ) as critical_stock_count,
          (
            SELECT COUNT(*)::int FROM inventory_products p4
            LEFT JOIN (SELECT product_id, SUM(quantity_on_hand) as q FROM inventory_stock_items GROUP BY product_id) si4 ON p4.id = si4.product_id
            WHERE p4.is_active = true AND p4.brand_name IS NOT NULL AND p4.brand_name != '' AND p4.brand_name NOT ILIKE 'baw' AND COALESCE(si4.q, 0) = 0
          ) as stockout_count,
          (
            SELECT COUNT(*)::int FROM inventory_stock_items si
            JOIN inventory_products p ON si.product_id = p.id
            WHERE si.next_expiry < CURRENT_DATE AND si.quantity_on_hand > 0 AND p.is_active = true AND p.brand_name NOT ILIKE 'baw'
          ) as expired_count,
          (
            SELECT COUNT(*)::int FROM inventory_stock_items si
            JOIN inventory_products p ON si.product_id = p.id
            WHERE si.next_expiry >= CURRENT_DATE AND si.next_expiry <= CURRENT_DATE + INTERVAL '30 days' AND si.quantity_on_hand > 0 AND p.is_active = true AND p.brand_name NOT ILIKE 'baw'
          ) as expiring_30_days,
          (
            SELECT COUNT(*)::int FROM inventory_stock_items si
            JOIN inventory_products p ON si.product_id = p.id
            WHERE si.next_expiry >= CURRENT_DATE + INTERVAL '30 days' AND si.next_expiry <= CURRENT_DATE + INTERVAL '60 days' AND si.quantity_on_hand > 0 AND p.is_active = true AND p.brand_name NOT ILIKE 'baw'
          ) as expiring_60_days
      ),
      monthly_activity AS (
        SELECT 
          (SELECT COALESCE(SUM(rsi.quantity), 0)::int FROM inventory_receive_stock_items rsi JOIN inventory_receive_stocks rs ON rsi.receive_stock_id = rs.id JOIN inventory_products p ON rsi.product_id = p.id WHERE p.brand_name NOT ILIKE 'baw' AND p.brand_name != '' AND EXTRACT(MONTH FROM rs.receive_date) = $1 AND EXTRACT(YEAR FROM rs.receive_date) = $2) as units_received,
          (SELECT COALESCE(SUM(psi.quantity), 0)::int FROM pos_sales_items psi JOIN pos_sales ps ON psi.sale_id = ps.id JOIN inventory_products p ON psi.product_id = p.id WHERE p.brand_name NOT ILIKE 'baw' AND p.brand_name != '' AND EXTRACT(MONTH FROM ps.sale_date) = $1 AND EXTRACT(YEAR FROM ps.sale_date) = $2) as units_sold,
          (SELECT COUNT(DISTINCT psi.product_id)::int FROM pos_sales_items psi JOIN pos_sales ps ON psi.sale_id = ps.id JOIN inventory_products p ON psi.product_id = p.id WHERE p.brand_name NOT ILIKE 'baw' AND p.brand_name != '' AND EXTRACT(MONTH FROM ps.sale_date) = $1 AND EXTRACT(YEAR FROM ps.sale_date) = $2) as active_products
        FROM (SELECT 1) AS dummy
      ),
      category_dist AS (
        SELECT 
          category,
          COUNT(*)::int as count,
          SUM(COALESCE(si.q, 0))::int as units,
          SUM(COALESCE(si.val, 0))::numeric as value
        FROM inventory_products p
        LEFT JOIN (
          SELECT i.product_id, SUM(i.quantity_on_hand) as q, SUM(i.quantity_on_hand * i.cost_price) as val 
          FROM inventory_stock_items i JOIN inventory_products p2 ON i.product_id = p2.id GROUP BY i.product_id
        ) si ON p.id = si.product_id
        WHERE p.is_active = true AND p.brand_name NOT ILIKE 'baw' AND p.brand_name != ''
        GROUP BY category
      ),
      top_moving AS (
        SELECT p.brand_name, SUM(psi.quantity)::int as sold
        FROM pos_sales_items psi
        JOIN inventory_products p ON psi.product_id = p.id
        JOIN pos_sales ps ON psi.sale_id = ps.id
        WHERE ps.sale_date >= CURRENT_DATE - INTERVAL '30 days'
        GROUP BY p.brand_name
        ORDER BY sold DESC
        LIMIT 5
      ),
      dead_stock AS (
        SELECT p.brand_name, COALESCE(si.total_qty, 0)::int as stock
        FROM inventory_products p
        LEFT JOIN (SELECT product_id, SUM(quantity_on_hand) as total_qty FROM inventory_stock_items GROUP BY product_id) si ON p.id = si.product_id
        WHERE p.is_active = true AND p.brand_name NOT ILIKE 'baw' AND p.brand_name != ''
        AND NOT EXISTS (
          SELECT 1 FROM pos_sales_items psi 
          JOIN pos_sales ps ON psi.sale_id = ps.id 
          WHERE psi.product_id = p.id AND ps.sale_date >= CURRENT_DATE - INTERVAL '30 days'
        )
        ORDER BY stock DESC
        LIMIT 5
      ),
      action_items AS (
        SELECT name::text, issue::text, detail::text, priority::int
        FROM (
          SELECT p.brand_name as name, 'EXPIRED' as issue, 'Expired on ' || TO_CHAR(i.next_expiry, 'Mon DD, YYYY') as detail, 1 as priority
          FROM inventory_stock_items i
          JOIN inventory_products p ON i.product_id = p.id
          WHERE i.next_expiry < CURRENT_DATE AND i.quantity_on_hand > 0 AND p.is_active = true AND p.brand_name NOT ILIKE 'baw' AND p.brand_name != ''

          UNION ALL

          SELECT p.brand_name as name, 'EXPIRING SOON' as issue, 'Expiring in ' || (i.next_expiry - CURRENT_DATE)::text || ' days' as detail, 2 as priority
          FROM inventory_stock_items i
          JOIN inventory_products p ON i.product_id = p.id
          WHERE i.next_expiry >= CURRENT_DATE AND i.next_expiry <= CURRENT_DATE + INTERVAL '30 days' AND i.quantity_on_hand > 0 AND p.is_active = true AND p.brand_name NOT ILIKE 'baw' AND p.brand_name != ''

          UNION ALL

          SELECT p.brand_name as name, 'OUT OF STOCK' as issue, '0 left' as detail, 1 as priority
          FROM inventory_products p
          LEFT JOIN (
            SELECT product_id, SUM(quantity_on_hand) as total_qty FROM inventory_stock_items GROUP BY product_id
          ) si ON p.id = si.product_id
          WHERE p.is_active = true AND p.brand_name NOT ILIKE 'baw' AND p.brand_name != '' AND COALESCE(si.total_qty, 0) = 0

          UNION ALL

          SELECT p.brand_name as name, 'CRITICAL STOCK' as issue, COALESCE(si.total_qty, 0)::text || ' left (Reorder: ' || p.reorder_point::text || ')' as detail, 2 as priority
          FROM inventory_products p
          LEFT JOIN (
            SELECT product_id, SUM(quantity_on_hand) as total_qty FROM inventory_stock_items GROUP BY product_id
          ) si ON p.id = si.product_id
          WHERE p.is_active = true AND p.brand_name NOT ILIKE 'baw' AND p.brand_name != '' AND COALESCE(si.total_qty, 0) > 0 AND COALESCE(si.total_qty, 0) <= (p.reorder_point / 2.0)

          UNION ALL

          SELECT p.brand_name as name, 'LOW STOCK' as issue, COALESCE(si.total_qty, 0)::text || ' left' as detail, 3 as priority
          FROM inventory_products p
          LEFT JOIN (
            SELECT product_id, SUM(quantity_on_hand) as total_qty FROM inventory_stock_items GROUP BY product_id
          ) si ON p.id = si.product_id
          WHERE p.is_active = true AND p.brand_name NOT ILIKE 'baw' AND p.brand_name != '' AND COALESCE(si.total_qty, 0) > (p.reorder_point / 2.0) AND COALESCE(si.total_qty, 0) <= p.reorder_point
        ) combined
        ORDER BY priority ASC, name ASC
        LIMIT 50
      ),
      recent_orders AS (
        SELECT 
          rs.id,
          COALESCE(s.name, 'Direct Receipt')::text as supplier_name,
          rs.reference_no::text,
          rs.receive_date,
          rs.total_cost::numeric,
          (SELECT COUNT(*)::int FROM inventory_receive_stock_items rsi WHERE rsi.receive_stock_id = rs.id) as items_count
        FROM inventory_receive_stocks rs
        LEFT JOIN inventory_suppliers s ON rs.supplier_id = s.id
        ORDER BY rs.receive_date DESC, rs.created_at DESC
        LIMIT 10
      )
      SELECT 
        (SELECT COALESCE(json_agg(t), '[]'::json) FROM (SELECT * FROM action_items) t) as action_items,
        (SELECT COALESCE(json_agg(t), '[]'::json) FROM (SELECT * FROM recent_orders) t) as recent_orders,
        (SELECT row_to_json(current_stats) FROM current_stats) as stats,
        (SELECT row_to_json(monthly_activity) FROM monthly_activity) as monthly,
        (SELECT COALESCE(json_agg(t), '[]'::json) FROM (SELECT * FROM category_dist) t) as categories,
        (SELECT COALESCE(json_agg(t), '[]'::json) FROM (SELECT * FROM top_moving) t) as top_moving,
        (SELECT COALESCE(json_agg(t), '[]'::json) FROM (SELECT * FROM dead_stock) t) as dead_stock
    `;
    
    const { rows } = await pool.query(dashboardQuery, [month, year]);
    const result = rows[0];
    const stats = result.stats || {};
    
    res.json({
      actionItems: result.action_items,
      recentOrders: result.recent_orders,
      totalValue: isSuperadmin ? Number(stats.current_total_value || 0) : undefined,
      retailValue: isSuperadmin ? Number(stats.current_retail_value || 0) : undefined,
      totalUnits: Number(stats.current_total_units || 0),
      stockoutCount: Number(stats.stockout_count || 0),
      expiredCount: Number(stats.expired_count || 0),
      criticalStockCount: Number(stats.critical_stock_count || 0),
      lowStockCount: Number(stats.low_stock_count || 0),
      totalProducts: Number(stats.total_products || 0),
      expiring30Days: Number(stats.expiring_30_days || 0),
      expiring60Days: Number(stats.expiring_60_days || 0),
      monthly: result.monthly,
      categories: result.categories,
      topMoving: result.top_moving,
      deadStock: result.dead_stock
    });
  } catch (error: any) {
    console.error('Dashboard API Error:', error);
    res.status(500).json({ message: 'Failed to fetch dashboard data', error: error.message });
  }
});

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





router.get('/reports/operational', protect, async (req, res) => {
  try {
    const { date_from, date_to } = req.query as { date_from?: string; date_to?: string };
    const dateFrom = date_from || new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split('T')[0];
    const dateTo = date_to || new Date().toISOString().split('T')[0];

    const reportQuery = `
      WITH current_stats AS (
        SELECT 
          (SELECT COUNT(*)::int FROM inventory_products WHERE is_active = true AND brand_name NOT ILIKE 'baw') as total_products,
          (
            SELECT COUNT(*)::int FROM inventory_products p
            LEFT JOIN (SELECT product_id, SUM(quantity_on_hand) as q FROM inventory_stock_items GROUP BY product_id) si ON p.id = si.product_id
            WHERE p.is_active = true AND p.brand_name NOT ILIKE 'baw' AND COALESCE(si.q, 0) > 0 AND COALESCE(si.q, 0) <= p.reorder_point
          ) as low_stock_count,
          (
            SELECT COUNT(*)::int FROM inventory_products p
            LEFT JOIN (SELECT product_id, SUM(quantity_on_hand) as q FROM inventory_stock_items GROUP BY product_id) si ON p.id = si.product_id
            WHERE p.is_active = true AND p.brand_name NOT ILIKE 'baw' AND COALESCE(si.q, 0) = 0
          ) as stockout_count,
          (
            SELECT COUNT(*)::int FROM inventory_stock_items si
            JOIN inventory_products p ON si.product_id = p.id
            WHERE si.next_expiry < CURRENT_DATE AND si.quantity_on_hand > 0 AND p.is_active = true AND p.brand_name NOT ILIKE 'baw'
          ) as expired_count,
          (
            SELECT COUNT(*)::int FROM inventory_stock_items si
            JOIN inventory_products p ON si.product_id = p.id
            WHERE si.next_expiry >= CURRENT_DATE AND si.next_expiry <= CURRENT_DATE + INTERVAL '30 days' AND si.quantity_on_hand > 0 AND p.is_active = true AND p.brand_name NOT ILIKE 'baw'
          ) as expiring_30_days,
          (
            SELECT COUNT(*)::int FROM inventory_stock_items si
            JOIN inventory_products p ON si.product_id = p.id
            WHERE si.next_expiry >= CURRENT_DATE + INTERVAL '30 days' AND si.next_expiry <= CURRENT_DATE + INTERVAL '60 days' AND si.quantity_on_hand > 0 AND p.is_active = true AND p.brand_name NOT ILIKE 'baw'
          ) as expiring_60_days
      ),
      low_stock_list AS (
        SELECT p.brand_name, p.category, COALESCE(si.q, 0)::int as stock, p.reorder_point,
               CASE WHEN COALESCE(si.q, 0) = 0 THEN 'OUT OF STOCK' ELSE 'LOW' END as status
        FROM inventory_products p
        LEFT JOIN (SELECT product_id, SUM(quantity_on_hand) as q FROM inventory_stock_items GROUP BY product_id) si ON p.id = si.product_id
        WHERE p.is_active = true AND p.brand_name NOT ILIKE 'baw' AND COALESCE(si.q, 0) <= p.reorder_point
        ORDER BY stock ASC
        LIMIT 50
      ),
      expiring_list AS (
        SELECT p.brand_name, (si.next_expiry - CURRENT_DATE)::int as days_to_expiry, si.next_expiry as expiry_date,
               CASE 
                 WHEN (si.next_expiry - CURRENT_DATE) <= 30 THEN 'High'
                 WHEN (si.next_expiry - CURRENT_DATE) <= 60 THEN 'Medium'
                 ELSE 'Low'
               END as risk_level
        FROM inventory_stock_items si
        JOIN inventory_products p ON si.product_id = p.id
        WHERE si.next_expiry >= CURRENT_DATE AND si.next_expiry <= CURRENT_DATE + INTERVAL '90 days' AND si.quantity_on_hand > 0 AND p.is_active = true AND p.brand_name NOT ILIKE 'baw'
        ORDER BY expiry_date ASC
        LIMIT 50
      ),
      recent_activity AS (
        SELECT receive_date as date, p.brand_name || ' / ' || rs.reference_no as activity, 'RECEIVED' as type, rsi.quantity, s.name as supplier
        FROM inventory_receive_stock_items rsi
        JOIN inventory_receive_stocks rs ON rsi.receive_stock_id = rs.id
        JOIN inventory_products p ON rsi.product_id = p.id
        LEFT JOIN inventory_suppliers s ON rs.supplier_id = s.id
        WHERE rs.receive_date >= $1 AND rs.receive_date <= $2 AND p.brand_name NOT ILIKE 'baw'
        ORDER BY rs.receive_date DESC, rs.created_at DESC
        LIMIT 50
      ),
      top_moving AS (
        SELECT p.brand_name, SUM(psi.quantity)::int as sold, COALESCE(si.q, 0)::int as current_stock
        FROM pos_sales_items psi
        JOIN inventory_products p ON psi.product_id = p.id
        JOIN pos_sales ps ON psi.sale_id = ps.id
        LEFT JOIN (SELECT product_id, SUM(quantity_on_hand) as q FROM inventory_stock_items GROUP BY product_id) si ON p.id = si.product_id
        WHERE ps.sale_date >= CURRENT_DATE - INTERVAL '30 days' AND p.brand_name NOT ILIKE 'baw'
        GROUP BY p.brand_name, si.q
        ORDER BY sold DESC
        LIMIT 10
      )
      SELECT 
        (SELECT row_to_json(current_stats) FROM current_stats) as stats,
        (SELECT COALESCE(json_agg(t), '[]'::json) FROM (SELECT * FROM low_stock_list) t) as low_stock,
        (SELECT COALESCE(json_agg(t), '[]'::json) FROM (SELECT * FROM expiring_list) t) as expiring,
        (SELECT COALESCE(json_agg(t), '[]'::json) FROM (SELECT * FROM recent_activity) t) as activity,
        (SELECT COALESCE(json_agg(t), '[]'::json) FROM (SELECT * FROM top_moving) t) as top_moving
    `;

    const { rows } = await pool.query(reportQuery, [dateFrom, dateTo]);
    res.json(rows[0]);
  } catch (error: any) {
    console.error('Operational Report Error:', error);
    res.status(500).json({ message: 'Failed to fetch operational report', error: error.message });
  }
});

router.get('/reports/admin', protect, async (req, res) => {
  const role = (req as any).user?.role;
  if (role !== 'SUPERADMIN' && role !== 'ADMIN') {
    return res.status(403).json({ message: 'Forbidden: access restricted to administrators.' });
  }

  try {
    const { date_from, date_to } = req.query as { date_from?: string; date_to?: string };
    const dateFrom = date_from || new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split('T')[0];
    const dateTo = date_to || new Date().toISOString().split('T')[0];

    const adminQuery = `
      WITH current_stats AS (
        SELECT 
          (SELECT COUNT(*)::int FROM inventory_products WHERE is_active = true AND brand_name NOT ILIKE 'baw') as total_products,
          (
            SELECT COALESCE(SUM(p.cost_price * si.quantity_on_hand), 0)::numeric
            FROM inventory_products p JOIN inventory_stock_items si ON p.id = si.product_id WHERE p.is_active = true AND p.brand_name NOT ILIKE 'baw'
          ) as total_cost_value,
          (
            SELECT COALESCE(SUM(p.sell_price * si.quantity_on_hand), 0)::numeric
            FROM inventory_products p JOIN inventory_stock_items si ON p.id = si.product_id WHERE p.is_active = true AND p.brand_name NOT ILIKE 'baw'
          ) as total_retail_value,
          (
            SELECT COUNT(*)::int FROM inventory_products p
            LEFT JOIN (SELECT product_id, SUM(quantity_on_hand) as q FROM inventory_stock_items GROUP BY product_id) si ON p.id = si.product_id
            WHERE p.is_active = true AND p.brand_name NOT ILIKE 'baw' AND COALESCE(si.q, 0) > 0 AND COALESCE(si.q, 0) <= p.reorder_point
          ) as low_stock_count,
          (
            SELECT COUNT(*)::int FROM inventory_products p
            LEFT JOIN (SELECT product_id, SUM(quantity_on_hand) as q FROM inventory_stock_items GROUP BY product_id) si ON p.id = si.product_id
            WHERE p.is_active = true AND p.brand_name NOT ILIKE 'baw' AND COALESCE(si.q, 0) = 0
          ) as stockout_count,
          (
            SELECT COUNT(*)::int FROM inventory_stock_items si
            JOIN inventory_products p ON si.product_id = p.id
            WHERE si.next_expiry >= CURRENT_DATE AND si.next_expiry <= CURRENT_DATE + INTERVAL '30 days' AND si.quantity_on_hand > 0 AND p.is_active = true AND p.brand_name NOT ILIKE 'baw'
          ) as expiring_30_days,
          (
            SELECT COUNT(*)::int FROM inventory_stock_items si
            JOIN inventory_products p ON si.product_id = p.id
            WHERE si.next_expiry < CURRENT_DATE AND si.quantity_on_hand > 0 AND p.is_active = true AND p.brand_name NOT ILIKE 'baw'
          ) as expired_count
      ),
      stock_movement AS (
        SELECT 
          (SELECT COALESCE(SUM(rsi.quantity), 0)::int FROM inventory_receive_stock_items rsi JOIN inventory_receive_stocks rs ON rsi.receive_stock_id = rs.id WHERE rs.receive_date >= $1 AND rs.receive_date <= $2) as stock_in,
          (SELECT COALESCE(SUM(psi.quantity), 0)::int FROM pos_sales_items psi JOIN pos_sales ps ON psi.sale_id = ps.id WHERE ps.sale_date >= $1 AND ps.sale_date <= $2) as stock_out
      ),
      category_dist AS (
        SELECT category, COUNT(*)::int as count, SUM(COALESCE(si.val, 0))::numeric as value
        FROM inventory_products p
        LEFT JOIN (
          SELECT product_id, SUM(quantity_on_hand * cost_price) as val FROM inventory_stock_items GROUP BY product_id
        ) si ON p.id = si.product_id
        WHERE p.is_active = true AND p.brand_name NOT ILIKE 'baw'
        GROUP BY category
      ),
      top_moving AS (
        SELECT p.brand_name, SUM(psi.quantity)::int as units_sold, COALESCE(si.q, 0)::int as current_stock
        FROM pos_sales_items psi
        JOIN inventory_products p ON psi.product_id = p.id
        JOIN pos_sales ps ON psi.sale_id = ps.id
        LEFT JOIN (SELECT product_id, SUM(quantity_on_hand) as q FROM inventory_stock_items GROUP BY product_id) si ON p.id = si.product_id
        WHERE ps.sale_date >= $1 AND ps.sale_date <= $2 AND p.brand_name NOT ILIKE 'baw'
        GROUP BY p.brand_name, si.q
        ORDER BY units_sold DESC
        LIMIT 5
      ),
      dead_stock AS (
        SELECT p.brand_name, COALESCE(si.q, 0)::int as current_stock
        FROM inventory_products p
        LEFT JOIN (SELECT product_id, SUM(quantity_on_hand) as q FROM inventory_stock_items GROUP BY product_id) si ON p.id = si.product_id
        WHERE p.is_active = true AND p.brand_name NOT ILIKE 'baw'
        AND NOT EXISTS (
          SELECT 1 FROM pos_sales_items psi JOIN pos_sales ps ON psi.sale_id = ps.id WHERE psi.product_id = p.id AND ps.sale_date >= $1 AND ps.sale_date <= $2
        )
        ORDER BY current_stock DESC
        LIMIT 5
      ),
      monthly_trend AS (
        SELECT 
          TO_CHAR(month_series, 'Mon') as label,
          (SELECT COALESCE(SUM(psi.quantity), 0)::int FROM pos_sales_items psi JOIN pos_sales ps ON psi.sale_id = ps.id WHERE DATE_TRUNC('month', ps.sale_date) = month_series) as units_sold,
          (SELECT COUNT(*)::int FROM inventory_stock_items si WHERE DATE_TRUNC('month', si.next_expiry) = month_series AND si.next_expiry < CURRENT_DATE) as expired
        FROM generate_series(DATE_TRUNC('month', $1::date), DATE_TRUNC('month', $2::date), '1 month'::interval) as month_series
        ORDER BY month_series ASC
      ),
      low_stock_items AS (
        SELECT p.brand_name, p.category, COALESCE(si.q, 0)::int as stock, p.reorder_point
        FROM inventory_products p
        LEFT JOIN (SELECT product_id, SUM(quantity_on_hand) as q FROM inventory_stock_items GROUP BY product_id) si ON p.id = si.product_id
        WHERE p.is_active = true AND p.brand_name NOT ILIKE 'baw' AND COALESCE(si.q, 0) <= p.reorder_point
        ORDER BY stock ASC
      ),
      expiring_items AS (
        SELECT p.brand_name, si.next_expiry as expiry_date, si.quantity_on_hand as quantity
        FROM inventory_stock_items si
        JOIN inventory_products p ON si.product_id = p.id
        WHERE si.next_expiry >= CURRENT_DATE AND si.next_expiry <= CURRENT_DATE + INTERVAL '90 days' AND si.quantity_on_hand > 0 AND p.is_active = true AND p.brand_name NOT ILIKE 'baw'
        ORDER BY expiry_date ASC
      )
      SELECT 
        (SELECT row_to_json(current_stats) FROM current_stats) as stats,
        (SELECT row_to_json(stock_movement) FROM stock_movement) as movement,
        (SELECT COALESCE(json_agg(t), '[]'::json) FROM (SELECT * FROM category_dist) t) as categories,
        (SELECT COALESCE(json_agg(t), '[]'::json) FROM (SELECT * FROM top_moving) t) as top_moving,
        (SELECT COALESCE(json_agg(t), '[]'::json) FROM (SELECT * FROM dead_stock) t) as dead_stock,
        (SELECT COALESCE(json_agg(t), '[]'::json) FROM (SELECT * FROM monthly_trend) t) as trend,
        (SELECT COALESCE(json_agg(t), '[]'::json) FROM (SELECT * FROM low_stock_items) t) as low_stock,
        (SELECT COALESCE(json_agg(t), '[]'::json) FROM (SELECT * FROM expiring_items) t) as expiring
    `;

    const { rows } = await pool.query(adminQuery, [dateFrom, dateTo]);
    res.json(rows[0]);
  } catch (error: any) {
    console.error('Admin MIS Report Error:', error);
    res.status(500).json({ message: 'Failed to fetch administrator MIS data', error: error.message });
  }
});

export default router;


