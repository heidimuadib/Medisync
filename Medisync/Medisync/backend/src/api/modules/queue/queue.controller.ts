import { Request, Response } from 'express';
const WALK_IN_TZ = process.env.QUEUE_TZ || 'Asia/Manila';
import * as queueService from './queue.service.js';
import * as doctorService from '../doctor/doctor.service.js';
import * as queueModel from './queue.model.js';
import { io } from '../../../server.js';
import { pool } from '../../../config/database.js';
import { getUserPushToken } from '../notifications/notifications.controller.js';
import { socketService } from '../../../services/socket.service.js';

// Helper functions to reduce redundancy
const resolveDoctorId = async (doctorId: string): Promise<string | null> => {
  try {
    // Try direct ID first (only active doctors)
    const byInternal = await pool.query(
      'SELECT d.id FROM doctors d JOIN users u ON d.user_id = u.id WHERE d.id = $1 AND u.is_active = true',
      [doctorId]
    );
    if (byInternal.rowCount && byInternal.rowCount > 0) {
      return byInternal.rows[0].id;
    }

    // Try user_id lookup (only active doctors)
    const byUser = await pool.query(
      'SELECT d.id FROM doctors d JOIN users u ON d.user_id = u.id WHERE d.user_id = $1 AND u.is_active = true',
      [doctorId]
    );
    if (byUser.rowCount && byUser.rowCount > 0) {
      return byUser.rows[0].id;
    }

    // Fallback: Try direct lookup without active check (last resort)
    const fallback = await pool.query(
      'SELECT id FROM doctors WHERE id = $1 OR user_id = $1 LIMIT 1',
      [doctorId]
    );
    if (fallback.rowCount && fallback.rowCount > 0) {
      return fallback.rows[0].id;
    }

    return null;
  } catch (error) {
    console.error('Error resolving doctor ID:', error);
    return null;
  }
};

const broadcastQueueUpdate = async (doctorUserId: string) => {
  try {
    const io = (global as any).io;
    if (io) {
      const updatedQueue = await doctorService.getDoctorQueue(doctorUserId);
      io.to(`queue:doctor:${doctorUserId}`).emit('queue:updated', updatedQueue);
    }
  } catch (error) {
    console.error('Error broadcasting queue update:', error);
  }
};

const calculateQueueStats = (queue: any[]) => {
  return {
    total: queue.length,
    waiting: queue.filter(q => q.status === 'WAITING').length,
    arrived: queue.filter(q => q.status === 'ARRIVED').length,
    calling: queue.filter(q => q.status === 'CALLING').length,
    serving: queue.filter(q => q.status === 'SERVING').length,
    skipped: queue.filter(q => q.status === 'SKIPPED').length,
    done: queue.filter(q => q.status === 'DONE').length,
    cancelled: queue.filter(q => q.status === 'CANCELLED').length,
    walkInCount: queue.filter(q => q.queue_type === 'walk-in').length,
    scheduledCount: queue.filter(q => q.queue_type === 'appointment').length,
  };
};

export const getDoctorQueue = async (req: Request, res: Response) => {
  try {
    // Expire past-day entries before returning any data (singleton per day, instant after first call)
    await queueModel.autoExpireOldQueues();

    const { doctorId } = req.params;
    const actualDoctorId = await resolveDoctorId(doctorId);
    
    if (!actualDoctorId) {
      return res.status(404).json({ message: 'Doctor not found' });
    }

    // Performance Nitro: 
    // 1. Fetch only ACTIVE entries for the list (small payload)
    // 2. Fetch STATS via optimized SQL aggregation (instant numbers)
    const [queue, stats] = await Promise.all([
      doctorService.getDoctorQueue(doctorId), // Still used for active list
      queueService.getQuickQueueStats(actualDoctorId)
    ]);

    // Return in the format expected by the mobile app
    const response = {
      queue: queue, // This list is still used for the waitlist view
      stats: stats  // These are the accurate daily counters (Today table base)
    };

    res.status(200).json(response);
  } catch (error: any) {
    console.error('Queue Controller - Error:', error);
    res.status(500).json({ message: 'Failed to fetch queue', error: error.message });
  }
};

export const getWalkInQueue = async (req: Request, res: Response) => {
  try {
    const { doctorId } = req.params;
    const actualDoctorId = await resolveDoctorId(doctorId);
    if (!actualDoctorId) {
      return res.status(404).json({ message: 'Doctor not found' });
    }
    const queue = await queueService.getQueueByType(actualDoctorId, 'walk-in');
    res.status(200).json(queue);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch walk-in queue', error: error.message });
  }
};

export const getScheduledQueue = async (req: Request, res: Response) => {
  try {
    const { doctorId } = req.params;
    const actualDoctorId = await resolveDoctorId(doctorId);
    if (!actualDoctorId) {
      return res.status(404).json({ message: 'Doctor not found' });
    }
    const queue = await queueService.getQueueByType(actualDoctorId, 'appointment');
    res.status(200).json(queue);
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to fetch scheduled queue', error: error.message });
  }
};

export const getPatientWalkInHistory = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) { return res.status(401).json({ message: 'User not authenticated' }); }
    const result = await pool.query(
      `SELECT 
        q.id,
        q.queue_number,
        q.reason_for_visit,
        q.status,
        q.check_in_time,
        q.consultation_start_time,
        q.consultation_end_time,
        q.queue_date,
        d.first_name as doctor_first_name,
        d.last_name as doctor_last_name,
        d.specialization
       FROM queue q
       JOIN doctors d ON q.doctor_id = d.id
       JOIN users u ON d.user_id = u.id
       JOIN patients p ON q.patient_id = p.id
       WHERE p.user_id = $1 AND q.queue_type = 'walk-in'
       ORDER BY q.queue_date DESC, q.check_in_time DESC
       LIMIT 50`,
      [userId]
    );
    res.status(200).json(result.rows);
  } catch (error: any) {
    console.error('Error fetching walk-in history:', error);
    res.status(500).json({ message: 'Failed to fetch walk-in history', error: error.message });
  }
};

