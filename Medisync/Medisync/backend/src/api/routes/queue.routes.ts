import { Router } from 'express';
import { 
  getDoctorQueue, 
  getWalkInQueue, 
  getScheduledQueue,
  addPatientToWalkInQueue,
  removePatientFromQueue,
  getPatientQueueStatus,
  getPatientQueueList,
  getDoctorQueueForPatients,
  getQueueStats,
  debugQueueStatus,
  testQueueSystem,
  testDoctorInfo,
  testQueueStatusUpdate,
  testGlobalQueueUpdate,
  getPatientWalkInHistory,
  getStaffQueue,
  createStaffQueue,
  getPublicQueue
} from '../modules/queue/queue.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { socketService } from '../../services/socket.service.js';

const router = Router();

// Public route for clinic display board
router.get('/public-clinic-queue', getPublicQueue);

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

// Simple endpoint to list all doctors
router.get('/list-all-doctors', async (req, res) => {
  try {
    const { pool } = await import('../../config/database.js');
    
    const result = await pool.query(`
      SELECT d.user_id, d.first_name, d.last_name, u.email 
      FROM doctors d 
      JOIN users u ON d.user_id = u.id 
      WHERE u.role = 'DOCTOR' AND u.is_active = true
    `);
    
    res.json({
      count: result.rowCount,
      doctors: result.rows
    });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to list doctors', error: error.message });
  }
});

// Debug endpoint to see all queue entries for today
router.get('/debug-today-queue', async (req, res) => {
  try {
    const { pool } = await import('../../config/database.js');
    const result = await pool.query(`
      SELECT 
        qe.id,
        qe.queue_number,
        qe.status,
        qe.queue_type,
        qe.reason_for_visit,
        qe.queue_date,
        qe.created_at,
        p.first_name as patient_first_name,
        p.last_name as patient_last_name,
        d.first_name as doctor_first_name,
        d.last_name as doctor_last_name
      FROM queue qe
      LEFT JOIN patients p ON qe.patient_id = p.id
      LEFT JOIN doctors d ON qe.doctor_id = d.id
      WHERE qe.queue_date = CURRENT_DATE
      ORDER BY qe.created_at DESC
    `);
    res.json({ 
      message: 'Today\'s queue entries',
      count: result.rowCount,
      queueEntries: result.rows 
    });
  } catch (error: any) {
    console.error('Debug today queue error:', error);
    res.status(500).json({ message: 'Failed to get today\'s queue', error: error.message });
  }
});

// Debug endpoint to check specific doctor
router.get('/debug-doctor/:doctorUserId', async (req, res) => {
  try {
    const { pool } = await import('../../config/database.js');
    const { doctorUserId } = req.params;
    
    // Check if doctor exists
    const doctorResult = await pool.query('SELECT * FROM doctors WHERE user_id = $1', [doctorUserId]);
    
    // Check if user exists
    const userResult = await pool.query('SELECT * FROM users WHERE id = $1', [doctorUserId]);
    
    // Get all doctors to see what exists
    const allDoctorsResult = await pool.query('SELECT user_id, first_name, last_name FROM doctors');
    
    // Get all users with DOCTOR role
    const allDoctorUsersResult = await pool.query('SELECT id, email, role FROM users WHERE role = $1', ['DOCTOR']);
    
    res.json({
      doctorUserId,
      doctorExists: doctorResult.rowCount && doctorResult.rowCount > 0,
      doctorData: doctorResult.rows[0] || null,
      userExists: userResult.rowCount && userResult.rowCount > 0,
      userData: userResult.rows[0] || null,
      allDoctors: allDoctorsResult.rows,
      allDoctorUsers: allDoctorUsersResult.rows
    });
  } catch (error: any) {
    console.error('Debug doctor error:', error);
    res.status(500).json({ message: 'Debug failed', error: error.message });
  }
});

// Migration endpoint to create sample doctors for development
router.post('/migrate-sample-doctors', async (req, res) => {
  try {
    const { pool } = await import('../../config/database.js');
    
    // Check if the specific doctor the frontend is using exists
    const specificDoctorCheck = await pool.query('SELECT COUNT(*) as count FROM doctors WHERE user_id = $1', ['222f6f12-a07f-49d6-9ebb-fbff98e65074']);
    if (specificDoctorCheck.rows[0].count > 0) {
      return res.json({
        message: 'Target doctor already exists in database',
        count: specificDoctorCheck.rows[0].count
      });
    }
    
    // Create sample users first
    const sampleUsers = [
      {
        id: '222f6f12-a07f-49d6-9ebb-fbff98e65074',
        email: 'dr.john.smith@medisync.com',
        role: 'DOCTOR',
        profile_picture_url: null,
        is_active: true,
        is_email_verified: true,
        profile_completed: true
      },
      {
        id: '333f6f12-a07f-49d6-9ebb-fbff98e65075',
        email: 'dr.sarah.johnson@medisync.com',
        role: 'DOCTOR',
        profile_picture_url: null,
        is_active: true,
        is_email_verified: true,
        profile_completed: true
      },
      {
        id: '444f6f12-a07f-49d6-9ebb-fbff98e65076',
        email: 'dr.michael.brown@medisync.com',
        role: 'DOCTOR',
        profile_picture_url: null,
        is_active: true,
        is_email_verified: true,
        profile_completed: true
      }
    ];
    
    // Create sample doctors
    const sampleDoctors = [
      {
        user_id: '222f6f12-a07f-49d6-9ebb-fbff98e65074',
        first_name: 'John',
        last_name: 'Smith',
        phone_number: '+1-555-0101',
        specialization: 'General Medicine',
        license_number: 'MD-001',
        bio: 'Experienced general practitioner with 10+ years of experience.',
        consultation_fee: 150.00
      },
      {
        user_id: '333f6f12-a07f-49d6-9ebb-fbff98e65075',
        first_name: 'Sarah',
        last_name: 'Johnson',
        phone_number: '+1-555-0102',
        specialization: 'Cardiology',
        license_number: 'MD-002',
        bio: 'Cardiologist specializing in heart disease prevention and treatment.',
        consultation_fee: 200.00
      },
      {
        user_id: '444f6f12-a07f-49d6-9ebb-fbff98e65076',
        first_name: 'Michael',
        last_name: 'Brown',
        phone_number: '+1-555-0103',
        specialization: 'Pediatrics',
        license_number: 'MD-003',
        bio: 'Pediatrician dedicated to children\'s health and development.',
        consultation_fee: 175.00
      }
    ];
    
    let createdUsers = 0;
    let createdDoctors = 0;
    
    // Insert users
    for (const user of sampleUsers) {
      try {
        await pool.query(
          'INSERT INTO users (id, email, role, profile_picture_url, is_active, is_email_verified, profile_completed) VALUES ($1, $2, $3, $4, $5, $6, $7)',
          [user.id, user.email, user.role, user.profile_picture_url, user.is_active, user.is_email_verified, user.profile_completed]
        );
        createdUsers++;
      } catch (error) {
        console.error(`Failed to create user ${user.email}:`, error);
      }
    }
    
    // Insert doctors
    for (const doctor of sampleDoctors) {
      try {
        await pool.query(
          'INSERT INTO doctors (user_id, first_name, last_name, phone_number, specialization, license_number, bio, consultation_fee) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
          [doctor.user_id, doctor.first_name, doctor.last_name, doctor.phone_number, doctor.specialization, doctor.license_number, doctor.bio, doctor.consultation_fee]
        );
        createdDoctors++;
      } catch (error) {
        console.error(`Failed to create doctor ${doctor.first_name} ${doctor.last_name}:`, error);
      }
    }
    
    res.json({
      message: `Migration completed. Created ${createdUsers} users and ${createdDoctors} doctors.`,
      createdUsers,
      createdDoctors
    });
  } catch (error: any) {
    console.error('Migration error:', error);
    res.status(500).json({ message: 'Migration failed', error: error.message });
  }
});

