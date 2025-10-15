import { Request, Response } from 'express';
import { pool } from '../../../config/database';
import { socketService } from '../../../services/socket.service';
import { sendPushNotification } from '../notifications/notifications.controller';
import { getUserPushToken } from '../notifications/notifications.controller';
import { sendPushNotification as sendFCMNotification } from '../../../services/fcm.service';
import * as doctorService from '../doctor/doctor.service';

export const getAllAppointments = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    if (user.role !== 'STAFF') { return res.status(403).json({ message: 'Access denied. Staff role required.' }); }
    // Optimized query with indexes and LIMIT for better performance
    const { page = 1, limit = 50, status, search, dateFrom, dateTo } = req.query;
    const offset = (Number(page) - 1) * Number(limit);
    let query = `
      SELECT 
        a.id, a.appointment_date, a.status, a.reason_for_visit, a.notes,
        a.created_at, a.updated_at,
        p.id as patient_id, p.first_name, p.last_name, u.email, p.phone_number,
        d.id as doctor_id, d.first_name as doctor_first_name, d.last_name as doctor_last_name,
        d.specialization
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN users u ON p.user_id = u.id
      JOIN doctors d ON a.doctor_id = d.id
      WHERE 1=1
    `;
    const params: any[] = [];
    let paramCount = 0;
    if (status) { query += ` AND a.status = $${++paramCount}`; params.push(status); }
    if (search) { query += ` AND (p.first_name ILIKE $${++paramCount} OR p.last_name ILIKE $${++paramCount} OR u.email ILIKE $${++paramCount})`; const searchTerm = `%${search}%`; params.push(searchTerm, searchTerm, searchTerm); }
    if (dateFrom) { query += ` AND a.appointment_date >= $${++paramCount}`; params.push(dateFrom); }
    if (dateTo) { query += ` AND a.appointment_date <= $${++paramCount}`; params.push(dateTo); }
    query += ` ORDER BY a.appointment_date DESC LIMIT $${++paramCount} OFFSET $${++paramCount}`;
    params.push(limit, offset);
    const result = await pool.query(query, params);
    res.status(200).json(result.rows);
  } catch (error: any) {
    console.error('Error fetching appointments:', error);
    res.status(500).json({ message: 'Failed to fetch appointments', error: error.message });
  }
};

export const getAllQueueData = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    if (user.role !== 'STAFF') { return res.status(403).json({ message: 'Access denied. Staff role required.' }); }
    const allQueueData = [
      ...(await pool.query(`
        SELECT q.*, p.first_name, p.last_name, u.email, p.phone_number,
               d.first_name as doctor_first_name, d.last_name as doctor_last_name, d.specialization
        FROM queue q
        JOIN patients p ON q.patient_id = p.id
        JOIN users u ON p.user_id = u.id
        JOIN doctors d ON q.doctor_id = d.id
        WHERE q.queue_date = CURRENT_DATE
        ORDER BY q.queue_number ASC
      `)).rows.map((row: any) => ({ ...row, type: 'queue' }))
    ];
    res.status(200).json(allQueueData);
  } catch (error: any) {
    console.error('Error fetching all queue data:', error);
    res.status(500).json({ message: 'Failed to fetch queue data', error: error.message });
  }
};

export const updateAppointmentStatus = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    const { id } = req.params;
    const { status, notes } = req.body;
    if (user.role !== 'STAFF') { return res.status(403).json({ message: 'Access denied. Staff role required.' }); }
    const result = await pool.query('UPDATE appointments SET status = $1, notes = COALESCE($2, notes), updated_at = NOW() WHERE id = $3 RETURNING *', [status, notes, id]);
    if (result.rowCount === 0) { return res.status(404).json({ message: 'Appointment not found' }); }
    const updated = result.rows[0];
    try {
      socketService.broadcastAppointmentUpdated({
        id: updated.id,
        status: updated.status,
        notes: updated.notes,
        doctorId: updated.doctor_id,
        patientUserId: updated.patient_user_id,
        updated_at: updated.updated_at,
      });
    } catch (e) {
      console.error('Socket broadcast failed for appointment updated:', e);
    }
    res.status(200).json({ message: 'Appointment updated successfully', appointment: updated });
  } catch (error: any) {
    console.error('Error updating appointment:', error);
    res.status(500).json({ message: 'Failed to update appointment', error: error.message });
  }
};