export const addPatientToWalkInQueue = async (req: Request, res: Response) => {
  try {
    const { doctorUserId, reasonForVisit, patientId } = req.body;
    const patientUserId = (req as any).user?.id;
    if (!patientUserId) { return res.status(401).json({ message: 'User not authenticated' }); }
    if (!doctorUserId) { return res.status(400).json({ message: 'Doctor ID is required' }); }

    const timeCheckResult = await pool.query(
      `
      SELECT 
        (((CURRENT_TIMESTAMP AT TIME ZONE $1)::time) < TIME '08:00') AS too_early,
        (((CURRENT_TIMESTAMP AT TIME ZONE $1)::time) >= TIME '12:00') AS too_late,
        (CURRENT_TIMESTAMP) AS server_now,
        (CURRENT_TIMESTAMP AT TIME ZONE $1) AS tz_now
    `,
      [WALK_IN_TZ]
    );

    const timeRow = timeCheckResult.rows[0];
    console.log('[walk-in time check] patient join', {
      queueTz: WALK_IN_TZ,
      serverNow: timeRow?.server_now,
      tzNow: timeRow?.tz_now,
      tooEarly: timeRow?.too_early,
      tooLate: timeRow?.too_late,
    });

    // if (timeCheckResult.rows[0]?.too_early) {
    //   return res.status(400).json({
    //     message: 'Walk-in queue is not yet open. Queue opens at 8:00 AM.',
    //     details: {
    //       queueTz: WALK_IN_TZ,
    //       serverNow: timeRow?.server_now,
    //       tzNow: timeRow?.tz_now,
    //       tooEarly: timeRow?.too_early,
    //       tooLate: timeRow?.too_late,
    //     }
    //   });
    // }

    // if (timeCheckResult.rows[0]?.too_late) {
    //   return res.status(400).json({
    //     message: 'Walk-in queue is closed for today. New joins are accepted from 8:00 AM to 12:00 PM only.',
    //     details: {
    //       queueTz: WALK_IN_TZ,
    //       serverNow: timeRow?.server_now,
    //       tzNow: timeRow?.tz_now,
    //       tooEarly: timeRow?.too_early,
    //       tooLate: timeRow?.too_late,
    //     }
    //   });
    // }

    let targetPatientId: string;

    // If patientId is provided, use that specific patient (for dependents)
    if (patientId) {
      // Verify that the patientId belongs to the authenticated user
      const patientCheck = await pool.query(
        'SELECT id FROM patients WHERE id = $1 AND user_id = $2',
        [patientId, patientUserId]
      );
      if (!patientCheck.rowCount || patientCheck.rowCount === 0) {
        return res.status(400).json({ message: 'Invalid patient ID or patient does not belong to user' });
      }
      targetPatientId = patientId;
    } else {
      // Use primary patient (SELF relationship)
      let patientResult = await pool.query('SELECT id FROM patients WHERE user_id = $1 AND relationship_to_user = \'SELF\'', [patientUserId]);
      if (!patientResult.rowCount || patientResult.rowCount === 0) {
        // Fallback: use any patient for this user if no SELF relationship found
        patientResult = await pool.query('SELECT id FROM patients WHERE user_id = $1', [patientUserId]);
        if (!patientResult.rowCount || patientResult.rowCount === 0) {
          // First verify the user exists in the users table
          const userCheck = await pool.query('SELECT id, email, role FROM users WHERE id = $1', [patientUserId]);
          if (!userCheck.rowCount || userCheck.rowCount === 0) {
            console.error('User not found in users table:', patientUserId);
            console.error('This usually means the user was deleted but the JWT token is still valid');
            console.error('Please check the debug endpoint: GET /api/queue/debug-all-users');
            return res.status(401).json({
              message: 'User session invalid - please log in again',
              code: 'USER_NOT_FOUND',
              details: 'The user account no longer exists. Please log out and log in again.'
            });
          }


          try {
            await pool.query(
              'INSERT INTO patients (user_id, first_name, middle_name, last_name, phone_number, date_of_birth, gender, address, relationship_to_user) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)',
              [patientUserId, 'First Name', null, 'Last Name', null, '1990-01-01', 'OTHER', 'Address not provided', 'SELF']
            );
            // Re-query to get the patient ID
            patientResult = await pool.query('SELECT id FROM patients WHERE user_id = $1', [patientUserId]);

          } catch (error: any) {
            console.error('Failed to create patient profile:', error);
            return res.status(500).json({ message: 'Failed to create patient profile', error: error.message });
          }
        }
      }
      targetPatientId = patientResult.rows[0].id;
    }
    const doctorResult = await pool.query(
      `SELECT d.id FROM doctors d JOIN users u ON d.user_id = u.id WHERE d.user_id = $1 AND u.is_active = true`,
      [doctorUserId]
    );

    if (!doctorResult.rowCount || doctorResult.rowCount === 0) {
      return res.status(404).json({ message: 'Doctor not found or is currently deactivated' });
    }
    const doctorId = doctorResult.rows[0].id;

    // Block walk-ins if doctor is marked as closed today
    const closedCheck = await pool.query(
      'SELECT is_closed, reason FROM doctor_exceptions WHERE doctor_id = $1 AND exception_date = CURRENT_DATE',
      [doctorId]
    );
    if (closedCheck.rowCount && closedCheck.rowCount > 0 && closedCheck.rows[0].is_closed) {
      return res.status(400).json({ 
        message: `The doctor is marked as CLOSED today${closedCheck.rows[0].reason ? ': ' + closedCheck.rows[0].reason : ''}. Join queue is disabled to avoid inconvenience.`,
        code: 'DOCTOR_CLOSED'
      });
    }

    try { const existingQueue = await queueService.getPatientQueueStatus(patientUserId); if (existingQueue && existingQueue.status !== 'SKIPPED') { return res.status(400).json({ message: 'Patient is already in a queue', currentQueue: existingQueue }); } } catch { }
    let queueEntry;
    try {
      queueEntry = await queueService.addPatientToQueue(targetPatientId, doctorId, 'walk-in', reasonForVisit);
    } catch (queueError: any) {
      console.error('Error creating queue entry:', queueError);
      console.error('Queue error details:', {
        message: queueError.message,
        code: queueError.code,
        detail: queueError.detail,
        hint: queueError.hint
      });
      return res.status(500).json({
        message: 'Failed to create queue entry',
        error: queueError.message,
        details: queueError.detail
      });
    }

    let updatedQueue: any[] = [];
    try {
      updatedQueue = await doctorService.getDoctorQueue(doctorUserId);
    } catch (error) {
      console.error('Error fetching doctor queue:', error);
      // Continue without the updated queue - the queue entry was still created successfully
    }

    let doctorInfo = { name: 'Unknown', department: 'General Medicine' } as any;
    try {
      const doctorResult2 = await pool.query(
        `SELECT d.first_name, d.last_name, d.specialization
         FROM doctors d
         WHERE d.id = $1`,
        [doctorId]
      );
      if (doctorResult2.rows.length > 0) {
        const doctor = doctorResult2.rows[0];
        const firstName = doctor.first_name || '';
        const lastName = doctor.last_name || '';
        doctorInfo.name = `${firstName} ${lastName}`.trim() || 'Unknown Doctor';
        doctorInfo.department = doctor.specialization || 'General Medicine';
      }
    } catch { }

    try {
      await broadcastQueueUpdate(doctorUserId);

      // Use socketService for consistent broadcasting (standardized event name: queue:patient_joined)
      await socketService.broadcastPatientJoinedQueue({
        queueId: queueEntry.id,
        patientId: patientUserId,
        doctorId: doctorUserId,
        queueNumber: queueEntry.queue_number,
        patientName: queueEntry.patient_name,
        doctorName: doctorInfo.name,
        queueType: 'walk-in',
        status: 'WAITING',
        timestamp: new Date().toISOString()
      });

      const io = (global as any).io;
      if (io) {
        // Targeted broadcasts instead of global ones
        io.to(`queue:doctor:${doctorUserId}`).to('staff:all').emit('queue:update', { doctorId: doctorUserId, queue: updatedQueue });
        io.to('staff:all').emit('queue:patient:joined', { patientUserId, doctorUserId, queueEntry });
      }
    } catch (error) {
      console.error('Error sending socket emission:', error);
      // Continue - the queue entry was still created successfully
    }
    const nowServingPatient = updatedQueue.find(p => p.status === 'SERVING');

    try {
      io.to(`queue:patient:${patientUserId}`).emit('queue:patient_updated', {
        message: 'Successfully joined queue',
        queueEntry,
        doctorInfo,
        nowServing: nowServingPatient ? `MS-${nowServingPatient.queue_number}` : null,
        peopleAhead: updatedQueue.filter(p => ['WAITING', 'ARRIVED', 'CALLING', 'SKIPPED', 'SERVING'].includes(p.status) && p.queue_number < queueEntry.queue_number).length
      });
    } catch (error) {
      console.error('Error sending patient socket emission:', error);
      // Continue - the queue entry was still created successfully
    }

    res.status(201).json({ message: 'Successfully joined walk-in queue', queueEntry });
  } catch (error: any) {
    console.error('Error details:', { message: error.message, stack: error.stack, name: error.name });
    res.status(500).json({ message: 'Failed to join walk-in queue', error: error.message, details: process.env.NODE_ENV === 'development' ? error.stack : undefined });
  }
};

export const removePatientFromQueue = async (req: Request, res: Response) => {
  try {
    const patientUserId = (req as any).user?.id;
    if (!patientUserId) { return res.status(401).json({ message: 'User not authenticated' }); }

    const queueStatus = await queueService.getPatientQueueStatus(patientUserId);

    if (!queueStatus) {
      return res.status(404).json({ message: 'Patient not found in any queue' });
    }

    // Handle both walk-in and appointment queues
    if (queueStatus.queue_type === 'walk-in') {
      // Use the specific patient_id from the queue status (the one who actually joined)
      const patientId = queueStatus.patient_id;
      if (patientId) {
        await queueService.removePatientFromWalkInQueue(patientId);
      }
    } else if (queueStatus.queue_type === 'appointment') {
      // For appointment queues, mark as CANCELLED
      const queueId = queueStatus.id;
      if (queueId) {
        await pool.query(
          `UPDATE queue SET status = 'CANCELLED', updated_at = NOW()
           WHERE id = $1`,
          [queueId]
        );
      }
    }
    // Update doctor queue and send notifications
    try {
      const doctorResult = await pool.query('SELECT user_id FROM doctors WHERE id = $1', [queueStatus.doctor_id]);
      if (doctorResult.rowCount && doctorResult.rowCount > 0) {
        const doctorUserId = doctorResult.rows[0].user_id;

        try {
          const updatedQueue = await doctorService.getDoctorQueue(doctorUserId);

          try {
            const io = (global as any).io;
            if (io) {
              // Standard plural event for refreshing full lists
              io.to(`queue:doctor:${doctorUserId}`).emit('queue:updated', updatedQueue);
              
              // Maintain legacy events for other listeners
              // Targeted broadcasts
              io.to(`queue:doctor:${doctorUserId}`).to('staff:all').emit('queue:update', { doctorId: doctorUserId, queue: updatedQueue }); 
              io.to('staff:all').emit('queue:patient:left', { patientUserId, doctorUserId });
              io.to('staff:all').emit('queue:global_update', { doctorId: doctorUserId, message: 'Patient left queue' });
            }
          } catch (socketError) {
            console.error('Error sending doctor socket update:', socketError);
          }

          const nowServingPatient = updatedQueue.find((p: any) => p.status === 'SERVING');

          try {
            io.to(`queue:patient:${patientUserId}`).emit('queue:patient_updated', {
              message: 'Successfully left queue',
              nowServing: nowServingPatient ? `MS-${nowServingPatient.queue_number}` : null,
              peopleAhead: 0
            });
          } catch (socketError) {
            console.error('Error sending patient socket update:', socketError);
          }

          // Notify other patients in queue
          for (const patient of updatedQueue) {
            if (patient.patient_id) {
              try {
                const otherPatientResult = await pool.query('SELECT user_id FROM patients WHERE id = $1', [patient.patient_id]);
                if (otherPatientResult.rows.length > 0) {
                  const otherPatientUserId = otherPatientResult.rows[0].user_id;
                  io.to(`queue:patient:${otherPatientUserId}`).emit('queue:patient_updated', {
                    message: 'Queue updated - patient left',
                    queueStatus: patient,
                    nowServing: nowServingPatient ? `MS-${nowServingPatient.queue_number}` : null,
                    peopleAhead: updatedQueue.filter((p: any) => ['WAITING', 'ARRIVED', 'CALLING', 'SKIPPED', 'SERVING'].includes(p.status) && p.queue_number < patient.queue_number).length
                  });
                }
              } catch (socketError) {
                console.error('Error sending socket update to other patient:', socketError);
              }
            }
          }
        } catch (queueError) {
          console.error('Error getting updated doctor queue:', queueError);
          // Continue - the patient was still removed successfully
        }
      }
    } catch (error) {
      console.error('Error updating doctor queue:', error);
      // Continue - the patient was still removed successfully
    }

    res.status(200).json({ message: 'Successfully left queue' });
  } catch (error: any) {
    console.error('Error removing patient from queue:', error);
    res.status(500).json({ message: 'Failed to leave queue', error: error.message });
  }
};

