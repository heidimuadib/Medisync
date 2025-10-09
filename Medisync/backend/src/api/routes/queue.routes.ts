import { Router } from 'express';
import { 
  getDoctorQueue, 
  advanceQueue, 
  getWalkInQueue, 
  getScheduledQueue,
  addPatientToWalkInQueue,
  removePatientFromQueue,
  getPatientQueueStatus,
  getQueueStats,
  debugQueueStatus,
  testQueueSystem,
  testDoctorInfo,
  testQueueStatusUpdate,
  testGlobalQueueUpdate,
  markCurrentPatientAsFinished,
  getPatientWalkInHistory,
  callNextPatientWithConfirm,
  patientConfirmAttendance,
  getStaffQueue
} from '../modules/queue/queue.controller';
import { protect } from '../middleware/auth.middleware';

const router = Router();

// Test endpoints (no authentication required for debugging)
router.get('/test', testQueueSystem);
router.get('/test-doctor-info', testDoctorInfo);
router.post('/test-queue-status-update', testQueueStatusUpdate);
router.post('/test-global-update', testGlobalQueueUpdate);

// Test endpoint for walk-in queue (no authentication required for debugging)
router.post('/test-patient/walk-in', (req, res) => {
  res.json({ 
    message: 'Test walk-in endpoint working',
    body: req.body,
    timestamp: new Date().toISOString()
  });
});

// Migration endpoint to create patient profiles for existing users
router.post('/migrate-patient-profiles', async (req, res) => {
  try {
    const { pool } = await import('../../config/database');
    
    // Find all users with PATIENT role who don't have patient profiles
    const result = await pool.query(`
      SELECT u.id, u.email, u.first_name, u.last_name 
      FROM users u 
      LEFT JOIN patients p ON u.id = p.user_id 
      WHERE u.role = 'PATIENT' AND p.user_id IS NULL
    `);
    
    const usersToMigrate = result.rows;
    let migratedCount = 0;
    
    for (const user of usersToMigrate) {
      try {
        await pool.query(
          'INSERT INTO patients (user_id, date_of_birth, gender, address) VALUES ($1, $2, $3, $4)',
          [user.id, '1990-01-01', 'OTHER', 'Address not provided']
        );
        migratedCount++;
        console.log(`Created patient profile for user: ${user.email}`);
      } catch (error) {
        console.error(`Failed to create patient profile for user ${user.email}:`, error);
      }
    }
    
    res.json({
      message: `Migration completed. Created ${migratedCount} patient profiles out of ${usersToMigrate.length} users.`,
      migratedCount,
      totalUsers: usersToMigrate.length
    });
  } catch (error: any) {
    console.error('Migration error:', error);
    res.status(500).json({ message: 'Migration failed', error: error.message });
  }
});

// Debug endpoint to check user data
router.get('/debug-user/:userId', async (req, res) => {
  try {
    const { pool } = await import('../../config/database');
    const { userId } = req.params;
    
    console.log('Debugging user ID:', userId);
    console.log('User ID type:', typeof userId);
    
    // Check if user exists
    const userResult = await pool.query('SELECT * FROM users WHERE id = $1', [userId]);
    console.log('User query result:', userResult.rows);
    
    // Check if patient exists
    const patientResult = await pool.query('SELECT * FROM patients WHERE user_id = $1', [userId]);
    console.log('Patient query result:', patientResult.rows);
    
    res.json({
      userId,
      userExists: userResult.rowCount > 0,
      userData: userResult.rows[0] || null,
      patientExists: patientResult.rowCount > 0,
      patientData: patientResult.rows[0] || null
    });
  } catch (error: any) {
    console.error('Debug error:', error);
    res.status(500).json({ message: 'Debug failed', error: error.message });
  }
});

// Debug endpoint to list all users
router.get('/debug-all-users', async (req, res) => {
  try {
    const { pool } = await import('../../config/database');
    
    // Get all users
    const usersResult = await pool.query('SELECT id, email, first_name, last_name, role, created_at FROM users ORDER BY created_at DESC LIMIT 10');
    
    // Get all patients
    const patientsResult = await pool.query('SELECT user_id, date_of_birth, gender FROM patients ORDER BY created_at DESC LIMIT 10');
    
    res.json({
      totalUsers: usersResult.rowCount,
      users: usersResult.rows,
      totalPatients: patientsResult.rowCount,
      patients: patientsResult.rows
    });
  } catch (error: any) {
    console.error('Debug all users error:', error);
    res.status(500).json({ message: 'Debug failed', error: error.message });
  }
});

// Doctor queue management routes
router.get('/doctor/:doctorId', protect, getDoctorQueue);
router.get('/doctor/:doctorId/walk-in', protect, getWalkInQueue);
router.get('/doctor/:doctorId/scheduled', protect, getScheduledQueue);
router.post('/doctor/:doctorId/next', protect, advanceQueue);
router.post('/doctor/:doctorId/call-with-confirm', protect, callNextPatientWithConfirm);
router.post('/doctor/:doctorId/finish', protect, markCurrentPatientAsFinished);
router.get('/doctor/:doctorId/stats', protect, getQueueStats);
router.get('/doctor/:doctorId/debug', protect, debugQueueStatus);

// Patient queue operations
router.post('/patient/walk-in', protect, addPatientToWalkInQueue);
router.post('/patient/leave', protect, removePatientFromQueue);
router.post('/patient/confirm', protect, patientConfirmAttendance);
router.get('/patient/status', protect, getPatientQueueStatus);
router.get('/patient/walk-in-history', protect, getPatientWalkInHistory);

// Staff queue management
router.get('/staff/queue', protect, getStaffQueue);

export default router;