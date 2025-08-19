import { Router } from 'express';
import { getDoctorAppointments, getDoctorQueue } from '../controllers/doctor.controller';
import { protect } from '../middleware/auth.middleware';

const router = Router();

router.get('/appointments', protect, getDoctorAppointments);
router.get('/queue', protect, getDoctorQueue);

export default router;