export const getPatientQueueStatus = async (req: Request, res: Response) => {
  try {
    // Expire past-day entries before returning any data
    await queueModel.autoExpireOldQueues();

    const user = (req as any).user;
    if (!user) { return res.status(401).json({ message: 'User not authenticated' }); }

    const { email, patientId } = req.query;
    
    // IDENTITY RESOLUTION: Determine whose queue status we are checking.
    // 1. If requester is a PATIENT, they check their own status by default.
    // 2. If requester is STAFF/ADMIN, we MUST have email or patientId to check a patient's status.
    let lookupUserId = (user.role === 'PATIENT' && !email && !patientId) ? user.id : undefined;
    
    if (user.role !== 'PATIENT' && !email && !patientId) {
      // Staff/Admin checking status without any identifiers - return nothing typical of an empty search
      return res.status(200).json({ joined: false, message: 'Please provide patient identifiers' });
    }
    
    // For staff, if email is provided, resolve it to a userId if possible (for registered users)
    if (user.role !== 'PATIENT' && email) {
      const userByEmail = await pool.query(
        'SELECT id FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1',
        [email]
      );
      if (userByEmail.rowCount && userByEmail.rowCount > 0) {
        lookupUserId = userByEmail.rows[0].id;
      }
    }
    
    // Now get the status using either the userId (registered), email (walk-in), or specific patientId
    const queueStatus = await queueService.getPatientQueueStatus(
      lookupUserId, 
      email as string, 
      patientId as string
    );

    if (!queueStatus) {
      return res.status(200).json({ joined: false, message: 'Patient not in any queue' });
    }
    let doctorName = 'Unknown'; let department = 'General Medicine';
    try {
      const doctorResult = await pool.query(
        `SELECT d.first_name, d.last_name, d.specialization
         FROM doctors d
         WHERE d.id = $1`,
        [queueStatus.doctor_id]
      );
      if (doctorResult.rows.length > 0) {
        const doctor = doctorResult.rows[0];
        const firstName = doctor.first_name || '';
        const lastName = doctor.last_name || '';
        doctorName = `${firstName} ${lastName}`.trim() || 'Unknown Doctor';
        department = doctor.specialization || 'General Medicine';
      }
    } catch { }
    const queuePosition = `MS-${queueStatus.queue_number || 1}`;
    let peopleAhead = 0;
    try {
      const peopleAheadResult = await pool.query(
        `SELECT COUNT(*) as count FROM queue 
         WHERE doctor_id = $1 
           AND queue_date = CURRENT_DATE 
           AND status IN ('WAITING', 'ARRIVED', 'CALLING', 'SKIPPED', 'SERVING') 
           AND queue_number < $2`,
        [queueStatus.doctor_id, queueStatus.queue_number]
      );
      peopleAhead = parseInt(peopleAheadResult.rows[0]?.count || '0');
    } catch { }
    let nowServing = null as any;
    try {
      const nowServingResult = await pool.query(
        `SELECT queue_number FROM queue 
         WHERE doctor_id = $1 
           AND queue_date = CURRENT_DATE 
           AND status = 'SERVING'
         ORDER BY queue_number ASC LIMIT 1`,
        [queueStatus.doctor_id]
      );
      if (nowServingResult.rows.length > 0) { nowServing = `MS-${nowServingResult.rows[0].queue_number}`; }
    } catch { }
    // Resolve patient_id for the current queue entry
    let patientIdVal: string | null = null;
    try {
      const pidRes = await pool.query(`SELECT patient_id FROM queue WHERE id = $1`, [queueStatus.id]);
      if ((pidRes.rowCount || 0) > 0) { patientIdVal = pidRes.rows[0].patient_id as string; }
    } catch { }

    const isServing = queueStatus.status === 'SERVING';
    const response = {
      joined: true,
      id: queueStatus.id, // ensure mobile receives the queue entry id
      doctorId: queueStatus.doctor_id,
      doctorUserId: queueStatus.doctor_user_id,
      queueType: queueStatus.queue_type || 'walk-in',
      queueNumber: queuePosition,
      status: queueStatus.status || 'WAITING',
      reasonForVisit: queueStatus.reason_for_visit || null,
      checkInTime: queueStatus.check_in_time || new Date().toISOString(),
      consultationStartTime: queueStatus.consultation_start_time || null,
      doctorName: queueStatus.doctor_first_name && queueStatus.doctor_last_name 
        ? `${queueStatus.doctor_first_name} ${queueStatus.doctor_last_name}`
        : doctorName,
      department,
      peopleAhead,
      nowServing,
      etaMinutes: isServing ? 0 : (peopleAhead + 1) * 10,
      patientId: patientIdVal || queueStatus.patient_id,
      doctor: {
         id: queueStatus.doctor_id,
         userId: queueStatus.doctor_user_id,
         firstName: queueStatus.doctor_first_name,
         lastName: queueStatus.doctor_last_name
      },
      patient: {
        firstName: queueStatus.patient_first_name,
        lastName: queueStatus.patient_last_name,
        relationshipToUser: queueStatus.relationship_to_user,
        dateOfBirth: queueStatus.date_of_birth,
        gender: queueStatus.gender,
        primaryUserFirstName: queueStatus.primary_user_first_name,
        primaryUserLastName: queueStatus.primary_user_last_name,
        email: queueStatus.patient_email
      }
    };
    res.status(200).json(response);
  } catch (error: any) {
    console.error('Error getting patient queue status:', error);
    res.status(500).json({ message: 'Failed to get queue status', error: error.message, details: process.env.NODE_ENV === 'development' ? error.stack : undefined });
  }
};

// Get the full queue list for a patient's doctor
export const getPatientQueueList = async (req: Request, res: Response) => {
  try {
    // Expire past-day entries before returning any data
    await queueModel.autoExpireOldQueues();

    const user = (req as any).user;
    if (!user) { return res.status(401).json({ message: 'User not authenticated' }); }

    const { email, patientId } = req.query;
    
    // For patients, prioritize their own ID. 
    // For staff, they MUST provide email or patientId.
    let lookupUserId = (user.role === 'PATIENT' && !email && !patientId) ? user.id : undefined;
    
    if (user.role !== 'PATIENT' && !email && !patientId) {
       // Staff checking list without patient ID/Email - return empty
       return res.status(200).json({ joined: false, queue: [], message: 'Please provide patient identifiers' });
    }
    
    if (!lookupUserId && email) {
      const userByEmail = await pool.query(
        'SELECT id FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1',
        [email]
      );
      if (userByEmail.rowCount && userByEmail.rowCount > 0) {
        lookupUserId = userByEmail.rows[0].id;
      }
    }

    // Get the patient's queue status
    const queueStatus = await queueService.getPatientQueueStatus(
      lookupUserId, 
      email as string, 
      patientId as string
    );

    if (!queueStatus) {
      return res.status(200).json({ joined: false, queue: [], message: 'Patient not in any queue' });
    }

    // Resolve doctor identifier
    const actualDoctorId2 = await resolveDoctorId(queueStatus.doctor_id);
    if (!actualDoctorId2) {
      return res.status(404).json({ message: 'Doctor not found' });
    }

    // Performance Optimization: Get full queue and compute status info in ONE go
    const queueResult = await pool.query(
      `SELECT 
        q.id,
        q.queue_number,
        q.status,
        q.queue_type,
        q.reason_for_visit,
        q.check_in_time,
        q.consultation_start_time,
        q.consultation_end_time,
        q.was_arrived_before_skip,
        q.created_at,
        q.updated_at,
        q.patient_id,
        q.doctor_id,
        p.first_name as patient_first_name,
        p.last_name as patient_last_name,
        p.user_id as patient_user_id,
        d.first_name as doctor_first_name,
        d.last_name as doctor_last_name,
        d.specialization as doctor_specialization,
        du.id as doctor_user_id
       FROM queue q
       LEFT JOIN patients p ON q.patient_id = p.id
       LEFT JOIN doctors d ON q.doctor_id = d.id
       LEFT JOIN users du ON d.user_id = du.id
       WHERE q.doctor_id = $1 
         AND q.queue_date = CURRENT_DATE 
         AND q.status IN ('WAITING', 'ARRIVED', 'CALLING', 'SERVING', 'SKIPPED')
       ORDER BY q.queue_number ASC`,
      [actualDoctorId2]
    );

    const queueRows = queueResult.rows;
    
    // Compute dashboard metrics from the fetched queue list (saves DB roundtrips)
    const activeQueue = queueRows.map(row => ({
      id: row.id,
      queueNumber: row.queue_number,
      status: row.status,
      queueType: row.queue_type,
      reasonForVisit: row.reason_for_visit,
      checkInTime: row.check_in_time,
      consultationStartTime: row.consultation_start_time,
      patientFirstName: row.patient_first_name,
      patientLastName: row.patient_last_name,
      patientUserId: row.patient_user_id
    }));

    // Find the current serving patient
    const servingEntry = activeQueue.find(p => p.status === 'SERVING');
    const nowServing = servingEntry ? `MS-${servingEntry.queueNumber}` : null;
    const nowServingConsultationStartTime = servingEntry ? servingEntry.consultationStartTime : null;

    // Calculate people ahead of this specific patient
    const patientQueueNum = queueStatus.queue_number;
    const peopleAhead = activeQueue.filter(p => 
      p.queueNumber < patientQueueNum && 
      ['WAITING', 'ARRIVED', 'CALLING', 'SKIPPED', 'SERVING'].includes(p.status)
    ).length;

    // Construct the consolidated response
    return res.status(200).json({
      joined: true,
      id: queueStatus.id,
      patientId: queueStatus.patient_id,
      patientUserId: lookupUserId,
      queueNumber: queueStatus.queue_number,
      status: queueStatus.status,
      queueType: queueStatus.queue_type,
      reasonForVisit: queueStatus.reason_for_visit,
      checkInTime: queueStatus.check_in_time,
      peopleAhead,
      nowServing,
      nowServingConsultationStartTime,
      doctorName: `${queueRows[0]?.doctor_first_name || ''} ${queueRows[0]?.doctor_last_name || ''}`.trim() || 'Unknown Doctor',
      doctorId: queueRows[0]?.doctor_id,
      doctorUserId: queueRows[0]?.doctor_user_id,
      department: queueRows[0]?.doctor_specialization || 'General Medicine',
      queue: activeQueue
    });
  } catch (error: any) {
    console.error('Error getting patient queue list:', error);
    res.status(500).json({ message: 'Failed to get queue list', error: error.message });
  }
};

