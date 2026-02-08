import { Router } from 'express';
import { getPOSDashboardStats, getPOSSalesTrends, getPOSRecentTransactions } from '../controllers/pos-dashboard.controller.js';
import { protect } from '../../src/api/middleware/auth.middleware.js';

const router = Router();

// POS Dashboard routes - protected for ADMIN and POS_ADMIN
router.get('/stats', protect, getPOSDashboardStats);
router.get('/sales-trends', protect, getPOSSalesTrends);
router.get('/recent-transactions', protect, getPOSRecentTransactions);

export default router;
