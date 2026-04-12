import { Router } from 'express';
import { pool } from '../../config/database.js';
import { 
  getPatientActivity, 
  getPatientHealthTips, 
  getPatientAppointments, 
  bookAppointment, 
  cancelAppointment, 
  getDoctorTimeSlotsForDate, 
  getDoctorAvailability, 
  getDoctorExceptionDates, 
  checkPatientEmail,
  // New dependent patient management functions
  getMyPatients,
  getPatientById,
  createDependentPatient,
  updatePatient,
  deletePatient,
  checkPatientProfileCompletion,
  getPrimaryPatient,
  getLatestPatientVitalsForPatient,
  getMyMedicalRecords,
  rescheduleAppointment
} from '../modules/patient/patient.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/activity', protect, getPatientActivity);
router.get('/health-tips', protect, getPatientHealthTips);
router.get('/appointments', protect, getPatientAppointments);
router.post('/appointments', protect, bookAppointment);
router.patch('/appointments/:id', protect, rescheduleAppointment);
router.patch('/appointments/:id/reschedule', protect, rescheduleAppointment);
router.delete('/appointments/:id', protect, cancelAppointment);
router.get('/check-email', checkPatientEmail);
router.get('/patients/:patientId/vitals/latest', protect, getLatestPatientVitalsForPatient);
router.get('/medical-records', protect, getMyMedicalRecords);

// Patient-facing alias for doctor time slots
// Get available doctors for patients
router.get('/doctors', protect, async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT 
        d.id,
        d.user_id as "userId",
        d.first_name as "firstName",
        d.last_name as "lastName",
        u.email,
        d.phone_number as "phoneNumber",
        d.specialization,
        u.profile_picture_url as "profilePictureUrl",
        d.bio,
        d.consultation_fee as "consultationFee",
        d.clinic,
        COALESCE(qc.waiting_count, 0)::int as "waitingCount",
        EXISTS (
          SELECT 1 FROM doctor_exceptions 
          WHERE doctor_id = d.id 
            AND exception_date = CURRENT_DATE 
            AND is_closed = true
        ) as "isClosedToday"
      FROM doctors d
      JOIN users u ON d.user_id = u.id
      LEFT JOIN (
        SELECT doctor_id, COUNT(*) as waiting_count
        FROM queue
        WHERE status IN ('WAITING', 'ARRIVED', 'CALLING', 'SERVING')
          AND queue_date = CURRENT_DATE
        GROUP BY doctor_id
      ) qc ON qc.doctor_id = d.id
      WHERE u.role = 'DOCTOR' AND u.is_active = true
      ORDER BY d.first_name, d.last_name, d.id
    `);
    
    // Normalize data to ensure consistent format
    const normalizedDoctors = rows.map((row: any) => ({
      id: String(row.id),
      userId: row.userId ? String(row.userId) : String(row.id),
      firstName: row.firstName || '',
      lastName: row.lastName || '',
      email: row.email || '',
      phoneNumber: row.phoneNumber || '',
      specialization: row.specialization || 'General',
      profilePictureUrl: row.profilePictureUrl || null,
      bio: row.bio || null,
      consultationFee: row.consultationFee || 0,
      clinic: row.clinic || null,
      roomNumber: '204', // Default room number (not in database schema)
      isAvailable: row.isClosedToday ? false : true,
      waitingCount: row.waitingCount || 0,
      status: row.isClosedToday ? 'Busy' : (row.waitingCount >= 10 ? 'Busy' : (row.waitingCount >= 5 ? 'Limited Slots' : 'Accepting'))
    }));
    
    res.json({ doctors: normalizedDoctors });
  } catch (error: any) {
    console.error('❌ Error fetching doctors:', error);
    console.error('❌ Error details:', {
      message: error.message,
      code: error.code,
      detail: error.detail,
      hint: error.hint
    });
    
    // Check if it's a database connection error
    if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND' || error.message.includes('connect ECONNREFUSED')) {
      // Return mock data when database is not available - normalized format
      const mockDoctors = [
        {
          id: 'mock-doctor-1',
          userId: 'mock-user-1',
          firstName: 'John',
          lastName: 'Smith',
          email: 'john.smith@medisync.com',
          phoneNumber: '+1-555-0101',
          specialization: 'General',
          profilePictureUrl: null,
          bio: 'Experienced general practitioner with 10+ years of experience.',
          consultationFee: 150.00,
          clinic: null,
          roomNumber: '204',
          isAvailable: true,
          waitingCount: 0,
          status: 'Accepting'
        },
        {
          id: 'mock-doctor-2',
          userId: 'mock-user-2',
          firstName: 'Sarah',
          lastName: 'Johnson',
          email: 'sarah.johnson@medisync.com',
          phoneNumber: '+1-555-0102',
          specialization: 'Cardiology',
          profilePictureUrl: null,
          bio: 'Cardiologist specializing in heart disease prevention and treatment.',
          consultationFee: 200.00,
          clinic: null,
          roomNumber: '205',
          isAvailable: true,
          waitingCount: 0,
          status: 'Accepting'
        },
        {
          id: 'mock-doctor-3',
          userId: 'mock-user-3',
          firstName: 'Michael',
          lastName: 'Brown',
          email: 'michael.brown@medisync.com',
          phoneNumber: '+1-555-0103',
          specialization: 'Pediatrics',
          profilePictureUrl: null,
          bio: 'Pediatrician dedicated to children\'s health and development.',
          consultationFee: 175.00,
          clinic: null,
          roomNumber: '206',
          isAvailable: true,
          waitingCount: 0,
          status: 'Accepting'
        }
      ];
      
      res.json({ doctors: mockDoctors });
    } else {
      res.status(500).json({ message: 'Failed to fetch doctors', error: error.message });
    }
  }
});

router.get('/doctors/:doctorId/time-slots', protect, getDoctorTimeSlotsForDate);
router.get('/doctors/:doctorId/availability', protect, getDoctorAvailability);
router.get('/doctors/:doctorId/exceptions', getDoctorExceptionDates);

// ========== DEPENDENT PATIENT MANAGEMENT ROUTES ==========
router.get('/my-patients', protect, getMyPatients);
router.get('/primary', protect, getPrimaryPatient);
router.get('/:patientId', protect, getPatientById);
router.post('/dependents', protect, createDependentPatient);
router.put('/:patientId', protect, updatePatient);
router.delete('/:patientId', protect, deletePatient);
router.get('/:patientId/profile-completion', protect, checkPatientProfileCompletion);

export default router;
