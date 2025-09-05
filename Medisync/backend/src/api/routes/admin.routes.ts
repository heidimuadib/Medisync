import { Router } from 'express';
import { getDashboardStats, getRecentUsers, getAllUsers, createUser, updateUser, deleteUser, getUserById } from '../controllers/admin.controller';
import { protect } from '../middleware/auth.middleware';

const router = Router();

router.get('/dashboard/stats', protect, getDashboardStats);
router.get('/dashboard/recent-users', protect, getRecentUsers);

// User management routes
router.get('/users', protect, getAllUsers);
router.get('/users/:id', protect, getUserById);
router.post('/users', protect, createUser);
router.put('/users/:id', protect, updateUser);
router.delete('/users/:id', protect, deleteUser);

export default router;
