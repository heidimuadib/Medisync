import { Router } from 'express';
import { getPOSDashboardStats, getPOSSalesTrends, getPOSRecentTransactions, getSalesByHourToday } from '../controllers/pos-dashboard.controller.js';
import { protect } from '../../src/api/middleware/auth.middleware.js';

const router = Router();

// POS Dashboard routes - protected for ADMIN and POS_ADMIN
router.get('/stats', protect, getPOSDashboardStats);
router.get('/sales-trends', protect, getPOSSalesTrends);
router.get('/recent-transactions', protect, getPOSRecentTransactions);
router.get('/sales-by-hour-today', protect, getSalesByHourToday);

export default router;
