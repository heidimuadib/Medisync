import { Router } from 'express';
import { getDashboardStats, getRecentUsers } from '../controllers/admin.controller';
import { protect } from '../middleware/auth.middleware';

const router = Router();

router.get('/dashboard/stats', protect, getDashboardStats);
router.get('/dashboard/recent-users', protect, getRecentUsers);

export default router;