// ========================================
// NEW QUEUE MANAGEMENT ENDPOINTS
// ========================================

// Mark patient as arrived (WAITING → ARRIVED)
export const markPatientAsArrived = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    const { queueEntryId } = req.params;
    if (user.role !== 'STAFF') {
      return res.status(403).json({ message: 'Access denied. Staff role required.' });
    }
    // Update queue status from WAITING to ARRIVED
    const result = await pool.query(
      'UPDATE queue SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      ['ARRIVED', queueEntryId]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Queue entry not found' });
    }
    const queueEntry = result.rows[0];
    // Get doctor info for notifications
    const doctorResult = await pool.query(
      'SELECT d.user_id FROM doctors d WHERE d.id = $1',
      [queueEntry.doctor_id]
    );
    if (doctorResult.rows.length > 0) {
      const doctorUserId = doctorResult.rows[0].user_id;
      // Emit event to update doctor UI that a patient has arrived (for all statuses except WAITING)
      try {
        const io = (global as any).io;
        if (io) {
          // If needed in the client: doctor user should join `queue:doctor:{doctorUserId}` room.
          io.to(`queue:doctor:${doctorUserId}`).emit('queue:patient_arrived', {
            queueEntry,
            message: `Patient Q-${queueEntry.queue_number} has arrived and is now visible to the doctor.`
          });
          // --- OPTIMIZED: Broadcast full queue to doctor for real-time UI update ---
          const fullQueue = await doctorService.getDoctorQueue(doctorUserId);
          io.to(`queue:doctor:${doctorUserId}`).emit('queue:updated', fullQueue);
        }
      } catch (socketError) {
        console.error('Socket emission failed:', socketError);
      }
    }
    res.status(200).json({
      success: true,
      message: 'Patient marked as arrived',
      queueEntry
    });
  } catch (error: any) {
    console.error('Error marking patient as arrived:', error);
    res.status(500).json({
      message: 'Failed to mark patient as arrived',
      error: error.message
    });
  }
};

