import { Router } from 'express';
import { getDashboardStats, getRecentUsers, getAllUsers, createUser, updateUser, deleteUser, getUserById, getDoctorAvailability, toggleDoctorAvailability, batchUpdateDoctorAvailability } from '../modules/admin/admin.controller';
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

// Doctor availability management routes
router.get('/doctor-availability/:doctorId', protect, getDoctorAvailability);
router.post('/doctor-availability/:doctorId/toggle', protect, toggleDoctorAvailability);
router.post('/doctor-availability/:doctorId/batch', protect, batchUpdateDoctorAvailability);

export default router;