// Get queue list for a specific doctor (for patients to see before joining)
export const getDoctorQueueForPatients = async (req: Request, res: Response) => {
  try {
    // Expire past-day entries before returning any data
    await queueModel.autoExpireOldQueues();

    const patientUserId = (req as any).user?.id;
    const { doctorId } = req.params;

    if (!patientUserId) { return res.status(401).json({ message: 'User not authenticated' }); }
    if (!doctorId) { return res.status(400).json({ message: 'Doctor ID is required' }); }


    // Resolve doctor identifier: accept either internal doctor.id or user_id
    const actualDoctorId = await resolveDoctorId(doctorId);
    if (!actualDoctorId) {
      return res.status(404).json({ message: 'Doctor not found' });
    }

    // Check if doctor is closed today
    const closedCheck = await pool.query(
      'SELECT is_closed, reason FROM doctor_exceptions WHERE doctor_id = $1 AND exception_date = CURRENT_DATE',
      [actualDoctorId]
    );
    const isClosed = closedCheck.rowCount > 0 && closedCheck.rows[0].is_closed;
    const closedReason = isClosed ? closedCheck.rows[0].reason : null;

    // Get the full queue for this doctor (today)
    const queueResult = await pool.query(
      `SELECT 
        q.id,
        q.queue_number,
        q.status,
        q.queue_type,
        q.reason_for_visit,
        q.check_in_time,
        q.consultation_start_time,
        q.consultation_end_time,
        q.created_at,
        q.updated_at,
        p.first_name as patient_first_name,
        p.last_name as patient_last_name,
        p.user_id as patient_user_id
       FROM queue q
       LEFT JOIN patients p ON q.patient_id = p.id
       WHERE q.doctor_id = $1 
         AND q.queue_date = CURRENT_DATE 
         AND q.status IN ('WAITING', 'ARRIVED', 'CALLING', 'SERVING', 'SKIPPED')
       ORDER BY q.queue_number ASC`,
      [actualDoctorId]
    );


    const queue = queueResult.rows.map(row => ({
      id: row.id,
      queueNumber: row.queue_number,
      status: row.status,
      queueType: row.queue_type,
      reasonForVisit: row.reason_for_visit,
      checkInTime: row.check_in_time,
      consultationStartTime: row.consultation_start_time,
      consultationEndTime: row.consultation_end_time,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      patientName: row.patient_first_name ? `${row.patient_first_name} ${row.patient_last_name || ''}`.trim() : 'Unknown',
      patientUserId: row.patient_user_id,
      isCurrentPatient: row.patient_user_id === patientUserId
    }));

    // Find the current serving patient
    const servingEntry = queue.find(p => p.status === 'SERVING');
    const nowServing = servingEntry ? `MS-${servingEntry.queueNumber}` : null;
    const nowServingConsultationStartTime = servingEntry ? servingEntry.consultationStartTime : null;

    // Derive next and upcoming with SKIPPED completely removed from active queue views
    const nextCandidate = queue.find((p: any) => p.status !== 'SERVING' && p.status !== 'SKIPPED');
    const upcoming = queue
      .filter((p: any) => p.id !== (nextCandidate && nextCandidate.id) && p.status !== 'SERVING' && p.status !== 'SKIPPED')
      .map((p: any) => ({ queueNumber: p.queueNumber }));

    res.status(200).json({
      queue,
      nowServing,
      nowServingConsultationStartTime,
      next: nextCandidate ? { queueNumber: nextCandidate.queueNumber, patientUserId: nextCandidate.patientUserId } : null,
      upcoming,
      isDoctorClosed: isClosed,
      doctorClosedReason: closedReason
    });
  } catch (error: any) {
    console.error('Error getting doctor queue for patients:', error);
    res.status(500).json({ message: 'Failed to get queue list', error: error.message });
  }
};

export const getQueueStats = async (req: Request, res: Response) => {
  try {
    const { doctorId } = req.params;
    const stats = await queueService.getQueueStats(doctorId);
    res.status(200).json(stats);
  } catch (error: any) {
    console.error('Error getting queue stats:', error);
    res.status(500).json({ message: 'Failed to get queue stats', error: error.message });
  }
};

export const debugQueueStatus = async (req: Request, res: Response) => {
  try {
    const { doctorId } = req.params;
    const doctorResult = await pool.query('SELECT id FROM doctors WHERE user_id = $1', [doctorId]);
    if (doctorResult.rows.length === 0) { return res.status(404).json({ message: 'Doctor not found' }); }
    const actualDoctorId = doctorResult.rows[0].id;
    const walkInQueue = await pool.query(
      `SELECT id, queue_number, status, patient_id, reason_for_visit 
       FROM queue 
       WHERE doctor_id = $1 AND queue_date = CURRENT_DATE AND queue_type = 'walk-in'
       ORDER BY queue_number ASC`,
      [actualDoctorId]
    );
    const scheduledQueue = await pool.query(
      `SELECT id, queue_number, status, appointment_id 
       FROM queue 
       WHERE doctor_id = $1 AND queue_date = CURRENT_DATE AND queue_type = 'appointment'
       ORDER BY queue_number ASC`,
      [actualDoctorId]
    );
    const nowServing = await pool.query(
      `SELECT queue_number FROM queue 
       WHERE doctor_id = $1 AND queue_date = CURRENT_DATE AND status = 'SERVING'
       ORDER BY queue_number ASC LIMIT 1`,
      [actualDoctorId]
    );
    const debugInfo = { doctorId: actualDoctorId, walkInQueue: walkInQueue.rows, scheduledQueue: scheduledQueue.rows, nowServing: nowServing.rows.length > 0 ? `MS-${nowServing.rows[0].queue_number}` : null, timestamp: new Date().toISOString() };
    res.status(200).json(debugInfo);
  } catch (error: any) {
    console.error('Error in debug queue status:', error);
    res.status(500).json({ message: 'Failed to get debug info', error: error.message });
  }
};


export const patientConfirmAttendance = async (req: Request, res: Response) => {
  try {
    const { queueId } = req.body;
    const { queueType } = req.body as { queueType: 'scheduled' | 'walk_in' };
    const userId = (req as any).user?.id;
    if (!queueId || !queueType) { return res.status(400).json({ message: 'queueId and queueType are required' }); }
    await queueService.confirmPatientAttendance(queueId);
    let doctorUserId: string | null = null;
    if (queueType === 'walk_in') {
      const r = await pool.query('SELECT d.user_id FROM walk_in_queue w JOIN doctors d ON w.doctor_id = d.id WHERE w.id = $1', [queueId]);
      if (r.rows.length > 0) doctorUserId = r.rows[0].user_id;
    } else {
      const r = await pool.query('SELECT d.user_id FROM queue q JOIN doctors d ON q.doctor_id = d.id WHERE q.id = $1', [queueId]);
      if (r.rows.length > 0) doctorUserId = r.rows[0].user_id;
    }
    if (doctorUserId) {
      await broadcastQueueUpdate(doctorUserId);
    }
    if (userId) { io.to(`queue:patient:${userId}`).emit('queue:patient_updated', { message: 'Confirmed attendance' }); }
    return res.status(200).json({ message: 'Attendance confirmed' });
  } catch (error: any) {
    console.error('Error confirming attendance:', error);
    return res.status(500).json({ message: 'Failed to confirm attendance', error: error.message });
  }
};

export const testQueueSystem = async (req: Request, res: Response) => {
  try {
    const connectionTest = await pool.query('SELECT NOW() as current_time');
    const tableTest = await pool.query(`SELECT table_name FROM information_schema.tables WHERE table_name = 'queue'`);
    const structureTest = await pool.query(`SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_name = 'queue' ORDER BY ordinal_position`);
    const functionTest = await pool.query(`SELECT routine_name FROM information_schema.routines WHERE routine_name = 'get_next_queue_number'`);
    const doctorsTest = await pool.query('SELECT COUNT(*) as doctor_count FROM doctors');
    const patientsTest = await pool.query('SELECT COUNT(*) as patient_count FROM patients');
    const currentQueueTest = await pool.query(`SELECT * FROM combined_queue_status WHERE queue_date = CURRENT_DATE ORDER BY doctor_id, queue_number`);
    res.status(200).json({ message: 'Queue system test completed', results: { connection: connectionTest.rows[0], tableExists: tableTest.rows.length > 0, tableStructure: structureTest.rows, functionExists: functionTest.rows.length > 0, dataCounts: { doctors: doctorsTest.rows[0].doctor_count, patients: patientsTest.rows[0].patient_count }, currentQueue: currentQueueTest.rows } });
  } catch (error: any) {
    console.error('Queue system test failed:', error);
    res.status(500).json({ message: 'Queue system test failed', error: error.message });
  }
};

export const testDoctorInfo = async (req: Request, res: Response) => {
  try {
    const allDoctorsResult = await pool.query(
      `SELECT d.id as doctor_id, u.first_name, u.last_name, d.specialization
       FROM doctors d
       JOIN users u ON d.user_id = u.id
       ORDER BY u.first_name`
    );
    if (allDoctorsResult.rows.length > 0) {
      const firstDoctor = allDoctorsResult.rows[0];
      await pool.query(
        `SELECT u.first_name, u.last_name, d.specialization
         FROM doctors d
         JOIN users u ON d.user_id = u.id
         WHERE d.id = $1`,
        [firstDoctor.doctor_id]
      );
    }
    const queueCheckResult = await pool.query(
      `SELECT q.id, q.doctor_id, q.patient_id, q.queue_number, q.status, q.queue_type, u.first_name as patient_first_name, u.last_name as patient_last_name
       FROM queue q
       JOIN patients p ON q.patient_id = p.id
       JOIN users u ON p.user_id = u.id
       WHERE q.queue_date = CURRENT_DATE
       ORDER BY q.doctor_id, q.queue_number`
    );
    res.status(200).json({ message: 'Doctor info test completed', results: { allDoctors: allDoctorsResult.rows, currentQueue: queueCheckResult.rows } });
  } catch (error: any) {
    console.error('Doctor info test failed:', error);
    res.status(500).json({ message: 'Doctor info test failed', error: error.message });
  }
};

export const testQueueStatusUpdate = async (req: Request, res: Response) => {
  try {
    const { doctorId, queueId, newStatus, queueType } = req.body;
    if (!doctorId || !queueId || !newStatus || !queueType) { return res.status(400).json({ message: 'Missing required parameters: doctorId, queueId, newStatus, queueType' }); }
    await queueModel.updateQueueStatus(queueId, newStatus, queueType);
    const updatedQueue = await queueService.getDoctorQueue(doctorId);
    const nowServingPatient = updatedQueue.find(p => p.status === 'SERVING');
    const nowServing = nowServingPatient ? `MS-${nowServingPatient.queue_number}` : null;
    io.to('staff:all').emit('queue:global_update', { doctorId, message: 'Queue status updated (test)', nowServing, queueLength: updatedQueue.filter((p: any) => p.status === 'WAITING').length, timestamp: new Date().toISOString() });
    for (const patient of updatedQueue) {
      if (patient.patient_id) {
        const patientResult = await pool.query('SELECT user_id FROM patients WHERE id = $1', [patient.patient_id]);
        if (patientResult.rows.length > 0) {
          const patientUserId = patientResult.rows[0].user_id;
          const peopleAhead = updatedQueue.filter(p => p.status === 'WAITING' && p.queue_number < patient.queue_number).length;
          io.to(`queue:patient:${patientUserId}`).emit('queue:patient_updated', { message: 'Queue status updated (test)', queueStatus: patient, nowServing, peopleAhead });
        }
      }
    }
    res.status(200).json({ message: 'Queue status update test completed', updatedQueue, nowServing });
  } catch (error: any) {
    console.error('Queue status update test failed:', error);
    res.status(500).json({ message: 'Queue status update test failed', error: error.message });
  }
};

export const testGlobalQueueUpdate = async (req: Request, res: Response) => {
  try {
    const { doctorId, nowServing } = req.body;
    if (!doctorId) { return res.status(400).json({ message: 'Missing required parameter: doctorId' }); }
    io.to('staff:all').emit('queue:global_update', { doctorId, message: 'Global queue update test', nowServing: nowServing || null, queueLength: 0, timestamp: new Date().toISOString() });
    res.status(200).json({ message: 'Global queue update test completed', nowServing: nowServing || null });
  } catch (error: any) {
    console.error('Global queue update test failed:', error);
    res.status(500).json({ message: 'Global queue update test failed', error: error.message });
  }
};

