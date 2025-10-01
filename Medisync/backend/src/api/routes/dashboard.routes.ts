import { Router } from 'express';
import { getDashboardStats } from '../modules/dashboard/dashboard.controller';
import { protect } from '../middleware/auth.middleware';

const router = Router();

// This should be a protected route for admins
router.get('/stats', protect, getDashboardStats);

export default router;
