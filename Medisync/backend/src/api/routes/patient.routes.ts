import { Router } from 'express';
import { getPatientActivity, getPatientHealthTips, getPatientAppointments } from '../controllers/patient.controller';
import { protect } from '../middleware/auth.middleware';

const router = Router();

router.get('/activity', protect, getPatientActivity);
router.get('/health-tips', protect, getPatientHealthTips);
router.get('/appointments', protect, getPatientAppointments);

export default router;
