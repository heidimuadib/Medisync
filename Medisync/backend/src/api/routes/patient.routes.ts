import { Router } from 'express';
import { pool } from '../../config/database';
import { getPatientActivity, getPatientHealthTips, getPatientAppointments, bookAppointment, cancelAppointment, getDoctorTimeSlotsForDate, getDoctorAvailability, getDoctorExceptionDates } from '../modules/patient/patient.controller';
import { protect } from '../middleware/auth.middleware';

const router = Router();

router.get('/activity', protect, getPatientActivity);
router.get('/health-tips', protect, getPatientHealthTips);
router.get('/appointments', protect, getPatientAppointments);
router.post('/appointments', protect, bookAppointment);
router.delete('/appointments/:id', protect, cancelAppointment);

// Patient-facing alias for doctor time slots
// Get available doctors for patients
router.get('/doctors', protect, async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT 
        d.id,
        d.user_id as userId,
        u.first_name as firstName,
        u.last_name as lastName,
        u.email,
        u.phone_number as phoneNumber,
        s.name as specialization,
        u.profile_picture_url as profilePictureUrl,
        d.bio,
        d.consultation_fee as consultationFee
      FROM doctors d
      JOIN users u ON d.user_id = u.id
      JOIN specializations s ON d.specialization_id = s.id
      WHERE u.role = 'DOCTOR'
      ORDER BY u.first_name, u.last_name
    `);
    
    res.json({ doctors: rows });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch doctors', error: error.message });
  }
});

router.get('/doctors/:doctorId/time-slots', protect, getDoctorTimeSlotsForDate);
router.get('/doctors/:doctorId/availability', protect, getDoctorAvailability);
router.get('/doctors/:doctorId/exceptions', getDoctorExceptionDates);

export default router;