// Call patient (ARRIVED → CALLING)
export const callPatient = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    const { queueEntryId } = req.params;
    if (user.role !== 'STAFF') {
      return res.status(403).json({ message: 'Access denied. Staff role required.' });
    }
    // Fetch queue entry status first
    const currentQueueResult = await pool.query(
      'SELECT * FROM queue WHERE id = $1',
      [queueEntryId]
    );
    if (currentQueueResult.rowCount === 0) {
      return res.status(404).json({ message: 'Queue entry not found' });
    }
    const currentQueueEntry = currentQueueResult.rows[0];
    if (currentQueueEntry.status === 'CALLING') {
      // Already being called, so perform recall logic
      // Use same logic as recallPatient (inline here for atomicity and single response)
      // Get patient info for notifications
      const patientResult = await pool.query(
        'SELECT p.user_id FROM patients p WHERE p.id = $1',
        [currentQueueEntry.patient_id]
      );
      // Emit recall notification
      try {
        const io = (global as any).io;
        if (io && patientResult.rows.length > 0) {
          const patientUserId = patientResult.rows[0].user_id;
          io.to(`queue:patient:${patientUserId}`).emit('queue:patient_recalled', {
            queueEntry: currentQueueEntry,
            message: `Recall: Please proceed to the consultation room immediately.`
          });
          // --- FCM Push Notification ---
          console.log('📱 Attempting to send recall FCM notification to patient:', patientUserId);
          const pushToken = await getUserPushToken(patientUserId);
          console.log('📱 Push token retrieved:', pushToken ? 'Found' : 'Not found');
          if (pushToken) {
            const fcmResult = await sendFCMNotification(
              pushToken,
              'Recall: Please proceed to the consultation room',
              `You are being urgently recalled to the consultation room (Queue: Q-${currentQueueEntry.queue_number})`,
              { queueEntryId: currentQueueEntry.id, queueNumber: currentQueueEntry.queue_number + '', type: 'queue_recall' }
            );
            console.log('📱 FCM recall result:', fcmResult);
          } else {
            console.log('📱 No push token found for patient:', patientUserId);
          }
          // Global broadcast for staff
          io.emit('queue:global_update', {
            message: `Recall: Q-${currentQueueEntry.queue_number}`,
            queueEntry: currentQueueEntry,
            timestamp: new Date().toISOString()
          });
          // --- OPTIMIZED: Broadcast full queue to doctor for real-time UI update ---
          const doctorResult = await pool.query(
            'SELECT d.user_id FROM doctors d WHERE d.id = $1',
            [currentQueueEntry.doctor_id]
          );
          if (doctorResult.rows.length > 0) {
            const doctorUserId = doctorResult.rows[0].user_id;
            const fullQueue = await doctorService.getDoctorQueue(doctorUserId);
            io.to(`queue:doctor:${doctorUserId}`).emit('queue:updated', fullQueue);
          }
        }
      } catch (socketError) {
        console.error('Socket emission failed:', socketError);
      }
      return res.status(200).json({
        success: true,
        message: `Recall sent for Q-${currentQueueEntry.queue_number} (already in CALLING status)`,
        queueEntry: currentQueueEntry
      });
    }
    // Proceed with normal call operation if not already calling
    // Update queue status from ARRIVED to CALLING
    const result = await pool.query(
      'UPDATE queue SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      ['CALLING', queueEntryId]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Queue entry not found' });
    }
    const queueEntry = result.rows[0];
    // Get patient and doctor info for notifications
    const patientResult = await pool.query(
      'SELECT p.user_id FROM patients p WHERE p.id = $1',
      [queueEntry.patient_id]
    );
    const doctorResult = await pool.query(
      'SELECT d.user_id FROM doctors d WHERE d.id = $1',
      [queueEntry.doctor_id]
    );
    // Emit socket events
    try {
      const io = (global as any).io;
      if (io) {
        // Notify patient
        if (patientResult.rows.length > 0) {
          const patientUserId = patientResult.rows[0].user_id;
          io.to(`queue:patient:${patientUserId}`).emit('queue:patient_called', {
            queueEntry,
            message: `You are being called! Please proceed to the consultation room.`
          });
          // --- FCM Push Notification ---
          console.log('📱 Attempting to send call FCM notification to patient:', patientUserId);
          const pushToken = await getUserPushToken(patientUserId);
          console.log('📱 Push token retrieved:', pushToken ? 'Found' : 'Not found');
          if (pushToken) {
            const fcmResult = await sendFCMNotification(
              pushToken,
              'You are being called!',
              `Proceed to the consultation room for your queue: Q-${queueEntry.queue_number}`,
              { queueEntryId: queueEntry.id, queueNumber: queueEntry.queue_number + '', type: 'queue_called' }
            );
            console.log('📱 FCM call result:', fcmResult);
          } else {
            console.log('📱 No push token found for patient:', patientUserId);
          }
        }
        // Notify doctor
        if (doctorResult.rows.length > 0) {
          const doctorUserId = doctorResult.rows[0].user_id;
          io.to(`queue:doctor:${doctorUserId}`).emit('queue:patient_called', {
            queueEntry,
            message: `Now Calling: Q-${queueEntry.queue_number}`
          });
          // --- OPTIMIZED: Broadcast full queue to doctor for real-time UI update ---
          const fullQueue = await doctorService.getDoctorQueue(doctorUserId);
          io.to(`queue:doctor:${doctorUserId}`).emit('queue:updated', fullQueue);
        }
        // Global broadcast for staff
        io.emit('queue:global_update', {
          message: `Now Calling: Q-${queueEntry.queue_number}`,
          queueEntry,
          timestamp: new Date().toISOString()
        });
      }
    } catch (socketError) {
      console.error('Socket emission failed:', socketError);
    }
    res.status(200).json({
      success: true,
      message: `Now Calling: Q-${queueEntry.queue_number}`,
      queueEntry
    });
  } catch (error: any) {
    console.error('Error calling patient:', error);
    res.status(500).json({
      message: 'Failed to call patient',
      error: error.message
    });
  }
};

