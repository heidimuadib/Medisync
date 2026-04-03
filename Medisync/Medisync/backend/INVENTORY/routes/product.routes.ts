import { Router } from 'express';
import * as productController from '../controllers/product.controller.js';
import { pool } from '../../src/config/database.js';
import { protect } from '../../src/api/middleware/auth.middleware.js';

const router = Router();

// Product metadata routes (External APIs)
router.get('/fetch-medicine-image', protect, productController.proxyMedicineImage);

// Product CRUD routes
router.post('/', protect, productController.createProduct);
router.get('/', protect, productController.listProducts);
router.get('/:id', protect, productController.getProductById);
router.put('/:id', protect, productController.updateProduct);
router.delete('/:id', protect, productController.deleteProduct);

// Image management routes
router.delete('/:id/image', protect, productController.deleteProductImage);
router.patch('/:id/toggle-active', protect, productController.toggleActive);


// Stock management routes
router.post('/:id/receive', protect, async (req, res) => {
  const client = await pool.connect();
  try {
    const productId = req.params.id;
    const {
      quantity,
      batch_number,
      expiry_date,
      cost_price,
      supplier_id,
      reference_no,
      receive_date,
      remarks
    } = req.body || {};

    if (!quantity || quantity <= 0) {
      return res.status(400).json({ message: 'quantity is required and must be > 0' });
    }
    if (cost_price === undefined || cost_price === null) {
      return res.status(400).json({ message: 'cost_price is required' });
    }

    await client.query('BEGIN');

    // Create or reuse a receiving header for this request
    const headerRes = await client.query(
      `INSERT INTO inventory_receive_stocks (supplier_id, reference_no, receive_date, remarks, created_by)
       VALUES ($1, $2, COALESCE($3::date, CURRENT_DATE), $4, $5)
       RETURNING *`,
      [supplier_id || null, reference_no || null, receive_date || null, remarks || null, (req as any).user?.id || null]
    );
    const receiveId = headerRes.rows[0].id;

    // Insert receive item (subtotal computed by trigger)
    const itemRes = await client.query(
      `INSERT INTO inventory_receive_stock_items (receive_stock_id, product_id, batch_no, expiry_date, quantity, cost_price, subtotal)
       VALUES ($1, $2, $3, $4, $5, $6, 0)
       RETURNING *`,
      [receiveId, productId, batch_number || null, expiry_date || null, Number(quantity), Number(cost_price)]
    );

    await client.query('COMMIT');
    res.status(201).json({ receive: headerRes.rows[0], item: itemRes.rows[0] });
  } catch (error: any) {
    await client.query('ROLLBACK');
    res.status(400).json({ message: 'Failed to receive stock', error: error.message });
  } finally {
    client.release();
  }
});

router.post('/:id/adjust', protect, async (req, res) => {
  const client = await pool.connect();
  try {
    const productId = req.params.id;
    const { new_quantity } = req.body || {};
    if (new_quantity === undefined || new_quantity === null || isNaN(Number(new_quantity))) {
      return res.status(400).json({ message: 'new_quantity is required' });
    }
    await client.query('BEGIN');

    // Note: Manual stock adjustment now requires batch_no
    // This endpoint should be updated to accept batch_no, or create a default batch
    // For now, we'll update the first batch found for this product
    const q = Number(new_quantity);
    const batchCheck = await client.query(
      'SELECT id, batch_no FROM inventory_stock_items WHERE product_id = $1 LIMIT 1',
      [productId]
    );

    if (batchCheck.rows.length > 0) {
      // Update existing batch
      await client.query(
        `UPDATE inventory_stock_items 
         SET quantity_on_hand = $1, last_updated = NOW() 
         WHERE id = $2`,
        [q, batchCheck.rows[0].id]
      );
    } else {
      // Create new batch with default batch_no
      await client.query(
        `INSERT INTO inventory_stock_items(product_id, batch_no, quantity_on_hand, last_updated)
         VALUES ($1, 'ADJ-' || TO_CHAR(NOW(), 'YYYYMMDD'), $2, NOW())`,
        [productId, q]
      );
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
