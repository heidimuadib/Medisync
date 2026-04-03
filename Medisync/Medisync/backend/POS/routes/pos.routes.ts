import { Router } from 'express';
import { searchProducts, getStockLevel, getPatient, processPayment, preallocateTransaction } from '../controllers/pos.controller.js';
import { getSalesHistory, getSaleDetails, voidSale } from '../controllers/pos-sales.controller.js';
import { getSalesStats, getCashiers } from '../controllers/pos-sales-stats.controller.js';
import { getSalesByProduct, getSalesByCategory, getSalesByTimePeriod, getSalesBySubcategory, getHourlySales, getInventoryAlerts } from '../controllers/pos-reports.controller.js';
import { protect } from '../../src/api/middleware/auth.middleware.js';

const router = Router();

router.get('/products/search', searchProducts);
router.get('/products/:id/stock', getStockLevel);
router.get('/patients/:id', getPatient);
router.post('/transactions/pay', protect, processPayment);
router.post('/transactions/preallocate', preallocateTransaction);

// Sales history endpoints
router.get('/sales', protect, getSalesHistory);
router.get('/sales/stats/summary', protect, getSalesStats);
router.get('/sales/cashiers', protect, getCashiers);
router.get('/sales/:id', protect, getSaleDetails);
router.delete('/sales/:id', protect, voidSale);

// Reports endpoints
router.get('/reports/sales-by-product', protect, getSalesByProduct);
router.get('/reports/sales-by-category', protect, getSalesByCategory);
router.get('/reports/sales-by-time-period', protect, getSalesByTimePeriod);
router.get('/reports/sales-by-subcategory', protect, getSalesBySubcategory);
router.get('/reports/hourly-sales', protect, getHourlySales);
router.get('/reports/inventory-alerts', protect, getInventoryAlerts);

export default router;
