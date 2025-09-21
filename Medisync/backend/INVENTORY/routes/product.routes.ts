import { Router } from 'express';
import * as productController from '../controllers/product.controller';
import { pool } from '../../src/config/database';
import { protect } from '../../src/api/middleware/auth.middleware';

const router = Router();

// Product CRUD routes
router.post('/', productController.createProduct);
router.get('/', productController.listProducts);
router.get('/:id', productController.getProductById);
router.put('/:id', productController.updateProduct);
router.delete('/:id', productController.deleteProduct);

// Image management routes
router.delete('/:id/image', productController.deleteProductImage);


// Stock management routes
router.post('/:id/receive', protect, async (req, res) => {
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
      [id, batch.rows[0].id, 'RECEIVE', quantity, 'Manual receive', (req as any).user?.id || null]
    );
    
    // Update the product's qty_on_hand
    await client.query(
      'UPDATE inventory_products SET qty_on_hand = qty_on_hand + $1, updated_at = NOW() WHERE id = $2',
      [quantity, id]
    );
    await client.query('COMMIT');
    res.status(201).json(batch.rows[0]);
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
    const id = req.params.id;
    const { new_quantity, reason } = req.body || {};
    await client.query('BEGIN');
    
    // Get current quantity
    const currentRes = await client.query('SELECT qty_on_hand FROM inventory_products WHERE id = $1', [id]);
    const currentQty = Number(currentRes.rows[0]?.qty_on_hand || 0);
    const delta = Number(new_quantity) - currentQty;
    
    if (delta === 0) {
      await client.query('COMMIT');
      return res.json({ ok: true, message: 'No change' });
    }
    
    // Update the product quantity
    await client.query(
      'UPDATE inventory_products SET qty_on_hand = $1, updated_at = NOW() WHERE id = $2',
      [Number(new_quantity), id]
    );
    
    // Record the stock movement
    await client.query(
      'INSERT INTO inventory_stock_movements (product_id, movement_type, quantity, reason, performed_by) VALUES ($1,$2,$3,$4,$5)',
      [id, 'ADJUST', delta, reason || 'Stock adjustment', (req as any).user?.id || null]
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

export default router;