// Staff queue management
// Staff queue creation with email-first approach
export const createStaffQueue = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    const timeCheckResult = await pool.query(
      `
      SELECT 
        (((CURRENT_TIMESTAMP AT TIME ZONE $1)::time) < TIME '08:00') AS too_early,
        (((CURRENT_TIMESTAMP AT TIME ZONE $1)::time) >= TIME '12:00') AS too_late,
        (CURRENT_TIMESTAMP) AS server_now,
        (CURRENT_TIMESTAMP AT TIME ZONE $1) AS tz_now
    `,
      [WALK_IN_TZ]
    );

    const timeRow = timeCheckResult.rows[0];
    console.log('[walk-in time check] staff join', {
      queueTz: WALK_IN_TZ,
      serverNow: timeRow?.server_now,
      tzNow: timeRow?.tz_now,
      tooEarly: timeRow?.too_early,
      tooLate: timeRow?.too_late,
    });

    // if (timeCheckResult.rows[0]?.too_early) {
    //   return res.status(400).json({
    //     message: 'Walk-in queue is not yet open. Queue opens at 8:00 AM.',
    //     details: {
    //       queueTz: WALK_IN_TZ,
    //       serverNow: timeRow?.server_now,
    //       tzNow: timeRow?.tz_now,
    //       tooEarly: timeRow?.too_early,
    //       tooLate: timeRow?.too_late,
    //     }
    //   });
    // }

    // if (timeCheckResult.rows[0]?.too_late) {
    //   return res.status(400).json({
    //     message: 'Walk-in queue is closed for today. New joins are accepted from 8:00 AM to 12:00 PM only.',
    //     details: {
    //       queueTz: WALK_IN_TZ,
    //       serverNow: timeRow?.server_now,
    //       tzNow: timeRow?.tz_now,
    //       tooEarly: timeRow?.too_early,
    //       tooLate: timeRow?.too_late,
    //     }
    //   });
    // }

    const {
      patientEmail,
      reasonForVisit,
      doctorId,
      target, // 'SELF' or 'DEPENDENT'
      existing_patient_id, // ID of an already-existing patient (from search/select flow)
      // Primary patient data
      primary_first_name,
      primary_middle_name,
      primary_last_name,
      primary_phone,
      primary_gender,
      primary_dob,
      primary_address,
      // Dependent patient data (if target is 'DEPENDENT')
      dependent_first_name,
      dependent_middle_name,
      dependent_last_name,
      dependent_relationship,
      dependent_gender,
      dependent_dob,
      dependent_phone,
      dependent_address,
    } = req.body;

    // Normalize empty strings to null for optional fields (matching appointment behavior)
    const dependent_middle_name_normalized = dependent_middle_name && dependent_middle_name.trim() ? dependent_middle_name.trim() : null;
    const dependent_phone_normalized = dependent_phone && dependent_phone.trim() ? dependent_phone.trim() : null;
    const dependent_address_normalized = dependent_address && dependent_address.trim() ? dependent_address.trim() : null;

    const finalEmail = patientEmail && patientEmail.trim() ? patientEmail.trim() : null;

    const finalDoctorId = doctorId;

    if (!finalDoctorId || !target) {
      return res.status(400).json({
        message: 'Missing required fields: doctorId/doctorUserId, target'
      });
    }

    const finalReason = reasonForVisit && reasonForVisit.trim() ? reasonForVisit.trim() : 'General Consultation';

    let patientUserId: string | null = null;
    let patientId: string | null = null;

    // PRIORITY 1: If an existing patient ID was provided (staff selected from search results),
    // verify it exists and use it directly. This prevents duplicate patient creation
    // for patients without email who are returning for another visit.
    if (existing_patient_id) {
      const existingByIdRes = await pool.query(
        'SELECT id, user_id FROM patients WHERE id = $1 LIMIT 1',
        [existing_patient_id]
      );
      if (existingByIdRes.rowCount && existingByIdRes.rowCount > 0) {
        patientId = existingByIdRes.rows[0].id;
        patientUserId = existingByIdRes.rows[0].user_id;

        // "Self-Healing" Demographic Update:
        // If this is an existing patient, use the provided walk-in data to fill in any MISSING profile fields.
        try {
          await pool.query(
            `UPDATE patients 
             SET 
               phone_number = COALESCE(phone_number, $2),
               date_of_birth = COALESCE(date_of_birth, $3),
               gender = COALESCE(gender, $4),
               address = COALESCE(address, $5),
               email = COALESCE(email, $6),
               middle_name = COALESCE(middle_name, $7),
               updated_at = NOW()
             WHERE id = $1`,
            [
              patientId, 
              primary_phone || null, 
              (primary_dob && primary_dob !== '1900-01-01') ? primary_dob : null, 
              primary_gender || null, 
              primary_address || null, 
              finalEmail,
              primary_middle_name || null
            ]
          );
        } catch (updateErr) {
          console.error('[createStaffQueue] Silent update of existing patient failed:', updateErr);
        }
        
        console.log('[createStaffQueue] Using and self-healing existing patient by ID:', patientId);
      }
    }

    // PRIORITY 2: Check if a patient record already exists with this email
    if (!patientId) {
      let existingPatientByEmailRes = { rowCount: 0, rows: [] as any[] };
      if (finalEmail) {
        existingPatientByEmailRes = await pool.query(
          'SELECT id, user_id FROM patients WHERE LOWER(email::text) = LOWER($1) AND relationship_to_user = $2 LIMIT 1',
          [finalEmail, 'SELF']
        );
      }

      if (existingPatientByEmailRes.rowCount && existingPatientByEmailRes.rowCount > 0) {
        // Patient record already exists with this email - use it
        patientId = existingPatientByEmailRes.rows[0].id;
        patientUserId = existingPatientByEmailRes.rows[0].user_id;
      } else {
        // PRIORITY 3: No patient record exists - check if user exists for this email
        let userRes = { rowCount: 0, rows: [] as any[] };
        if (finalEmail) {
          userRes = await pool.query('SELECT id FROM users WHERE LOWER(email) = LOWER($1)', [finalEmail]);
        }
        if (userRes.rowCount && userRes.rowCount > 0) {
          patientUserId = userRes.rows[0].id;
          // Get primary patient for this user
          const patientRes = await pool.query(
            'SELECT id FROM patients WHERE user_id = $1 AND relationship_to_user = $2',
            [patientUserId, 'SELF']
          );
          if (patientRes.rowCount && patientRes.rowCount > 0) {
            patientId = patientRes.rows[0].id;
          }
        }

        // PRIORITY 4: Robust De-duplication Fallback (Name + DOB)
        // If no email match, check if a patient with same name and DOB already exists.
        // DANGER: Only match if the DOB is NOT our placeholder '1900-01-01'.
        // If staff didn't enter a DOB, we should NOT auto-match based on name alone.
        if (!patientId && primary_first_name && primary_last_name && primary_dob && primary_dob !== '1900-01-01') {
          console.log('[createStaffQueue] Checking name+DOB fallback for:', primary_first_name, primary_last_name, primary_dob);
          const robustMatchRes = await pool.query(
            `SELECT id, user_id FROM patients 
             WHERE LOWER(TRIM(first_name)) = LOWER(TRIM($1)) 
             AND LOWER(TRIM(last_name)) = LOWER(TRIM($2)) 
             AND date_of_birth = $3 
             AND relationship_to_user = 'SELF'
             LIMIT 1`,
            [primary_first_name, primary_last_name, primary_dob]
          );
          
          if (robustMatchRes.rowCount && robustMatchRes.rowCount > 0) {
            patientId = robustMatchRes.rows[0].id;
            patientUserId = robustMatchRes.rows[0].user_id;
            console.log('[createStaffQueue] Robust match found via Name+DOB:', patientId);
          }
        }

        // PRIORITY 5: If still no patientId, create new patient record
        if (!patientId) {
          if (!primary_first_name || !primary_last_name) {
            return res.status(400).json({ message: 'Missing required primary patient fields: first, last name.' });
          }
          
          // Use default values for optional fields if they are missing
          const finalMiddleName = primary_middle_name && primary_middle_name.trim() ? primary_middle_name.trim() : null;
          const finalPhone = primary_phone && primary_phone.trim() ? primary_phone.trim() : null;
          const finalAddress = primary_address && primary_address.trim() ? primary_address.trim() : null;
          const finalGender = primary_gender || 'OTHER';
          const finalDob = primary_dob || '1900-01-01'; // Default placeholder DOB if missing

          try {
            const insertPatientRes = await pool.query(
              `INSERT INTO patients (
              user_id, first_name, middle_name, last_name, phone_number, gender, date_of_birth, address, relationship_to_user, profile_completed, email
            ) VALUES (
                  $1, $2, $3, $4, $5, $6, $7, $8, 'SELF', false, $9
            ) RETURNING id`,
              [patientUserId, primary_first_name, finalMiddleName, primary_last_name, finalPhone, finalGender, finalDob, finalAddress, finalEmail]
            );
            patientId = insertPatientRes.rows[0].id;
          } catch (insertError: any) {
            // If duplicate key error, try to fetch the existing patient
              if (insertError.code === '23505' && insertError.constraint === 'patients_email_key' && finalEmail) {
              const retryPatientRes = await pool.query(
                'SELECT id FROM patients WHERE email = $1 AND relationship_to_user = $2 LIMIT 1',
                [finalEmail, 'SELF']
              );
              if (retryPatientRes.rowCount && retryPatientRes.rowCount > 0) {
                patientId = retryPatientRes.rows[0].id;
              } else {
                throw insertError;
              }
            } else {
              throw insertError;
            }
          }
        }
      }
    }

    // Handle dependent patient creation (target === 'DEPENDENT')
    if (target === 'DEPENDENT') {
      // Check required fields - phone and address can be optional for dependents (like in appointments)
      if (!dependent_first_name || !dependent_last_name || !dependent_relationship || !dependent_gender || !dependent_dob) {
        return res.status(400).json({ message: 'Missing required dependent fields: first name, last name, gender, dob, relationship.' });
      }

      // Use normalized values (empty strings converted to null)
      const dependent_middle_name_final = dependent_middle_name_normalized;
      const dependent_phone_final = dependent_phone_normalized;
      const dependent_address_final = dependent_address_normalized;

      // For dependents, we need to link them to the primary patient
      // The primary patient might have user_id (if email exists in users table) or NULL (if partial patient)
      let primaryUserForDependent = patientUserId; // This can be NULL for partial patients

      // If we don't have patientUserId but have patientId, get the primary patient's user_id (which might be NULL)
      if (primaryUserForDependent === null && patientId) {
        const primaryPatientRes = await pool.query(
          'SELECT user_id FROM patients WHERE id = $1',
          [patientId]
        );
        if (primaryPatientRes.rowCount && primaryPatientRes.rowCount > 0) {
          primaryUserForDependent = primaryPatientRes.rows[0].user_id; // Can be NULL
        }
      }

      // If we still don't have patientId or patientUserId, we need to find/create the primary patient first
      if (!patientId && !primaryUserForDependent && finalEmail) {
        // Try to find primary patient by email
        const primaryByEmailRes = await pool.query(
          'SELECT id, user_id FROM patients WHERE email = $1 AND relationship_to_user = $2 LIMIT 1',
          [finalEmail, 'SELF']
        );
        if (primaryByEmailRes.rowCount && primaryByEmailRes.rowCount > 0) {
          patientId = primaryByEmailRes.rows[0].id;
          primaryUserForDependent = primaryByEmailRes.rows[0].user_id; // Can be NULL
        }
      }

      // Check if dependent already exists
      // Strategy: If primary has user_id, check by user_id + name + relationship
      // If primary has NULL user_id (partial patient), check by primary patient_id association
      // Since dependents can share user_id with primary, or have NULL user_id, we check both scenarios
      let existingDependentRes;

      if (primaryUserForDependent) {
        // Primary has user_id - check dependents linked to that user_id
        existingDependentRes = await pool.query(
          `SELECT id FROM patients 
           WHERE user_id = $1 
           AND LOWER(first_name) = LOWER($2) 
           AND LOWER(last_name) = LOWER($3) 
           AND relationship_to_user = $4 
           AND relationship_to_user != 'SELF'
           LIMIT 1`,
          [primaryUserForDependent, dependent_first_name, dependent_last_name, dependent_relationship]
        );
      }

      // Also check if dependent exists with NULL user_id but same name/relationship
      // This handles the case where primary patient has NULL user_id
      if ((!existingDependentRes || !existingDependentRes.rowCount || existingDependentRes.rowCount === 0) && patientId) {
        // Check if there's a dependent with same name/relationship that might be linked via other means
        // For now, if primary has NULL user_id, we allow creating new dependent (will also have NULL user_id)
        // This matches the appointment behavior where partial patients can have dependents
      }

      if (existingDependentRes && existingDependentRes.rowCount && existingDependentRes.rowCount > 0) {
        // Dependent already exists - use it
        patientId = existingDependentRes.rows[0].id;
      } else {
        // Create new dependent - link to primary user_id (if exists) and store email
        try {
          const dependentRes = await pool.query(
            `INSERT INTO patients (
            user_id, first_name, middle_name, last_name, phone_number, gender, date_of_birth, address, relationship_to_user, profile_completed, email
          ) VALUES (
                $1, $2, $3, $4, $5, $6, $7, $8, $9, false, $10
          ) RETURNING id`,
            [primaryUserForDependent, dependent_first_name, dependent_middle_name_final, dependent_last_name, dependent_phone_final, dependent_gender, dependent_dob, dependent_address_final, dependent_relationship, finalEmail]
          );
          patientId = dependentRes.rows[0].id;
        } catch (insertError: any) {
          // If insert fails, try to find existing dependent one more time
          if (primaryUserForDependent || finalEmail) {
            const retryDependentRes = await pool.query(
              `SELECT id FROM patients 
               WHERE (user_id = $1 OR email = $2)
               AND first_name = $3 
               AND last_name = $4 
               AND relationship_to_user = $5 
               LIMIT 1`,
              [primaryUserForDependent, finalEmail, dependent_first_name, dependent_last_name, dependent_relationship]
            );
            if (retryDependentRes.rowCount && retryDependentRes.rowCount > 0) {
              patientId = retryDependentRes.rows[0].id;
            } else {
              throw insertError;
            }
          } else {
            throw insertError;
          }
        }
      }
    }

    // Get doctor ID from either user ID or doctor profile ID (only active doctors)
    const doctorRes = await pool.query(
      `SELECT d.id, d.first_name, d.last_name 
       FROM doctors d 
       JOIN users u ON d.user_id = u.id 
       WHERE (d.user_id = $1 OR d.id = $1) 
       AND u.is_active = true`,
      [finalDoctorId]
    );
    if (doctorRes.rowCount === 0) {
      return res.status(404).json({ message: 'Doctor not found or is currently deactivated' });
    }
    const actualDoctorId = doctorRes.rows[0].id;
    const doctorName = `${doctorRes.rows[0].first_name} ${doctorRes.rows[0].last_name}`.trim();

    // Block staff join if doctor is marked as closed today
    const exceptionCheck = await pool.query(
      'SELECT is_closed, reason FROM doctor_exceptions WHERE doctor_id = $1 AND exception_date = CURRENT_DATE',
      [actualDoctorId]
    );
    if (exceptionCheck.rowCount && exceptionCheck.rowCount > 0 && exceptionCheck.rows[0].is_closed) {
      return res.status(400).json({ 
        message: `The doctor is marked as CLOSED today${exceptionCheck.rows[0].reason ? ': ' + exceptionCheck.rows[0].reason : ''}. Join queue is disabled to avoid inconvenience.`,
        code: 'DOCTOR_CLOSED'
      });
    }

    if (!actualDoctorId) {
      return res.status(400).json({ message: 'Doctor ID not found' });
    }

    if (!patientId) {
      return res.status(400).json({ message: 'Patient ID not found' });
    }
    if (!actualDoctorId) {
      return res.status(400).json({ message: 'Doctor ID not found' });
    }
    // Before creating a new queue entry, check if patient is already in today's queue for this doctor
    // Check 1: by exact patient_id (Only check if patientId is valid to avoid broad NULL matches)
    let existingQueueRes: any = { rowCount: 0, rows: [] };
    if (patientId) {
      existingQueueRes = await pool.query(
        `SELECT * FROM queue
         WHERE doctor_id = $1
           AND patient_id = $2
           AND queue_date = CURRENT_DATE
           AND status IN ('WAITING','ARRIVED','CALLING','SERVING')
         ORDER BY created_at DESC
         LIMIT 1`,
        [actualDoctorId, patientId]
      );
    }

    // Check 2: by email (case-insensitive) — catches cases where patient_id differs but same person
    let existingByEmailRes: any = { rowCount: 0, rows: [] };
    if (finalEmail && (!existingQueueRes.rowCount || existingQueueRes.rowCount === 0)) {
      existingByEmailRes = await pool.query(
        `SELECT q.* FROM queue q
         JOIN patients p ON q.patient_id = p.id
         LEFT JOIN users u ON p.user_id = u.id
         WHERE q.doctor_id = $1
           AND q.queue_date = CURRENT_DATE
           AND q.status IN ('WAITING','ARRIVED','CALLING','SERVING')
           AND (LOWER(p.email::text) = LOWER($2) OR LOWER(u.email) = LOWER($2))
         ORDER BY q.created_at DESC
         LIMIT 1`,
        [actualDoctorId, finalEmail]
      );
    }

    let queueEntry: any;

    if (existingQueueRes.rowCount && existingQueueRes.rowCount > 0) {
      // BLOCK duplicate join and inform staff
      return res.status(400).json({ 
        message: 'This patient is already in the queue for this doctor today.',
        code: 'ALREADY_IN_QUEUE',
        existingEntry: existingQueueRes.rows[0]
      });
    } else if (existingByEmailRes.rowCount && existingByEmailRes.rowCount > 0) {
      // Same email already in this doctor's queue today
      return res.status(400).json({ 
        message: 'A patient with this email is already in the queue for this doctor today.',
        code: 'ALREADY_IN_QUEUE',
        existingEntry: existingByEmailRes.rows[0]
      });
    } else {
      // Create new walk-in queue entry with staff ID
      queueEntry = await queueService.addPatientToQueue(
        patientId,
        actualDoctorId,
        'walk-in',
        finalReason,
        undefined,
        'ARRIVED'
      );

      // Update queue entry to set created_by_staff_id
      await pool.query(
        'UPDATE queue SET created_by_staff_id = $1 WHERE id = $2',
        [userId, queueEntry.id]
      );

      // Add created_by_staff_id to the returned queue entry
      queueEntry.created_by_staff_id = userId;
    }

    // Emit real-time updates asynchronously so it doesn't delay the API response
    // We already have the queueEntry, so just broadcast it
    (async () => {
      try {
        // Use socketService for consistent broadcasting
        socketService.broadcastPatientJoinedQueue({
          queueId: queueEntry.id,
          patientId: patientUserId || '',
          doctorId: finalDoctorId,
          queueNumber: queueEntry.queue_number,
          patientName: queueEntry.patient_name || `${primary_first_name} ${primary_last_name}`,
          doctorName: doctorName,
          queueType: 'walk-in',
          status: 'WAITING',
          timestamp: new Date().toISOString()
        });

        const io = (global as any).io;
        if (io) {
          // Targeted emission for doctor room and staff
          io.to(`queue:doctor:${finalDoctorId}`).to('staff:all').emit('queue:update', { doctorId: finalDoctorId, action: 'patient_added', queueId: queueEntry.id });
          io.to('staff:all').emit('queue:patient_joined', { patientUserId, doctorId: finalDoctorId, queueEntry });
          
          // Emit to patient's personal room if they have a user account
          if (patientUserId) {
            io.to(`queue:patient:${patientUserId}`).emit('queue:patient_added', {
              queueEntry,
              doctorId: finalDoctorId,
              message: 'You have been added to the queue'
            });
          }
          
          // Staff only view
          io.to('staff:all').emit('queue:global_update', { doctorId: finalDoctorId, action: 'patient_added' });
        }
      } catch (socketError) {
        console.error('Non-blocking socket emission failed:', socketError);
      }
    })();

    res.status(201).json({
      message: 'Patient successfully added to queue',
      queueEntry,
      patientId,
      patientUserId
    });
  } catch (error: any) {
    console.error('Error creating staff queue:', error);
    res.status(500).json({
      message: 'Failed to add patient to queue',
      error: error.message
    });
  }
};