// Recall patient (CALLING → CALLING with notification)
export const recallPatient = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    const { queueEntryId } = req.params;
    
    if (user.role !== 'STAFF') {
      return res.status(403).json({ message: 'Access denied. Staff role required.' });
    }

    // Get current queue entry
    const result = await pool.query(
      'SELECT * FROM queue WHERE id = $1',
      [queueEntryId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Queue entry not found' });
    }

    const queueEntry = result.rows[0];
    
    // Verify patient is in CALLING status
    if (queueEntry.status !== 'CALLING') {
      return res.status(400).json({ 
        message: 'Patient must be in CALLING status to be recalled' 
      });
    }
    
    // Get patient info for notifications
    const patientResult = await pool.query(
      'SELECT p.user_id FROM patients p WHERE p.id = $1',
      [queueEntry.patient_id]
    );
    
    // Emit recall notification (status stays CALLING)
    try {
      const io = (global as any).io;
      if (io && patientResult.rows.length > 0) {
        const patientUserId = patientResult.rows[0].user_id;
        io.to(`queue:patient:${patientUserId}`).emit('queue:patient_recalled', {
          queueEntry,
          message: `Recall: Please proceed to the consultation room immediately.`
        });
        // --- FCM Push Notification ---
        const pushToken = await getUserPushToken(patientUserId);
        if (pushToken) {
          await sendFCMNotification(
            pushToken,
            'Recall: Please proceed to the consultation room',
            `You are being urgently recalled to the consultation room (Queue: Q-${queueEntry.queue_number})`,
            { queueEntryId: queueEntry.id, queueNumber: queueEntry.queue_number + '', type: 'queue_recall' }
          );
        }
        // Global broadcast for staff
        io.emit('queue:global_update', {
          message: `Recall: Q-${queueEntry.queue_number}`,
          queueEntry,
          timestamp: new Date().toISOString()
        });
        // --- OPTIMIZED: Broadcast full queue to doctor for real-time UI update ---
        const doctorResult = await pool.query(
          'SELECT d.user_id FROM doctors d WHERE d.id = $1',
          [queueEntry.doctor_id]
        );
        if (doctorResult.rows.length > 0) {
          const doctorUserId = doctorResult.rows[0].user_id;
          const fullQueue = await doctorService.getDoctorQueue(doctorUserId);
          io.to(`queue:doctor:${doctorUserId}`).emit('queue:updated', fullQueue);
        }
      }
    } catch (socketError) {
      console.error('Socket emission failed:', socketError);
    }

    res.status(200).json({
      success: true,
      message: `Recall sent for Q-${queueEntry.queue_number}`,
      queueEntry
    });
  } catch (error: any) {
    console.error('Error recalling patient:', error);
    res.status(500).json({ 
      message: 'Failed to recall patient', 
      error: error.message 
    });
  }
};

// Mark patient as no show (CALLING → CANCELLED)
export const markPatientAsNoShow = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    const { queueEntryId } = req.params;
    
    if (user.role !== 'STAFF') {
      return res.status(403).json({ message: 'Access denied. Staff role required.' });
    }

    // Update queue status from CALLING to CANCELLED
    const result = await pool.query(
      'UPDATE queue SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      ['CANCELLED', queueEntryId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Queue entry not found' });
    }

    const queueEntry = result.rows[0];
    
    // Get doctor info for notifications
    const doctorResult = await pool.query(
      'SELECT d.user_id FROM doctors d WHERE d.id = $1',
      [queueEntry.doctor_id]
    );
    
    // Emit socket events
    try {
      const io = (global as any).io;
      if (io && doctorResult.rows.length > 0) {
        const doctorUserId = doctorResult.rows[0].user_id;
        io.to(`queue:doctor:${doctorUserId}`).emit('queue:patient_no_show', {
          queueEntry,
          message: `Q-${queueEntry.queue_number} marked as no show`
        });
        
        // Global broadcast for staff
        io.emit('queue:global_update', {
          message: `Q-${queueEntry.queue_number} marked as no show`,
          queueEntry,
          timestamp: new Date().toISOString()
        });
      }
    } catch (socketError) {
      console.error('Socket emission failed:', socketError);
    }

    res.status(200).json({
      success: true,
      message: `Q-${queueEntry.queue_number} marked as no show`,
      queueEntry
    });
  } catch (error: any) {
    console.error('Error marking patient as no show:', error);
    res.status(500).json({ 
      message: 'Failed to mark patient as no show', 
      error: error.message 
    });
  }
};

