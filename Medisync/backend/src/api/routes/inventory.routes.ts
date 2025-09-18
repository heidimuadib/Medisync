import { Router } from 'express';
import { pool } from '../../config/database';
import { protect } from '../middleware/auth.middleware';

const router = Router();

// GET /api/inventory/low-stock
router.get('/low-stock', protect, async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM inventory_low_stock ORDER BY quantity_on_hand ASC');
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch low stock items', error: error.message });
  }
});

// GET /api/inventory/expiring-soon
router.get('/expiring-soon', protect, async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM inventory_expiring_soon');
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch expiring items', error: error.message });
  }
});

// GET /api/inventory/total-value
router.get('/total-value', protect, async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM inventory_total_value');
    const total = rows[0]?.total_value ?? 0;
    res.json({ total_value: Number(total) });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch total inventory value', error: error.message });
  }
});

export default router;
