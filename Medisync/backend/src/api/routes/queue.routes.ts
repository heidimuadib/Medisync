import { Router } from 'express';
import { getDoctorQueue, advanceQueue } from '../controllers/queue.controller';
import { protect } from '../middleware/auth.middleware';

const router = Router();

// These should be protected routes
router.get('/doctor/:doctorId', protect, getDoctorQueue);
router.post('/doctor/:doctorId/next', protect, advanceQueue);

export default router;