export const addPatientToQueue = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    if (user.role !== 'STAFF') { 
      return res.status(403).json({ message: 'Access denied. Staff role required.' }); 
    }

    const { 
      patientName, 
      patientEmail, 
      phoneNumber, 
      reasonForVisit, 
      doctorId 
    } = req.body;

    // Validate required fields
    if (!patientName || !patientEmail || !reasonForVisit || !doctorId) {
      return res.status(400).json({ 
        message: 'Missing required fields: patientName, patientEmail, reasonForVisit, doctorId' 
      });
    }

    // Check if doctor exists
    const doctorResult = await pool.query('SELECT id FROM doctors WHERE id = $1', [doctorId]);
    if (doctorResult.rowCount === 0) {
      return res.status(404).json({ message: 'Doctor not found' });
    }

    // Check if patient already exists by email
    let patientResult = await pool.query('SELECT p.id FROM patients p JOIN users u ON p.user_id = u.id WHERE u.email = $1', [patientEmail]);
    
    let patientId;
    if (patientResult.rowCount === 0) {
      // Create new user and patient
      const newUserResult = await pool.query(
        'INSERT INTO users (email, role, is_active, is_email_verified) VALUES ($1, $2, $3, $4) RETURNING id',
        [patientEmail, 'PATIENT', true, true]
      );
      
      const userId = newUserResult.rows[0].id;
      
      // Create patient profile
      const newPatientResult = await pool.query(
        'INSERT INTO patients (user_id, first_name, middle_name, last_name, phone_number, date_of_birth, gender, address) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id',
        [userId, patientName.split(' ')[0] || '', null, patientName.split(' ').slice(1).join(' ') || '', phoneNumber || null, '1990-01-01', 'OTHER', 'Address not provided']
      );
      
      patientId = newPatientResult.rows[0].id;
    } else {
      patientId = patientResult.rows[0].id;
    }

    // Check if patient is already in queue for this doctor today
    const existingQueueResult = await pool.query(
      'SELECT id FROM queue WHERE patient_id = $1 AND doctor_id = $2 AND queue_date = CURRENT_DATE AND status IN ($3, $4)',
      [patientId, doctorId, 'WAITING', 'ARRIVED']
    );

    if (existingQueueResult.rowCount && existingQueueResult.rowCount > 0) {
      return res.status(400).json({ 
        message: 'Patient is already in queue for this doctor today' 
      });
    }

    // Get next queue number
    const queueNumberResult = await pool.query(
      'SELECT get_next_queue_number($1, CURRENT_DATE) as next_number',
      [doctorId]
    );
    
    const queueNumber = queueNumberResult.rows[0].next_number;

    // Add to queue
    const queueResult = await pool.query(
      'INSERT INTO queue (patient_id, doctor_id, queue_type, queue_date, queue_number, status, reason_for_visit, created_by_staff_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *',
      [patientId, doctorId, 'walk-in', new Date().toISOString().split('T')[0], queueNumber, 'WAITING', reasonForVisit, user.id]
    );

    const queueEntry = queueResult.rows[0];

    // Emit socket events
    try {
      const io = (global as any).io;
      if (io) {
        io.emit('queue:global_update', {
          message: `New patient added to queue: Q-${queueNumber}`,
          queueEntry,
          timestamp: new Date().toISOString()
        });
      }
    } catch (socketError) {
      console.error('Socket emission failed:', socketError);
    }

    res.status(201).json({
      success: true,
      message: 'Patient added to queue successfully',
      queueEntry: {
        id: queueEntry.id,
        queueNumber: queueEntry.queue_number,
        status: queueEntry.status,
        patientName,
        reasonForVisit
      }
    });

  } catch (error: any) {
    console.error('Error adding patient to queue:', error);
    res.status(500).json({ message: 'Failed to add patient to queue', error: error.message });
  }
};