// Migration endpoint to create patient profiles for existing users
router.post('/migrate-patient-profiles', async (req, res) => {
  try {
    const { pool } = await import('../../config/database.js');
    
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
    const { pool } = await import('../../config/database.js');
    const { userId } = req.params;
    
    // Check if user exists
    const userResult = await pool.query('SELECT * FROM users WHERE id = $1', [userId]);
    
    // Check if patient exists
    const patientResult = await pool.query('SELECT * FROM patients WHERE user_id = $1', [userId]);
    
    res.json({
      userId,
      userExists: userResult.rowCount && userResult.rowCount > 0,
      userData: userResult.rows[0] || null,
      patientExists: patientResult.rowCount && patientResult.rowCount > 0,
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
    const { pool } = await import('../../config/database.js');
    
    // Get all users
    const usersResult = await pool.query('SELECT id, email, role, created_at FROM users ORDER BY created_at DESC LIMIT 10');
    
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
router.get('/doctor/:doctorId/stats', protect, getQueueStats);
router.get('/doctor/:doctorId/debug', protect, debugQueueStatus);

// Patient queue operations
router.post('/patient/walk-in', protect, addPatientToWalkInQueue);
router.post('/patient/leave', protect, removePatientFromQueue);
router.get('/patient/status', protect, getPatientQueueStatus);
router.get('/patient/queue-list', protect, getPatientQueueList);
router.get('/patient/walk-in-history', protect, getPatientWalkInHistory);

// Public queue view for patients (to see queue before joining)
router.get('/doctor/:doctorId/queue-for-patients', protect, getDoctorQueueForPatients);

// Staff queue management
router.get('/staff/queue', protect, getStaffQueue);
router.post('/staff', protect, createStaffQueue);

// Queue management endpoints (delegated to staff controller)
router.post('/staff/queue/:queueEntryId/mark-arrived', protect, async (req, res) => {
  try {
    const { markPatientAsArrived } = await import('../modules/staff/staff.controller.js');
    return await markPatientAsArrived(req, res);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to mark patient as arrived', error: error.message });
  }
});

router.post('/staff/queue/:queueEntryId/call', protect, async (req, res) => {
  try {
    const { callPatient } = await import('../modules/staff/staff.controller.js');
    return await callPatient(req, res);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to call patient', error: error.message });
  }
});

router.post('/staff/queue/:queueEntryId/recall', protect, async (req, res) => {
  try {
    const { recallPatient } = await import('../modules/staff/staff.controller.js');
    return await recallPatient(req, res);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to recall patient', error: error.message });
  }
});

router.post('/staff/queue/:queueEntryId/mark-no-show', protect, async (req, res) => {
  try {
    const { markPatientAsNoShow } = await import('../modules/staff/staff.controller.js');
    return await markPatientAsNoShow(req, res);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to mark patient as no show', error: error.message });
  }
});

router.post('/staff/queue/:queueId/skip', protect, async (req, res) => {
  try {
    const { queueId } = req.params;
    const { pool } = await import('../../config/database.js');
    const { socketService } = await import('../../services/socket.service.js');
    const { updateQueueStatus } = await import('../modules/queue/queue.model.js');
    
    // Get current queue entry
    const queueResult = await pool.query(
      'SELECT * FROM queue WHERE id = $1',
      [queueId]
    );
    
    if (queueResult.rowCount === 0) {
      return res.status(404).json({ message: 'Queue entry not found' });
    }
    
    const queueEntry = queueResult.rows[0];
    
    // Mark as SKIPPED (do not move to end) via model to set flag correctly
    await updateQueueStatus(queueId, 'SKIPPED', queueEntry.queue_type || 'walk-in');
    const result = await pool.query('SELECT * FROM queue WHERE id = $1', [queueId]);
    
    // Broadcast to doctor room and patient for real-time update
    try {
      const updated = result.rows[0];
      // Fetch doctor and patient user ids
      const patientResult = await pool.query(
        `SELECT user_id FROM patients WHERE id = $1`,
        [updated.patient_id]
      );
      const doctorResult = await pool.query(
        `SELECT user_id FROM doctors WHERE id = $1`,
        [updated.doctor_id]
      );
      const patientUserId = patientResult.rows[0]?.user_id;
      const doctorUserId = doctorResult.rows[0]?.user_id;

      if (doctorUserId) {
        await socketService.broadcastQueueStatusUpdate({
          queueId: updated.id,
          patientId: patientUserId,
          doctorId: doctorUserId,
          status: 'SKIPPED',
          queueNumber: updated.queue_number,
          patientName: updated.patient_name || 'Unknown',
          doctorName: doctorResult.rows[0]?.first_name + ' ' + doctorResult.rows[0]?.last_name || 'Unknown',
          queueType: updated.queue_type,
          timestamp: new Date().toISOString()
        });

        // Broadcast full queue update to doctor
        const { getDoctorQueue } = await import('../modules/doctor/doctor.service.js');
        const { io } = await import('../../server.js');
        const fullQueue = await getDoctorQueue(doctorUserId);
        io.to(`queue:doctor:${doctorUserId}`).emit('queue:updated', fullQueue);
      }
      if (patientUserId) {
        // Notify the specific patient their status changed
        const { io } = await import('../../server.js');
        io.to(`queue:patient:${patientUserId}`).emit('queue:patient_updated', {
          message: 'You were skipped. Please be ready for recall.',
          status: 'SKIPPED',
          queueNumber: updated.queue_number,
          queueId: updated.id
        });
      }
    } catch (socketErr) {
      console.error('Socket error in skip:', socketErr);
    }

    res.json({
      message: 'Patient skipped - will be called again later',
      queueEntry: result.rows[0]
    });
  } catch (error: any) {
    console.error('Error skipping patient:', error);
    res.status(500).json({ message: 'Failed to skip patient', error: error.message });
  }
});

router.post('/staff/queue/:queueId/rejoin', protect, async (req, res) => {
  try {
    const { rejoinQueue } = await import('../modules/queue/queue.controller.js');
    return await rejoinQueue(req, res);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to rejoin queue', error: error.message });
  }
});

router.post('/staff/queue/:queueId/start-consultation', protect, async (req, res) => {
  try {
    const { queueId } = req.params;
    const { pool } = await import('../../config/database.js');
    const { socketService } = await import('../../services/socket.service.js');
    
    // Check current entry exists and status
    const existingQ = await pool.query('SELECT id, status, doctor_id, patient_id, queue_number, queue_type FROM queue WHERE id = $1', [queueId]);
    if (existingQ.rowCount === 0) {
      return res.status(404).json({ message: 'Queue entry not found' });
    }
    const cur = existingQ.rows[0];

    // Only allow if current status is ARRIVED or CALLING
    if (cur.status !== 'ARRIVED' && cur.status !== 'CALLING') {
      return res.status(400).json({ message: 'You can only start consultation if patient is ARRIVED or CALLED.' });
    }

    await pool.query(
      `UPDATE queue
       SET status = 'DONE',
           consultation_end_time = COALESCE(consultation_end_time, NOW()),
           updated_at = NOW()
       WHERE doctor_id = $1
         AND status = 'SERVING'
         AND queue_date < CURRENT_DATE`,
      [cur.doctor_id]
    );

    // Only allow if NO other SERVING for this doctor today
    const servingExists = await pool.query(
      `SELECT id FROM queue 
       WHERE doctor_id = $1 
         AND status = $2 
         AND queue_date = CURRENT_DATE`,
      [cur.doctor_id, 'SERVING']
    );
    if (servingExists.rowCount && servingExists.rowCount > 0) {
      return res.status(400).json({ message: 'Finish the current consultation before starting a new one.' });
    }

    // Update to SERVING using proper function to preserve was_arrived_before_skip flag
    const { updateQueueStatus } = await import('../modules/queue/queue.model.js');
    await updateQueueStatus(queueId, 'SERVING', 'walk-in');
    
    // Update consultation start time separately
    const result = await pool.query(
      'UPDATE queue SET consultation_start_time = NOW(), updated_at = NOW() WHERE id = $1 RETURNING *',
      [queueId]
    );
    const updated = result.rows[0];
    // Fetch doctor/patient names for the broadcast
    const patientResult = await pool.query(
      `SELECT p.first_name, p.last_name, p.user_id as patient_user_id FROM patients p WHERE p.id = $1`,
      [updated.patient_id]
    );
    const doctorResult = await pool.query(
      `SELECT d.first_name, d.last_name, d.user_id as doctor_user_id FROM doctors d WHERE d.id = $1`,
      [updated.doctor_id]
    );
    if (patientResult.rowCount && patientResult.rowCount > 0 && doctorResult.rowCount && doctorResult.rowCount > 0) {
      const patient = patientResult.rows[0];
      const doctor = doctorResult.rows[0];
      // Broadcast queue status update
      await socketService.broadcastQueueStatusUpdate({
        queueId: updated.id,
        patientId: patient.patient_user_id,
        doctorId: doctor.doctor_user_id,
        status: 'SERVING',
        queueNumber: updated.queue_number,
        patientName: `${patient.first_name} ${patient.last_name}`,
        doctorName: `${doctor.first_name} ${doctor.last_name}`,
        queueType: updated.queue_type,
        timestamp: new Date().toISOString()
      });

      // Broadcast full queue update to doctor
      try {
        const { getDoctorQueue } = await import('../modules/doctor/doctor.service.js');
        const { io } = await import('../../server.js');
        const fullQueue = await getDoctorQueue(doctor.doctor_user_id);
        io.to(`queue:doctor:${doctor.doctor_user_id}`).emit('queue:updated', fullQueue);
      } catch (err) {
        console.error('Socket error in start-consultation:', err);
      }
    }
    res.json({ 
      message: 'Consultation started', 
      queueEntry: updated
    });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to start consultation', error: error.message });
  }
});

router.post('/staff/queue/:queueId/finish', protect, async (req, res) => {
  try {
    const { queueId } = req.params;
    const { pool } = await import('../../config/database.js');
    const { socketService } = await import('../../services/socket.service.js');
    
    // Update queue status to DONE using proper function to preserve was_arrived_before_skip flag
    const { updateQueueStatus } = await import('../modules/queue/queue.model.js');
    await updateQueueStatus(queueId, 'DONE', 'walk-in');
    
    // Update consultation end time separately
    const result = await pool.query(
      'UPDATE queue SET consultation_end_time = NOW(), updated_at = NOW() WHERE id = $1 RETURNING *',
      [queueId]
    );
    
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Queue entry not found' });
    }
    
    const updated = result.rows[0];
    
    // Fetch doctor/patient names for the broadcast
    const patientResult = await pool.query(
      `SELECT p.first_name, p.last_name, p.user_id as patient_user_id FROM patients p WHERE p.id = $1`,
      [updated.patient_id]
    );
    const doctorResult = await pool.query(
      `SELECT d.first_name, d.last_name, d.user_id as doctor_user_id FROM doctors d WHERE d.id = $1`,
      [updated.doctor_id]
    );
    
    if (patientResult.rowCount && patientResult.rowCount > 0 && doctorResult.rowCount && doctorResult.rowCount > 0) {
      const patient = patientResult.rows[0];
      const doctor = doctorResult.rows[0];
      
      // Broadcast queue status update so NOW SERVING is removed in real-time
      await socketService.broadcastQueueStatusUpdate({
        queueId: updated.id,
        patientId: patient.patient_user_id,
        doctorId: doctor.doctor_user_id,
        status: 'DONE',
        queueNumber: updated.queue_number,
        patientName: `${patient.first_name} ${patient.last_name}`,
        doctorName: `${doctor.first_name} ${doctor.last_name}`,
        queueType: updated.queue_type,
        timestamp: new Date().toISOString()
      });

      // Broadcast full queue update to doctor
      try {
        const { getDoctorQueue } = await import('../modules/doctor/doctor.service.js');
        const { io } = await import('../../server.js');
        const fullQueue = await getDoctorQueue(doctor.doctor_user_id);
        io.to(`queue:doctor:${doctor.doctor_user_id}`).emit('queue:updated', fullQueue);
      } catch (err) {
        console.error('Socket error in finish:', err);
      }

      // ── Bridge: Update linked appointment to COMPLETED ──
      // If this queue entry was created from an appointment, mark it as done
      if (updated.appointment_id) {
        try {
          const appointmentUpdate = await pool.query(
            `UPDATE appointments SET status = 'COMPLETED', updated_at = NOW() WHERE id = $1 RETURNING *`,
            [updated.appointment_id]
          );
          
          if (appointmentUpdate.rowCount && appointmentUpdate.rowCount > 0) {
            const completedAppointment = appointmentUpdate.rows[0];
            console.log(`✅ Appointment ${updated.appointment_id} marked as COMPLETED (consultation finished)`);
            
            // Broadcast appointment:updated so doctor/patient/staff calendars update in real-time
            const { io } = await import('../../server.js');
            const appointmentPayload = {
              appointment: {
                id: completedAppointment.id,
                status: 'COMPLETED',
                appointmentDate: completedAppointment.appointment_date,
                patient: {
                  userId: patient.patient_user_id,
                  firstName: patient.first_name,
                  lastName: patient.last_name,
                },
                doctor: {
                  userId: doctor.doctor_user_id,
                  firstName: doctor.first_name,
                  lastName: doctor.last_name,
                },
              }
            };
            
            // Emit to all relevant rooms
            io.to('staff').emit('appointment:updated', appointmentPayload);
            io.to('staff:all').emit('appointment:updated', appointmentPayload);
            io.to('appointments').emit('appointment:updated', appointmentPayload);
            io.to(`queue:doctor:${doctor.doctor_user_id}`).emit('appointment:updated', appointmentPayload);
            io.to(`queue:patient:${patient.patient_user_id}`).emit('appointment:updated', appointmentPayload);
            // Also emit globally for any listeners
            io.emit('appointment:global_update', appointmentPayload);
          }
        } catch (aptErr) {
          console.error('Failed to update linked appointment to COMPLETED:', aptErr);
          // Don't fail the whole request — queue is already done
        }
      }
    }
    
    res.json({ 
      message: 'Consultation finished', 
      queueEntry: updated
    });
  } catch (error: any) {
    console.error('Error finishing consultation:', error);
    res.status(500).json({ message: 'Failed to finish consultation', error: error.message });
  }
});

// Test endpoint for staff queue (no authentication required for debugging)
router.get('/test-staff-queue', async (req, res) => {
  try {
    const { pool } = await import('../../config/database.js');
    
    // Check database current date
    const dbDateResult = await pool.query('SELECT CURRENT_DATE as db_date, NOW() as db_now');
    const dbDate = dbDateResult.rows[0].db_date;
    const dbNow = dbDateResult.rows[0].db_now;
    
    // Get today's date in YYYY-MM-DD format (application timezone)
    const today = new Date().toISOString().split('T')[0];
    
    const result = await pool.query(`
      SELECT 
        qe.id,
        qe.queue_number,
        qe.status,
        qe.queue_type,
        qe.reason_for_visit,
        qe.queue_date,
        qe.created_at,
        p.first_name as patient_first_name,
        p.last_name as patient_last_name,
        d.first_name as doctor_first_name,
        d.last_name as doctor_last_name
      FROM queue qe
      LEFT JOIN patients p ON qe.patient_id = p.id
      LEFT JOIN doctors d ON qe.doctor_id = d.id
      WHERE qe.queue_date = $1
      ORDER BY qe.created_at DESC
    `, [today]);
    
    // Also get all queue entries to see what dates exist
    const allEntriesResult = await pool.query(`
      SELECT queue_date, COUNT(*) as count 
      FROM queue 
      GROUP BY queue_date 
      ORDER BY queue_date DESC
    `);
    
    // Update existing queue entry to today's date for testing
    const todayFormatted = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format
    // Update the specific queue entry we found
    const updateResult = await pool.query(
      'UPDATE queue SET queue_date = $1 WHERE id = $2', 
      [todayFormatted, result.rows[0]?.id]
    );
    
    // Query again after the update
    const updatedResult = await pool.query(`
      SELECT 
        qe.id,
        qe.queue_number,
        qe.status,
        qe.queue_type,
        qe.reason_for_visit,
        qe.queue_date,
        qe.created_at,
        p.first_name as patient_first_name,
        p.last_name as patient_last_name,
        d.first_name as doctor_first_name,
        d.last_name as doctor_last_name
      FROM queue qe
      LEFT JOIN patients p ON qe.patient_id = p.id
      LEFT JOIN doctors d ON qe.doctor_id = d.id
      WHERE qe.queue_date = $1
      ORDER BY qe.created_at DESC
    `, [today]);
    
    res.json({ 
      message: 'Test staff queue (no auth) - UPDATED',
      count: updatedResult.rowCount,
      queueEntries: updatedResult.rows,
      currentDate: new Date().toISOString().split('T')[0],
      dbCurrentDate: dbDate,
      dbNow: dbNow,
      allQueueDates: allEntriesResult.rows,
      updatedExistingEntry: true
    });
  } catch (error: any) {
    console.error('Test staff queue error:', error);
    res.status(500).json({ message: 'Failed to get test staff queue', error: error.message });
  }
});

// Test endpoint to create a new queue entry with today's date
router.post('/test-create-queue-entry', async (req, res) => {
  try {
    const { pool } = await import('../../config/database.js');
    
    // Get today's date in YYYY-MM-DD format (application timezone)
    const today = new Date().toISOString().split('T')[0];
    
    // Get a patient and doctor for testing
    const patientResult = await pool.query('SELECT id FROM patients LIMIT 1');
    const doctorResult = await pool.query('SELECT id FROM doctors LIMIT 1');
    
    if (patientResult.rows.length === 0 || doctorResult.rows.length === 0) {
      return res.status(400).json({ message: 'No patients or doctors found for testing' });
    }
    
    const patientId = patientResult.rows[0].id;
    const doctorId = doctorResult.rows[0].id;
    
    // Get next queue number for today
    const queueNumberResult = await pool.query('SELECT get_next_queue_number($1, $2) as next_number', [doctorId, today]);
    const nextQueueNumber = queueNumberResult.rows[0].next_number;
    
    // Insert new queue entry with today's date
    const insertResult = await pool.query(
      `INSERT INTO queue (patient_id, doctor_id, queue_type, queue_date, queue_number, status, reason_for_visit, created_at, updated_at)
       VALUES ($1, $2, 'walk-in', $3, $4, 'WAITING', 'Test queue entry', NOW(), NOW())
       RETURNING id, queue_date, queue_number`,
      [patientId, doctorId, today, nextQueueNumber]
    );
    
    res.json({
      message: 'Test queue entry created',
      queueEntry: insertResult.rows[0],
      today: today,
      success: true
    });
  } catch (error: any) {
    console.error('Test create queue entry error:', error);
    res.status(500).json({ message: 'Failed to create test queue entry', error: error.message });
  }
});

// Auto-join appointments to queue for today
router.post('/auto-join-appointments', async (req, res) => {
  try {
    const { pool } = await import('../../config/database.js');
    
    // Get today's date in YYYY-MM-DD format (application timezone)
    const today = new Date().toISOString().split('T')[0];
    
    // Find appointments scheduled for today that are not yet in queue
    const appointmentsResult = await pool.query(`
      SELECT 
        a.id as appointment_id,
        a.patient_id,
        a.doctor_id,
        a.appointment_date,
        a.reason_for_visit,
        a.status as appointment_status,
        p.first_name,
        p.last_name,
        d.first_name as doctor_first_name,
        d.last_name as doctor_last_name
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN doctors d ON a.doctor_id = d.id
      WHERE a.appointment_date = $1
        AND a.status = 'APPROVED'
        AND NOT EXISTS (
          SELECT 1 FROM queue q 
          WHERE q.appointment_id = a.id 
          AND q.queue_date = $1
        )
      ORDER BY a.appointment_date ASC
    `, [today]);
    
    const autoJoinedAppointments = [];
    
    for (const appointment of appointmentsResult.rows) {
      try {
        // Get next queue number for this doctor
        const queueNumberResult = await pool.query(
          'SELECT get_next_queue_number($1, $2) as next_number', 
          [appointment.doctor_id, today]
        );
        const nextQueueNumber = queueNumberResult.rows[0].next_number;
        
        // Add to queue
        const queueResult = await pool.query(`
          INSERT INTO queue (
            patient_id, doctor_id, appointment_id, queue_type, queue_date, 
            queue_number, status, reason_for_visit, created_at, updated_at
          )
          VALUES ($1, $2, $3, 'appointment', $4, $5, 'WAITING', $6, NOW(), NOW())
          RETURNING *
        `, [
          appointment.patient_id,
          appointment.doctor_id,
          appointment.appointment_id,
          today,
          nextQueueNumber,
          appointment.reason_for_visit || 'Scheduled appointment'
        ]);
        
        autoJoinedAppointments.push({
          appointmentId: appointment.appointment_id,
          patientName: `${appointment.first_name} ${appointment.last_name}`,
          doctorName: `${appointment.doctor_first_name} ${appointment.doctor_last_name}`,
          queueNumber: nextQueueNumber,
          queueEntry: queueResult.rows[0]
        });
        
      } catch (error: any) {
        console.error(`❌ Failed to auto-join appointment ${appointment.appointment_id}:`, error.message);
      }
    }
    
    res.json({
      message: `Auto-joined ${autoJoinedAppointments.length} appointments to queue`,
      today: today,
      autoJoinedAppointments: autoJoinedAppointments,
      totalFound: appointmentsResult.rowCount
    });
    
  } catch (error: any) {
    console.error('Auto-join appointments error:', error);
    res.status(500).json({ message: 'Failed to auto-join appointments', error: error.message });
  }
});

// Debug endpoint to test doctor name structure
router.get('/debug-doctor-names', async (req, res) => {
  try {
    const { pool } = await import('../../config/database.js');
    
    // Get today's date in YYYY-MM-DD format (application timezone)
    const today = new Date().toISOString().split('T')[0];
    
    const result = await pool.query(`
      SELECT 
        qe.id,
        qe.queue_number,
        qe.status,
        qe.queue_type,
        qe.reason_for_visit,
        qe.created_at,
        d.first_name as doctor_first_name,
        d.last_name as doctor_last_name,
        d.specialization as doctor_specialization
      FROM queue qe
      LEFT JOIN doctors d ON qe.doctor_id = d.id
      WHERE qe.queue_date = $1
      ORDER BY qe.created_at DESC
      LIMIT 1
    `, [today]);
    
    if (result.rows.length > 0) {
      const row = result.rows[0];
      const structuredResponse = {
        id: row.id,
        queueNumber: row.queue_number,
        status: row.status,
        type: row.queue_type,
        reasonForVisit: row.reason_for_visit,
        createdAt: row.created_at,
        doctor: {
          id: 'test-doctor-id',
          firstName: row.doctor_first_name,
          lastName: row.doctor_last_name,
          specialization: row.doctor_specialization
        }
      };
      
      res.json({
        message: 'Debug doctor names structure',
        rawRow: row,
        structuredResponse: structuredResponse,
        doctorNameTest: `${row.doctor_first_name} ${row.doctor_last_name}`
      });
    } else {
      res.json({
        message: 'No queue entries found for today',
        today: today
      });
    }
    
  } catch (error: any) {
    console.error('Debug doctor names error:', error);
    res.status(500).json({ message: 'Failed to debug doctor names', error: error.message });
  }
});

// Get all appointments (for staff)
router.get('/staff-appointments', async (req, res) => {
  try {
    const { pool } = await import('../../config/database.js');
    const { date, status, doctorId } = req.query;
    
    let query = `
      SELECT 
        a.id,
        TO_CHAR(a.appointment_date, 'YYYY-MM-DD') as appointment_date,
        a.status,
        a.reason_for_visit,
        a.created_at,
        p.first_name as patient_first_name,
        p.last_name as patient_last_name,
        pu.email as patient_email,
        p.phone_number as patient_phone,
        d.first_name as doctor_first_name,
        d.last_name as doctor_last_name,
        d.specialization
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN users pu ON p.user_id = pu.id
      JOIN doctors d ON a.doctor_id = d.id
      WHERE 1=1
    `;
    
    const params = [];
    let paramCount = 0;
    
    if (date) {
      paramCount++;
      query += ` AND a.appointment_date = $${paramCount}`;
      params.push(date);
    }
    
    if (status) {
      paramCount++;
      query += ` AND a.status = $${paramCount}`;
      params.push(status);
    }
    
    if (doctorId) {
      paramCount++;
      query += ` AND a.doctor_id = $${paramCount}`;
      params.push(doctorId);
    }
    
    query += ` ORDER BY a.appointment_date DESC`;
    
    const appointmentsResult = await pool.query(query, params);
    
    res.json({
      message: `Found ${appointmentsResult.rowCount} appointments`,
      appointments: appointmentsResult.rows
    });
    
  } catch (error: any) {
    console.error('Get staff appointments error:', error);
    res.status(500).json({ message: 'Failed to get staff appointments', error: error.message });
  }
});

// Mirror route to match mobile client expectation
router.get('/staff/appointments', protect, async (req, res) => {
  try {
    const { getAllAppointments } = await import('../modules/staff/staff.controller.js');
    return await getAllAppointments(req as any, res as any);
  } catch (error: any) {
    console.error('Get staff appointments (mirror) error:', error);
    res.status(500).json({ message: 'Failed to get staff appointments', error: error.message });
  }
});

// Staff can reschedule appointments
router.post('/reschedule-appointment/:appointmentId', async (req, res) => {
  try {
    const { pool } = await import('../../config/database.js');
    const { appointmentId } = req.params;
    const { newDate, reason } = req.body;
    
    const updateResult = await pool.query(`
      UPDATE appointments 
      SET appointment_date = $1, notes = $2, updated_at = NOW()
      WHERE id = $3
      RETURNING *
    `, [newDate, reason, appointmentId]);
    
    if (updateResult.rowCount === 0) {
      return res.status(404).json({ message: 'Appointment not found' });
    }
    
    res.json({
      message: 'Appointment rescheduled successfully',
      appointment: updateResult.rows[0]
    });
    
  } catch (error: any) {
    console.error('Reschedule appointment error:', error);
    res.status(500).json({ message: 'Failed to reschedule appointment', error: error.message });
  }
});

// Get doctor's appointments
router.get('/doctor-appointments/:doctorUserId', async (req, res) => {
  try {
    const { pool } = await import('../../config/database.js');
    const { doctorUserId } = req.params;
    
    const appointmentsResult = await pool.query(`
      SELECT 
        a.id,
        TO_CHAR(a.appointment_date, 'YYYY-MM-DD') as appointment_date,
        a.status,
        a.reason_for_visit,
        a.created_at,
        p.first_name as patient_first_name,
        p.last_name as patient_last_name,
        pu.email as patient_email,
        p.phone_number as patient_phone
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN users pu ON p.user_id = pu.id
      WHERE a.doctor_id = (
        SELECT id FROM doctors WHERE user_id = $1
      )
      ORDER BY a.appointment_date DESC
    `, [doctorUserId]);
    
    res.json({
      message: `Found ${appointmentsResult.rowCount} appointments`,
      appointments: appointmentsResult.rows
    });
    
  } catch (error: any) {
    console.error('Get doctor appointments error:', error);
    res.status(500).json({ message: 'Failed to get doctor appointments', error: error.message });
  }
});

// Update appointment status (for doctors)
router.post('/update-appointment-status/:appointmentId', async (req, res) => {
  try {
    const { pool } = await import('../../config/database.js');
    const { appointmentId } = req.params;
    const { status, notes } = req.body;
    
    const validStatuses = ['PENDING', 'APPROVED', 'IN_PROGRESS', 'REJECTED', 'CANCELLED', 'RESCHEDULED', 'NO_SHOW', 'COMPLETED'];
    
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }
    
    const updateResult = await pool.query(`
      UPDATE appointments 
      SET status = $1, notes = $2, updated_at = NOW()
      WHERE id = $3
      RETURNING *
    `, [status, notes, appointmentId]);
    
    if (updateResult.rowCount === 0) {
      return res.status(404).json({ message: 'Appointment not found' });
    }
    
    res.json({
      message: 'Appointment status updated successfully',
      appointment: updateResult.rows[0]
    });
    
  } catch (error: any) {
    console.error('Update appointment status error:', error);
    res.status(500).json({ message: 'Failed to update appointment status', error: error.message });
  }
});

// Get patient's appointments with option to cancel
router.get('/patient-appointments/:patientUserId', async (req, res) => {
  try {
    const { pool } = await import('../../config/database.js');
    const { patientUserId } = req.params;
    
    const appointmentsResult = await pool.query(`
      SELECT 
        a.id,
        TO_CHAR(a.appointment_date, 'YYYY-MM-DD') as appointment_date,
        a.status,
        a.reason_for_visit,
        a.created_at,
        d.first_name as doctor_first_name,
        d.last_name as doctor_last_name,
        d.specialization
      FROM appointments a
      JOIN doctors d ON a.doctor_id = d.id
      WHERE a.patient_id = (
        SELECT id FROM patients WHERE user_id = $1
      )
      ORDER BY a.appointment_date DESC
    `, [patientUserId]);
    
    res.json({
      message: `Found ${appointmentsResult.rowCount} appointments`,
      appointments: appointmentsResult.rows
    });
    
  } catch (error: any) {
    console.error('Get patient appointments error:', error);
    res.status(500).json({ message: 'Failed to get patient appointments', error: error.message });
  }
});

// Cancel an appointment
router.post('/cancel-appointment/:appointmentId', async (req, res) => {
  try {
    const { pool } = await import('../../config/database.js');
    const { appointmentId } = req.params;
    
    const updateResult = await pool.query(`
      UPDATE appointments 
      SET status = 'CANCELLED', updated_at = NOW()
      WHERE id = $1 AND status NOT IN ('CANCELLED', 'COMPLETED')
      RETURNING *
    `, [appointmentId]);
    
    if (updateResult.rowCount === 0) {
      return res.status(404).json({ message: 'Appointment not found or cannot be cancelled' });
    }
    
    res.json({
      message: 'Appointment cancelled successfully',
      appointment: updateResult.rows[0]
    });
    
  } catch (error: any) {
    console.error('Cancel appointment error:', error);
    res.status(500).json({ message: 'Failed to cancel appointment', error: error.message });
  }
});

// Check existing appointments for a patient
router.get('/check-appointments/:patientUserId', async (req, res) => {
  try {
    const { pool } = await import('../../config/database.js');
    const { patientUserId } = req.params;
    
    const appointmentsResult = await pool.query(`
      SELECT 
        a.id,
        TO_CHAR(a.appointment_date, 'YYYY-MM-DD') as appointment_date,
        a.appointment_time,
        a.status,
        a.reason_for_visit,
        d.first_name as doctor_first_name,
        d.last_name as doctor_last_name,
        d.specialization
      FROM appointments a
      JOIN doctors d ON a.doctor_id = d.id
      WHERE a.patient_id = (
        SELECT id FROM patients WHERE user_id = $1
      )
      ORDER BY a.appointment_date DESC
    `, [patientUserId]);
    
    res.json({
      message: `Found ${appointmentsResult.rowCount} appointments`,
      appointments: appointmentsResult.rows
    });
    
  } catch (error: any) {
    console.error('Check appointments error:', error);
    res.status(500).json({ message: 'Failed to check appointments', error: error.message });
  }
});

// Test endpoint for actual staff queue (no authentication required for debugging)
router.get('/test-actual-staff-queue', async (req, res) => {
  try {
    const { pool } = await import('../../config/database.js');
    
    // Get today's date in YYYY-MM-DD format (application timezone)
    const today = new Date().toISOString().split('T')[0];
    
    // Simulate the exact same query as the real staff queue endpoint
    let query = `
      SELECT 
        qe.id,
        qe.queue_number,
        qe.status,
        qe.queue_type,
        qe.reason_for_visit,
        qe.check_in_time,
        qe.consultation_start_time,
        qe.consultation_end_time,
        qe.created_at,
        qe.updated_at,
        qe.appointment_id,
        qe.patient_id,
        qe.doctor_id,
        p.first_name as patient_first_name,
        p.middle_name as patient_middle_name,
        p.last_name as patient_last_name,
        pu.email as patient_email,
        p.phone_number as patient_phone,
        d.first_name as doctor_first_name,
        d.middle_name as doctor_middle_name,
        d.last_name as doctor_last_name,
        d.specialization as doctor_specialization,
        d.consultation_fee as doctor_consultation_fee
      FROM queue qe
      LEFT JOIN patients p ON qe.patient_id = p.id
      LEFT JOIN users pu ON p.user_id = pu.id
      LEFT JOIN doctors d ON qe.doctor_id = d.id
      LEFT JOIN users du ON d.user_id = du.id
      WHERE qe.queue_date = $1
      ORDER BY qe.created_at DESC
    `;
    
    const result = await pool.query(query, [today]);
    
    res.json({
      message: 'Actual staff queue test (no auth)',
      count: result.rowCount,
      queueEntries: result.rows,
      today: today,
      query: query
    });
  } catch (error: any) {
    console.error('Test actual staff queue error:', error);
    res.status(500).json({ message: 'Failed to get actual staff queue', error: error.message });
  }
});

// Debug endpoint to update queue entry date to today
router.post('/debug-update-queue-date/:queueId', async (req, res) => {
  try {
    const { queueId } = req.params;
    const { pool } = await import('../../config/database.js');
    
    // Get today's date in YYYY-MM-DD format
    const today = new Date().toISOString().split('T')[0];
    
    const result = await pool.query(
      'UPDATE queue SET queue_date = $1 WHERE id = $2 RETURNING *',
      [today, queueId]
    );
    
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Queue entry not found' });
    }
    
    res.json({ 
      message: 'Queue entry date updated to today', 
      queueEntry: result.rows[0],
      newDate: today
    });
  } catch (error: any) {
    console.error('Error updating queue entry date:', error);
    res.status(500).json({ message: 'Failed to update queue entry date', error: error.message });
  }
});

// Test doctor queue without authentication
router.get('/test-doctor-queue/:doctorUserId', async (req, res) => {
  try {
    const { doctorUserId } = req.params;
    const { pool } = await import('../../config/database.js');
    
    // Get today's date in YYYY-MM-DD format
    const today = new Date().toISOString().split('T')[0];
    
    // Get doctor ID
    const doctorResult = await pool.query('SELECT id FROM doctors WHERE user_id = $1', [doctorUserId]);
    if (doctorResult.rowCount === 0) {
      return res.status(404).json({ message: 'Doctor not found' });
    }
    const doctorId = doctorResult.rows[0].id;
    
    // Get queue entries for today
    const result = await pool.query(
      `SELECT 
        q.queue_type,
        q.id,
        p.first_name as patient_first_name,
        p.middle_name as patient_middle_name,
        p.last_name as patient_last_name,
        q.queue_number,
        q.status,
        q.check_in_time,
        q.consultation_start_time,
        q.consultation_end_time,
        q.reason_for_visit,
        q.patient_id,
        q.appointment_id,
        q.handled_by_staff_id,
        q.created_by_staff_id,
        q.created_at,
        q.updated_at
      FROM queue q
      JOIN patients p ON q.patient_id = p.id
      WHERE q.doctor_id = $1 AND q.queue_date = $2 
        AND q.status IN ('ARRIVED', 'CALLING', 'SERVING', 'DONE')
      ORDER BY q.queue_number ASC`,
      [doctorId, today]
    );
    
    res.json({ 
      message: 'Doctor queue entries', 
      doctorId,
      doctorUserId,
      today,
      queueEntries: result.rows,
      count: result.rowCount
    });
  } catch (error: any) {
    console.error('Error getting doctor queue:', error);
    res.status(500).json({ message: 'Failed to get doctor queue', error: error.message });
  }
});

// Test mark as arrived without authentication
router.post('/test-mark-arrived/:queueId', async (req, res) => {
  try {
    const { queueId } = req.params;
    const { pool } = await import('../../config/database.js');
    const { updateQueueStatus } = await import('../modules/queue/queue.model.js');
    
    // Update via model to ensure flags are correct
    await updateQueueStatus(queueId, 'ARRIVED', 'walk-in');
    const result = await pool.query('SELECT * FROM queue WHERE id = $1', [queueId]);
    
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Queue entry not found' });
    }
    
    const queueEntry = result.rows[0];
    
    // Get patient and doctor information for broadcasting
    const patientResult = await pool.query(
      `SELECT p.first_name, p.last_name, p.user_id as patient_user_id 
       FROM patients p WHERE p.id = $1`,
      [queueEntry.patient_id]
    );
    
    const doctorResult = await pool.query(
      `SELECT d.first_name, d.last_name, d.user_id as doctor_user_id 
       FROM doctors d WHERE d.id = $1`,
      [queueEntry.doctor_id]
    );
    
    if (patientResult.rowCount && patientResult.rowCount > 0 && doctorResult.rowCount && doctorResult.rowCount > 0) {
      const patient = patientResult.rows[0];
      const doctor = doctorResult.rows[0];
      
      // Broadcast queue status update
      await socketService.broadcastQueueStatusUpdate({
        queueId: queueEntry.id,
        patientId: patient.patient_user_id,
        doctorId: doctor.doctor_user_id,
        status: 'ARRIVED',
        queueNumber: queueEntry.queue_number,
        patientName: `${patient.first_name} ${patient.last_name}`,
        doctorName: `${doctor.first_name} ${doctor.last_name}`,
        queueType: queueEntry.queue_type,
        timestamp: new Date().toISOString()
      });
    }
    
    res.json({ 
      message: 'Patient marked as arrived and broadcasted', 
      queueEntry: result.rows[0],
      broadcasted: true
    });
  } catch (error: any) {
    console.error('Error marking patient as arrived:', error);
    res.status(500).json({ message: 'Failed to mark patient as arrived', error: error.message });
  }
});

// Debug WebSocket connections
router.get('/debug-websocket', async (req, res) => {
  try {
    const { socketService } = await import('../../services/socket.service.js');
    
    res.json({
      message: 'WebSocket debug info',
      connectedClients: socketService.getConnectedClientsCount(),
      socketIds: socketService.getConnectedSocketIds(),
      roomStats: socketService.getRoomStats()
    });
  } catch (error: any) {
    console.error('Error getting WebSocket debug info:', error);
    res.status(500).json({ message: 'Failed to get WebSocket debug info', error: error.message });
  }
});

// Test WebSocket broadcasting
router.post('/test-broadcast', async (req, res) => {
  try {
    const { socketService } = await import('../../services/socket.service.js');
    
    // Broadcast a test event
    await socketService.broadcastQueueStatusUpdate({
      queueId: 'test-queue-id',
      patientId: 'test-patient-id',
      doctorId: 'test-doctor-id',
      status: 'ARRIVED',
      queueNumber: 1,
      patientName: 'Test Patient',
      doctorName: 'Test Doctor',
      queueType: 'walk-in',
      timestamp: new Date().toISOString()
    });
    
    res.json({
      message: 'Test broadcast sent',
      connectedClients: socketService.getConnectedClientsCount(),
      timestamp: new Date().toISOString()
    });
  } catch (error: any) {
    console.error('Error testing broadcast:', error);
    res.status(500).json({ message: 'Failed to test broadcast', error: error.message });
  }
});

// Direct database test to update queue date
router.post('/test-direct-update/:queueId', async (req, res) => {
  try {
    const { queueId } = req.params;
    const { pool } = await import('../../config/database.js');
    
    // Get today's date in YYYY-MM-DD format
    const today = new Date().toISOString().split('T')[0];
    
    // First, check current date
    const currentResult = await pool.query('SELECT queue_date FROM queue WHERE id = $1', [queueId]);
    
    // Update the date
    const result = await pool.query(
      'UPDATE queue SET queue_date = $1::date WHERE id = $2 RETURNING *',
      [today, queueId]
    );
    
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Queue entry not found' });
    }
    
    res.json({ 
      message: 'Queue entry date updated to today', 
      queueEntry: result.rows[0],
      newDate: today,
      oldDate: currentResult.rows[0]?.queue_date
    });
  } catch (error: any) {
    console.error('Error updating queue entry date:', error);
    res.status(500).json({ message: 'Failed to update queue entry date', error: error.message });
  }
});