export const getStaffQueue = async (req: Request, res: Response) => {
  try {
    // Expire past-day entries before returning any data (singleton per day, instant after first call)
    await queueModel.autoExpireOldQueues();

    const userId = (req as any).user?.id;
    const userRole = (req as any).user?.role;
    if (!userId) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    // ADMIN sees all queues - no staff assignment filtering
    const isAdmin = userRole === 'ADMIN';

    // Auto-join all approved appointments for today before fetching queue
    try {
      const { autoJoinAllApprovedTodayAppointments } = await import('./queue.service.js');
      await autoJoinAllApprovedTodayAppointments();
    } catch (autoJoinError: any) {
      // Log but don't fail the request
      console.error('⚠️ Auto-join check failed:', autoJoinError.message);
    }

    // Get query parameters
    const {
      status,
      type,
      dateFrom,
      dateTo,
      patientName,
      doctorName,
      doctorId,
      search,
      showPendingOnly,
      page = 1,
      limit = 100
    } = req.query as any;

    // Use database CURRENT_DATE for all queries (avoid timezone mismatches)

    // Build the query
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
        qe.was_arrived_before_skip,
        p.first_name as patient_first_name,
        p.middle_name as patient_middle_name,
        p.last_name as patient_last_name,
        p.relationship_to_user,
        p.date_of_birth as patient_dob,
        p.gender as patient_gender,
        p.address as patient_address,
        p.user_id as patient_user_id,
        p.email as patient_email_direct,
        pu.email as patient_email,
        p.phone_number as patient_phone,
        primary_patient.first_name as primary_user_first_name,
        primary_patient.last_name as primary_user_last_name,
        primary_patient.email as primary_user_email,
        primary_patient.phone_number as primary_user_phone,
        primary_patient.address as primary_user_address,
        primary_patient.date_of_birth as primary_user_dob,
        primary_patient.gender as primary_user_gender,
        primary_patient.id as primary_patient_id,
        primary_pu.email as primary_user_email_from_users,
        qe.created_by_staff_id,
        d.first_name as doctor_first_name,
        d.middle_name as doctor_middle_name,
        d.last_name as doctor_last_name,
        d.specialization as doctor_specialization,
        d.consultation_fee as doctor_consultation_fee
      FROM queue qe
      LEFT JOIN patients p ON qe.patient_id = p.id
      LEFT JOIN users pu ON p.user_id = pu.id
      -- For dependents: find primary patient by shared user_id
      -- For partial patients (user_id = NULL), we need to find the primary patient differently
      -- Strategy: If dependent has user_id, find primary by user_id. If NULL, we'll handle in the response logic.
      LEFT JOIN patients primary_patient ON (
        -- Case 1: Dependent has user_id - find primary by user_id
        (p.relationship_to_user != 'SELF' AND p.user_id IS NOT NULL AND primary_patient.user_id = p.user_id AND primary_patient.relationship_to_user = 'SELF')
        OR
        -- Case 2: This is the primary patient itself
        (p.relationship_to_user = 'SELF' AND primary_patient.id = p.id)
      )
      LEFT JOIN users primary_pu ON primary_patient.user_id = primary_pu.id
      LEFT JOIN doctors d ON qe.doctor_id = d.id
      LEFT JOIN users du ON d.user_id = du.id
      WHERE qe.queue_date = CURRENT_DATE
    `;

    const queryParams: any[] = [];
    let paramCount = 1;

    // Apply staff assignment filtering (only for STAFF role, not ADMIN/SUPERADMIN)
    if (userRole === 'STAFF') {
      // Look up this staff member's assigned doctor
      const staffResult = await pool.query(
        'SELECT assigned_doctor_id FROM staff WHERE user_id = $1',
        [userId]
      );
      const staffAssignedDoctorUserId = staffResult.rows[0]?.assigned_doctor_id || null;

      if (staffAssignedDoctorUserId) {
        // Staff is assigned to a specific doctor - only show that doctor's queue entries
        query += ` AND d.user_id = $${paramCount}`;
        queryParams.push(staffAssignedDoctorUserId);
        paramCount++;
      } else {
        // General staff (unassigned) - show entries for doctors with NO assigned staff
        query += ` AND NOT EXISTS (
          SELECT 1 FROM staff s
          WHERE s.assigned_doctor_id = d.user_id
          AND s.assigned_doctor_id IS NOT NULL
        )`;
      }
    }

    // Add filters
    if (status) {
      query += ` AND qe.status = $${paramCount}`;
      queryParams.push(status);
      paramCount++;
    }

    if (type) {
      query += ` AND qe.queue_type = $${paramCount}`;
      queryParams.push(type);
      paramCount++;
    }

    if (dateFrom) {
      query += ` AND qe.created_at >= $${paramCount}`;
      queryParams.push(dateFrom);
      paramCount++;
    }

    if (dateTo) {
      query += ` AND qe.created_at <= $${paramCount}`;
      queryParams.push(dateTo);
      paramCount++;
    }

    if (patientName) {
      query += ` AND (p.first_name ILIKE $${paramCount} OR p.last_name ILIKE $${paramCount + 1})`;
      queryParams.push(`%${patientName}%`, `%${patientName}%`);
      paramCount += 2;
    }

    if (!doctorId && doctorName) {
      query += ` AND ((d.first_name ILIKE $${paramCount} OR d.last_name ILIKE $${paramCount + 1}) OR (du.first_name ILIKE $${paramCount + 2} OR du.last_name ILIKE $${paramCount + 3}))`;
      queryParams.push(`%${doctorName}%`, `%${doctorName}%`, `%${doctorName}%`, `%${doctorName}%`);
      paramCount += 4;
    }

    if (doctorId) {
      // Support both doctor record ID and user ID (frontend sends user IDs)
      query += ` AND (qe.doctor_id = $${paramCount} OR qe.doctor_id IN (SELECT id FROM doctors WHERE user_id = $${paramCount}))`;
      queryParams.push(doctorId);
      paramCount++;
    }

    if (search) {
      const searchParam = `%${search}%`;
      query += ` AND (
        p.first_name ILIKE $${paramCount} OR 
        p.last_name ILIKE $${paramCount} OR 
        p.email ILIKE $${paramCount} OR
        pu.email ILIKE $${paramCount} OR
        primary_patient.email ILIKE $${paramCount} OR
        primary_pu.email ILIKE $${paramCount} OR
        qe.reason_for_visit ILIKE $${paramCount} OR
        qe.queue_number::text ILIKE $${paramCount}
      )`;
      queryParams.push(searchParam);
      paramCount++;
    }

    if (showPendingOnly === 'true') {
      query += ` AND qe.status IN ('WAITING', 'SERVING')`;
    }

    // Add ordering - sort by queue number only (skipped patients stay in their position)
    query += ` ORDER BY qe.queue_number ASC`;

    // Add pagination
    const offset = (Number(page) - 1) * Number(limit);
    query += ` LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    queryParams.push(Number(limit), offset);

    // Execute query
    const result = await pool.query(query, queryParams);

    // Get total count for pagination
    let countQuery = `
      SELECT COUNT(*) as total
      FROM queue qe
      LEFT JOIN patients p ON qe.patient_id = p.id
      LEFT JOIN users pu ON p.user_id = pu.id
      LEFT JOIN doctors d ON qe.doctor_id = d.id
      LEFT JOIN users du ON d.user_id = du.id
      WHERE qe.queue_date = CURRENT_DATE
    `;

    const countParams: any[] = [];
    let countParamCount = 1;

    // Apply same staff assignment filtering for count (only for STAFF)
    if (userRole === 'STAFF') {
      const staffResult = await pool.query(
        'SELECT assigned_doctor_id FROM staff WHERE user_id = $1',
        [userId]
      );
      const staffAssignedDoctorUserId = staffResult.rows[0]?.assigned_doctor_id || null;

      if (staffAssignedDoctorUserId) {
        countQuery += ` AND qe.doctor_id IN (SELECT id FROM doctors WHERE user_id = $${countParamCount})`;
        countParams.push(staffAssignedDoctorUserId);
        countParamCount++;
      } else {
        countQuery += ` AND NOT EXISTS (
          SELECT 1 FROM staff s
          JOIN doctors d ON s.assigned_doctor_id = d.user_id
          WHERE d.id = qe.doctor_id
          AND s.assigned_doctor_id IS NOT NULL
        )`;
      }
    }

    // Apply same filters for count
    if (status) {
      countQuery += ` AND qe.status = $${countParamCount}`;
      countParams.push(status);
      countParamCount++;
    }

    if (type) {
      countQuery += ` AND qe.queue_type = $${countParamCount}`;
      countParams.push(type);
      countParamCount++;
    }

    if (dateFrom) {
      countQuery += ` AND qe.created_at >= $${countParamCount}`;
      countParams.push(dateFrom);
      countParamCount++;
    }

    if (dateTo) {
      countQuery += ` AND qe.created_at <= $${countParamCount}`;
      countParams.push(dateTo);
      countParamCount++;
    }

    if (patientName) {
      countQuery += ` AND (pu.first_name ILIKE $${countParamCount} OR pu.last_name ILIKE $${countParamCount + 1})`;
      countParams.push(`%${patientName}%`, `%${patientName}%`);
      countParamCount += 2;
    }

    if (!doctorId && doctorName) {
      countQuery += ` AND ((d.first_name ILIKE $${countParamCount} OR d.last_name ILIKE $${countParamCount + 1}) OR (du.first_name ILIKE $${countParamCount + 2} OR du.last_name ILIKE $${countParamCount + 3}))`;
      countParams.push(`%${doctorName}%`, `%${doctorName}%`, `%${doctorName}%`, `%${doctorName}%`);
      countParamCount += 4;
    }

    if (doctorId) {
      // Support both doctor record ID and user ID (frontend sends user IDs)
      countQuery += ` AND (qe.doctor_id = $${countParamCount} OR qe.doctor_id IN (SELECT id FROM doctors WHERE user_id = $${countParamCount}))`;
      countParams.push(doctorId);
      countParamCount++;
    }

    if (search) {
      countQuery += ` AND (
        pu.first_name ILIKE $${countParamCount} OR 
        pu.last_name ILIKE $${countParamCount} OR 
        pu.email ILIKE $${countParamCount} OR
        qe.reason_for_visit ILIKE $${countParamCount} OR
        qe.queue_number::text ILIKE $${countParamCount}
      )`;
      countParams.push(`%${search}%`);
      countParams.push(`%${search}%`);
      countParams.push(`%${search}%`);
      countParams.push(`%${search}%`);
      countParams.push(`%${search}%`);
      countParamCount += 5;
    }

    if (showPendingOnly === 'true') {
      countQuery += ` AND qe.status IN ('WAITING', 'SERVING')`;
    }

    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].total);

    // Calculate stats
    let statsQuery = `
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN status IN ('WAITING', 'ARRIVED', 'CALLING', 'SERVING') THEN 1 END) as active,
        COUNT(CASE WHEN status = 'WAITING' THEN 1 END) as waiting,
        COUNT(CASE WHEN status = 'ARRIVED' THEN 1 END) as arrived,
        COUNT(CASE WHEN status = 'CALLING' THEN 1 END) as calling,
        COUNT(CASE WHEN status = 'SERVING' THEN 1 END) as serving,
        COUNT(CASE WHEN status = 'SKIPPED' THEN 1 END) as skipped,
        COUNT(CASE WHEN status = 'DONE' THEN 1 END) as done,
        COUNT(CASE WHEN status = 'CANCELLED' THEN 1 END) as cancelled,
        COUNT(CASE WHEN queue_type = 'walk-in' THEN 1 END) as walk_in_count,
        COUNT(CASE WHEN queue_type = 'appointment' THEN 1 END) as scheduled_count
      FROM queue qe
      LEFT JOIN patients p ON qe.patient_id = p.id
      LEFT JOIN doctors d ON qe.doctor_id = d.id
      WHERE qe.queue_date = CURRENT_DATE
    `;

    const statsParams: any[] = [];
    let statsParamCount = 1;

    // Apply same staff assignment filtering for stats (only for STAFF)
    if (userRole === 'STAFF') {
      const staffResult = await pool.query(
        'SELECT assigned_doctor_id FROM staff WHERE user_id = $1',
        [userId]
      );
      const staffAssignedDoctorUserId = staffResult.rows[0]?.assigned_doctor_id || null;

      if (staffAssignedDoctorUserId) {
        statsQuery += ` AND qe.doctor_id IN (SELECT id FROM doctors WHERE user_id = $${statsParamCount})`;
        statsParams.push(staffAssignedDoctorUserId);
        statsParamCount++;
      } else {
        statsQuery += ` AND NOT EXISTS (
          SELECT 1 FROM staff s
          JOIN doctors d ON s.assigned_doctor_id = d.user_id
          WHERE d.id = qe.doctor_id
          AND s.assigned_doctor_id IS NOT NULL
        )`;
      }
    }

    // Apply same filters for stats
    if (dateFrom) {
      statsQuery += ` AND qe.created_at >= $${statsParamCount}`;
      statsParams.push(dateFrom);
      statsParamCount++;
    }

    if (dateTo) {
      statsQuery += ` AND qe.created_at <= $${statsParamCount}`;
      statsParams.push(dateTo);
      statsParamCount++;
    }

    const statsResult = await pool.query(statsQuery, statsParams);
    const stats = statsResult.rows[0];

    // Format response - with special handling for dependents with NULL user_id (partial patients)
    const queue = await Promise.all(result.rows.map(async row => {
      // If this is a dependent and we didn't find the primary patient via JOIN, query for it
      let primaryEmail = row.primary_user_email_from_users || row.primary_user_email;
      let primaryFirstName = row.primary_user_first_name;
      let primaryLastName = row.primary_user_last_name;
      let primaryPhone = row.primary_user_phone;
      let primaryAddress = row.primary_user_address;
      let primaryDOB = row.primary_user_dob;
      let primaryGender = row.primary_user_gender;

      if ((!row.relationship_to_user || row.relationship_to_user !== 'SELF') && !primaryEmail && row.patient_user_id === null) {
        // This is a dependent with NULL user_id (partial patient) - find the primary patient
        // Look for a primary patient that also has NULL user_id and likely has an email
        // This is a best-effort match for partial patients created by staff
        const primaryRes = await pool.query(
          `SELECT email, first_name, last_name, phone_number, address, date_of_birth, gender
           FROM patients 
           WHERE user_id IS NULL 
           AND relationship_to_user = 'SELF' 
           AND email IS NOT NULL
           ORDER BY created_at DESC
           LIMIT 1`,
          []
        );
        if (primaryRes.rowCount && primaryRes.rowCount > 0) {
          primaryEmail = primaryRes.rows[0].email;
          primaryFirstName = primaryRes.rows[0].first_name;
          primaryLastName = primaryRes.rows[0].last_name;
          primaryPhone = primaryRes.rows[0].phone_number;
          primaryAddress = primaryRes.rows[0].address;
          primaryDOB = primaryRes.rows[0].date_of_birth;
          primaryGender = primaryRes.rows[0].gender;
        }
      }

      return {
        id: row.id,
        queueNumber: row.queue_number,
        status: row.status,
        type: row.queue_type,
        reasonForVisit: row.reason_for_visit,
        checkInTime: row.check_in_time,
        consultationStartTime: row.consultation_start_time,
        consultationEndTime: row.consultation_end_time,
        wasArrivedBeforeSkip: row.was_arrived_before_skip,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        appointmentId: row.appointment_id,
        patient: {
          id: row.patient_id,
          firstName: row.patient_first_name,
          lastName: row.patient_last_name,
          primaryPatientId: row.primary_patient_id,
          // For dependents (relationship_to_user != 'SELF'), use primary patient's email
          // For primary patients (SELF), use their own email
          // If primary patient email not found but this is a dependent, try to find primary patient by querying again
          email: (() => {
            if (row.relationship_to_user && row.relationship_to_user !== 'SELF') {
              // Dependent - use primary's email (now includes fallback query result)
              if (primaryEmail) {
                return primaryEmail;
              }
              // If no primary email found, fallback to patient's own email (should be NULL for dependents, but just in case)
              return row.patient_email || row.patient_email_direct || null;
            } else {
              // Primary patient - use own email
              return row.patient_email || row.patient_email_direct || null;
            }
          })(),
          phone: row.patient_phone,
          relationshipToUser: row.relationship_to_user,
          dateOfBirth: row.date_of_birth,
          gender: row.gender,
          address: row.address,
          primaryUserFirstName: primaryFirstName || row.primary_user_first_name,
          primaryUserLastName: primaryLastName || row.primary_user_last_name,
          primaryUserEmail: primaryEmail || row.primary_user_email_from_users || row.primary_user_email,
          primaryUserPhone: primaryPhone || row.primary_user_phone,
          primaryUserAddress: primaryAddress || row.primary_user_address,
          primaryUserDOB: primaryDOB || row.primary_user_dob,
          primaryUserGender: primaryGender || row.primary_user_gender,
          userId: row.patient_user_id
        },
        createdByStaffId: row.created_by_staff_id,
        doctor: {
          id: row.doctor_id,
          firstName: row.doctor_first_name,
          lastName: row.doctor_last_name,
          specialization: row.doctor_specialization,
          consultationFee: row.doctor_consultation_fee
        }
      };
    }));

    res.status(200).json({
      queue,
      stats: {
        total: parseInt(stats.total),
        waiting: parseInt(stats.waiting),
        arrived: parseInt(stats.arrived),
        calling: parseInt(stats.calling),
        serving: parseInt(stats.serving),
        skipped: parseInt(stats.skipped),
        done: parseInt(stats.done),
        cancelled: parseInt(stats.cancelled),
        walkInCount: parseInt(stats.walk_in_count),
        scheduledCount: parseInt(stats.scheduled_count)
      },
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit))
      }
    });

  } catch (error: any) {
    console.error('Error fetching staff queue:', error);
    res.status(500).json({ message: 'Failed to fetch staff queue', error: error.message });
  }
};

