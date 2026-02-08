import { Router } from 'express';
import { getDashboardStats } from '../modules/dashboard/dashboard.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = Router();

// This should be a protected route for admins
router.get('/stats', protect, getDashboardStats);

export default router;