// Create a new test queue entry with today's date
router.post('/test-create-today-queue', async (req, res) => {
  try {
    const { pool } = await import('../../config/database.js');
    
    // Get today's date in YYYY-MM-DD format
    const today = new Date().toISOString().split('T')[0];
    
    // Get the existing patient and doctor IDs
    const patientResult = await pool.query('SELECT id FROM patients WHERE first_name = $1 AND last_name = $2', ['Alice', 'Brown']);
    const doctorResult = await pool.query('SELECT id FROM doctors WHERE first_name = $1 AND last_name = $2', ['John', 'Smith']);
    
    if (patientResult.rowCount === 0 || doctorResult.rowCount === 0) {
      return res.status(404).json({ message: 'Patient or doctor not found' });
    }
    
    const patientId = patientResult.rows[0].id;
    const doctorId = doctorResult.rows[0].id;
    
    // Get next queue number for today
    const queueNumberResult = await pool.query('SELECT get_next_queue_number($1, $2) as next_number', [doctorId, today]);
    const nextQueueNumber = queueNumberResult.rows[0].next_number;
    
    // Insert new queue entry with today's date
    const result = await pool.query(
      `INSERT INTO queue (patient_id, doctor_id, queue_type, queue_date, queue_number, status, reason_for_visit)
       VALUES ($1, $2, 'walk-in', $3, $4, 'ARRIVED', 'Test queue entry for today')
       RETURNING *`,
      [patientId, doctorId, today, nextQueueNumber]
    );
    
    res.json({ 
      message: 'New queue entry created for today', 
      queueEntry: result.rows[0],
      today: today
    });
  } catch (error: any) {
    console.error('Error creating today queue entry:', error);
    res.status(500).json({ message: 'Failed to create today queue entry', error: error.message });
  }
});

export default router;