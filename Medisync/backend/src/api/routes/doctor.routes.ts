import { Router } from 'express';
import { getDoctorAppointments, getDoctorQueue, updateAppointmentStatus } from '../controllers/doctor.controller';
import { protect } from '../middleware/auth.middleware';

const router = Router();

router.get('/appointments', protect, getDoctorAppointments);
router.get('/queue', protect, getDoctorQueue);
router.patch('/appointments/:id/status', protect, updateAppointmentStatus);

export default router;
