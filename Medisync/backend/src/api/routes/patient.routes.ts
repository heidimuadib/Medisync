import { Router } from 'express';
import { getPatientActivity, getPatientHealthTips, getPatientAppointments, bookAppointment, cancelAppointment, getDoctorTimeSlotsForDate } from '../controllers/patient.controller';
import { protect } from '../middleware/auth.middleware';

const router = Router();

router.get('/activity', protect, getPatientActivity);
router.get('/health-tips', protect, getPatientHealthTips);
router.get('/appointments', protect, getPatientAppointments);
router.post('/appointments', protect, bookAppointment);
router.delete('/appointments/:id', protect, cancelAppointment);

// Patient-facing alias for doctor time slots
router.get('/doctors/:doctorId/time-slots', protect, getDoctorTimeSlotsForDate);

export default router;
