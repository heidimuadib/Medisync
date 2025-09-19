import { Router } from 'express';
import { searchProducts, getStockLevel, getPatient, processPayment } from '../controllers/pos.controller';

const router = Router();

router.get('/products/search', searchProducts);
router.get('/products/:id/stock', getStockLevel);
router.get('/patients/:id', getPatient);
router.post('/transactions/pay', processPayment);

export default router;
