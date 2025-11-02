import { Router } from 'express';
import { searchProducts, getStockLevel, getPatient, processPayment, preallocateTransaction } from '../controllers/pos.controller';
import { getSalesHistory, getSaleDetails } from '../controllers/pos-sales.controller';
import { protect } from '../../src/api/middleware/auth.middleware';

const router = Router();

router.get('/products/search', searchProducts);
router.get('/products/:id/stock', getStockLevel);
router.get('/patients/:id', getPatient);
router.post('/transactions/pay', protect, processPayment);
router.post('/transactions/preallocate', preallocateTransaction);

// Sales history endpoints
router.get('/sales', protect, getSalesHistory);
router.get('/sales/:id', protect, getSaleDetails);

export default router;