export const rejoinQueue = async (req: Request, res: Response) => {
  try {
    const { queueId } = req.params;
    const userId = (req as any).user?.id;

    if (!queueId) {
      return res.status(400).json({ message: 'Queue ID is required' });
    }

    // Get the old entry to copy its details
    const oldEntryResult = await pool.query(
      'SELECT doctor_id, patient_id, reason_for_visit, queue_type FROM queue WHERE id = $1',
      [queueId]
    );

    if (oldEntryResult.rowCount === 0) {
      return res.status(404).json({ message: 'Original queue entry not found' });
    }

    const oldEntry = oldEntryResult.rows[0];

    // Mark the original SKIPPED entry as CANCELLED (removes from NAWC stats)
    // We use 'CANCELLED' because 'REJOINED' is not in the queue_status enum
    await pool.query(
      'UPDATE queue SET status = $1, updated_at = NOW() WHERE id = $2',
      ['CANCELLED', queueId]
    );

    // Create a NEW entry via the queue service
    // This will generate a NEW sequential queue number for today
    const newEntry = await queueService.addPatientToQueue(
      oldEntry.patient_id,
      oldEntry.doctor_id,
      oldEntry.queue_type,
      oldEntry.reason_for_visit
    );

    // Track who did the rejoining
    if (userId) {
      await pool.query(
        'UPDATE queue SET created_by_staff_id = $1 WHERE id = $2',
        [userId, newEntry.id]
      );
    }

    // Broadcast the update to the doctor and staff
    const doctorResult = await pool.query('SELECT user_id FROM doctors WHERE id = $1', [oldEntry.doctor_id]);
    if (doctorResult.rowCount > 0) {
      const doctorUserId = doctorResult.rows[0].user_id;
      
      // Update the full queue list via helper
      await broadcastQueueUpdate(doctorUserId);
      
      // Broadcast specific join event
      const patientResult = await pool.query('SELECT first_name, last_name FROM patients WHERE id = $1', [oldEntry.patient_id]);
      const patientName = patientResult.rows[0] ? `${patientResult.rows[0].first_name} ${patientResult.rows[0].last_name}` : 'Patient';
      
      socketService.broadcastPatientJoinedQueue({
        queueId: newEntry.id,
        patientId: '', // We don't have user_id here easily, but it's okay for staff view
        doctorId: doctorUserId,
        queueNumber: newEntry.queue_number,
        patientName: patientName,
        doctorName: '', // Optional
        queueType: oldEntry.queue_type,
        status: 'WAITING',
        timestamp: new Date().toISOString()
      });
    }

    res.status(201).json({
      message: 'Patient successfully rejoined the queue with a new number',
      queueEntry: newEntry
    });
  } catch (error: any) {
    console.error('[QueueController] rejoinQueue error:', error);
    res.status(500).json({
      message: 'Failed to rejoin queue',
      error: error.message
    });
  }
};



export const getPublicQueue = async (req: Request, res: Response) => {
  try {
    const queue = await queueService.getClinicWideQueue();
    res.status(200).json(queue);
  } catch (error: any) {
    console.error('Error fetching public queue:', error);
    res.status(500).json({ message: 'Failed to fetch public queue', error: error.message });
  }
};
