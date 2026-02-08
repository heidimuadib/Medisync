import { Router } from 'express';
import * as ReportsController from '../controllers/reports.controller.js';
import { protect, authorize } from '../../src/api/middleware/auth.middleware.js';

const router = Router();

router.use(protect);
router.use(authorize('SUPERADMIN', 'INVENTORY_ADMIN'));

router.get('/inventory-value', ReportsController.getInventoryValueReport);
router.get('/stockouts', ReportsController.getStockoutsReport);
router.get('/expiry', ReportsController.getExpiryReport);
router.get('/fast-slow-movers', ReportsController.getFastSlowMoversReport);
router.get('/supplier-performance', ReportsController.getSupplierPerformanceReport);
router.get('/inventory-turnover', ReportsController.getInventoryTurnoverReport);
router.get('/dashboard-kpis', ReportsController.getDashboardKPIs);

export default router;
