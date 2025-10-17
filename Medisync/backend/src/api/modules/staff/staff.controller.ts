import { Request, Response } from 'express';
import { pool } from '../../../config/database';
import { socketService } from '../../../services/socket.service';
import { sendPushNotification, getBestUserPushToken } from '../notifications/notifications.controller';
import * as doctorService from '../doctor/doctor.service';

export const getAllAppointments = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    if (user.role !== 'STAFF') { return res.status(403).json({ message: 'Access denied. Staff role required.' }); }

    const { status, dateFrom, dateTo, doctorName, search, showUpcoming, showPast } = req.query;

    let query = `
      SELECT 
        a.id,
        a.appointment_date,
        a.status,
        a.reason_for_visit,
        a.created_at,
        p.first_name as patient_first_name,
        p.middle_name as patient_middle_name,
        p.last_name as patient_last_name,
        p.phone_number as patient_phone,
        p.date_of_birth as patient_date_of_birth,
        p.gender as patient_gender,
        p.address as patient_address,
        pu.email as patient_email,
        d.first_name as doctor_first_name,
        d.middle_name as doctor_middle_name,
        d.last_name as doctor_last_name,
        d.specialization as doctor_specialization
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN users pu ON p.user_id = pu.id
      JOIN doctors d ON a.doctor_id = d.id
      WHERE 1=1
    `;

    const queryParams: any[] = [];
    let paramCount = 0;

    if (status) {
      paramCount++;
      query += ` AND a.status = $${paramCount}`;
      queryParams.push(status);
    }

    if (dateFrom) {
      paramCount++;
      query += ` AND a.appointment_date >= $${paramCount}`;
      queryParams.push(dateFrom);
    }

    if (dateTo) {
      paramCount++;
      query += ` AND a.appointment_date <= $${paramCount}`;
      queryParams.push(dateTo);
    }

    if (doctorName) {
      paramCount++;
      query += ` AND (d.first_name ILIKE $${paramCount} OR d.last_name ILIKE $${paramCount})`;
      queryParams.push(`%${doctorName}%`);
    }

    if (search) {
      paramCount++;
      query += ` AND (p.first_name ILIKE $${paramCount} OR p.last_name ILIKE $${paramCount} OR p.email ILIKE $${paramCount})`;
      queryParams.push(`%${search}%`);
    }

    query += ` ORDER BY a.appointment_date DESC`;

    const result = await pool.query(query, queryParams);
    res.json(result.rows);
  } catch (error: any) {
    console.error('Error fetching appointments:', error);
    res.status(500).json({ message: 'Failed to fetch appointments', error: error.message });
  }
};

export const getAllQueueData = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    if (user.role !== 'STAFF') {
      return res.status(403).json({ message: 'Access denied. Staff role required.' });
    }

    const query = `
      SELECT 
        q.id,
        q.queue_type,
        q.appointment_id,
        q.patient_id,
        q.doctor_id,
        q.queue_number,
        q.status,
        q.reason_for_visit,
        q.check_in_time,
        q.consultation_start_time,
        q.consultation_end_time,
        q.handled_by_staff_id,
        q.created_by_staff_id,
        q.created_at,
        q.updated_at,
        p.first_name as patient_first_name,
        p.middle_name as patient_middle_name,
        p.last_name as patient_last_name,
        p.phone_number as patient_phone,
        p.email as patient_email,
        d.first_name as doctor_first_name,
        d.middle_name as doctor_middle_name,
        d.last_name as doctor_last_name,
        d.specialization as doctor_specialization
        FROM queue q
      LEFT JOIN patients p ON q.patient_id = p.id
      LEFT JOIN doctors d ON q.doctor_id = d.id
      ORDER BY q.created_at DESC
    `;

    const result = await pool.query(query);
    res.json(result.rows);
  } catch (error: any) {
    console.error('Error fetching queue data:', error);
    res.status(500).json({ message: 'Failed to fetch queue data', error: error.message });
  }
};

export const updateAppointmentStatus = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    if (user.role !== 'STAFF') {
      return res.status(403).json({ message: 'Access denied. Staff role required.' });
    }

    const { id } = req.params;
    const { status } = req.body;

    const result = await pool.query(
      'UPDATE appointments SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [status, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    res.json(result.rows[0]);
  } catch (error: any) {
    console.error('Error updating appointment status:', error);
    res.status(500).json({ message: 'Failed to update appointment status', error: error.message });
  }
};

export const addPatientToQueue = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    if (user.role !== 'STAFF') {
      return res.status(403).json({ message: 'Access denied. Staff role required.' });
    }

    const { patientId, doctorId, queueType, reasonForVisit } = req.body;

    // Get next queue number for this doctor
    const queueNumberResult = await pool.query(
      'SELECT COALESCE(MAX(queue_number), 0) + 1 as next_number FROM queue WHERE doctor_id = $1',
      [doctorId]
    );
    const nextQueueNumber = queueNumberResult.rows[0].next_number;

    // Add to queue
    const result = await pool.query(
      `INSERT INTO queue (queue_type, patient_id, doctor_id, queue_number, status, reason_for_visit, check_in_time, created_by_staff_id, created_at, updated_at)
       VALUES ($1, $2, $3, $4, 'WAITING', $5, NOW(), $6, NOW(), NOW()) RETURNING *`,
      [queueType, patientId, doctorId, nextQueueNumber, reasonForVisit, user.id]
    );

    res.status(201).json(result.rows[0]);
  } catch (error: any) {
    console.error('Error adding patient to queue:', error);
    res.status(500).json({ message: 'Failed to add patient to queue', error: error.message });
  }
};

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
      
      // Emit socket events
      try {
        const io = (global as any).io;
      if (io && doctorResult.rows.length > 0) {
        const doctorUserId = doctorResult.rows[0].user_id;
        
        // Notify doctor that patient has arrived
          io.to(`queue:doctor:${doctorUserId}`).emit('queue:patient_arrived', {
            queueEntry,
            message: `Patient Q-${queueEntry.queue_number} has arrived`
          });
        
        // Broadcast full queue to doctor for real-time UI update
        const fullQueue = await doctorService.getDoctorQueue(doctorUserId);
        io.to(`queue:doctor:${doctorUserId}`).emit('queue:updated', fullQueue);
        
        // Global broadcast for staff
        io.emit('queue:global_update', {
          message: `Patient Q-${queueEntry.queue_number} has arrived`,
          queueEntry,
          timestamp: new Date().toISOString()
        });
        }
      } catch (socketError) {
        console.error('Socket emission failed:', socketError);
    }

    res.status(200).json({
      success: true,
      message: `Patient Q-${queueEntry.queue_number} marked as arrived`,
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
  console.log('\n==== [DEBUG] STAFF CALLPATIENT TRIGGERED ====', req.params, req.body, req.user?.id);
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
      let patientUserId = null;
      try {
        const patientResult = await pool.query('SELECT user_id FROM patients WHERE id = $1', [currentQueueEntry.patient_id]);
        if (patientResult.rows.length > 0 && patientResult.rows[0].user_id) {
          patientUserId = patientResult.rows[0].user_id;
        } else if (currentQueueEntry.user_id) {
          patientUserId = currentQueueEntry.user_id;
          console.warn('[NOTIFICATION Fallback] No patients entry for id', currentQueueEntry.patient_id, ', using queueEntry.user_id:', patientUserId);
        } else {
          console.error('[NOTIFICATION FAILURE] No patient user_id found for patient_id', currentQueueEntry.patient_id, ', cannot notify!');
        }
      } catch (err) {
        console.error('[NOTIFICATION ERROR] While finding patient user_id for patient_id', currentQueueEntry.patient_id, err);
      }
      
      if (patientUserId) {
        try {
          const io = (global as any).io;
          if (io) {
            io.to(`queue:patient:${patientUserId}`).emit('queue:patient_recalled', {
              queueEntry: currentQueueEntry,
              message: `Recall: Please proceed to the consultation room immediately.`
            });
            
            const tokenMeta = await getBestUserPushToken(patientUserId);
            if (tokenMeta) {
              await sendPushNotification(
                patientUserId,
                'Recall: Please proceed to the consultation room',
                `You are being urgently recalled to the consultation room (Queue: Q-${currentQueueEntry.queue_number})`,
                { queueEntryId: currentQueueEntry.id, queueNumber: currentQueueEntry.queue_number + '', type: 'queue_recall' }
              );
            } else {
              console.log('No valid push token (Expo or FCM) found for user:', patientUserId);
            }
            
            io.emit('queue:global_update', {
              message: `Recall: Q-${currentQueueEntry.queue_number}`,
              queueEntry: currentQueueEntry,
              timestamp: new Date().toISOString()
            });
            
            const doctorResult = await pool.query('SELECT d.user_id FROM doctors d WHERE d.id = $1', [currentQueueEntry.doctor_id]);
            if (doctorResult.rows.length > 0) {
              const doctorUserId = doctorResult.rows[0].user_id;
              const fullQueue = await doctorService.getDoctorQueue(doctorUserId);
              io.to(`queue:doctor:${doctorUserId}`).emit('queue:updated', fullQueue);
            }
          }
        } catch (socketError) {
          console.error('Socket emission failed:', socketError);
        }
      }
      
      return res.status(200).json({
        success: true,
        message: `Recall sent for Q-${currentQueueEntry.queue_number} (already in CALLING status)`,
        queueEntry: currentQueueEntry
      });
    }
    
    // Proceed with normal call operation if not already calling
    const result = await pool.query(
      'UPDATE queue SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      ['CALLING', queueEntryId]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Queue entry not found' });
    }
    const queueEntry = result.rows[0];
    
    let patientUserId = null;
    try {
      const patientResult = await pool.query('SELECT user_id FROM patients WHERE id = $1', [queueEntry.patient_id]);
      if (patientResult.rows.length > 0 && patientResult.rows[0].user_id) {
        patientUserId = patientResult.rows[0].user_id;
      } else if (queueEntry.user_id) {
        patientUserId = queueEntry.user_id;
        console.warn('[NOTIFICATION Fallback] No patients entry for id', queueEntry.patient_id, ', using queueEntry.user_id:', patientUserId);
      } else {
        console.error('[NOTIFICATION FAILURE] No patient user_id found for patient_id', queueEntry.patient_id, ', cannot notify!');
      }
    } catch (err) {
      console.error('[NOTIFICATION ERROR] While finding patient user_id for patient_id', queueEntry.patient_id, err);
    }
    
    if (patientUserId) {
    try {
      const io = (global as any).io;
      if (io) {
          io.to(`queue:patient:${patientUserId}`).emit('queue:patient_called', {
            queueEntry,
            message: `You are being called! Please proceed to the consultation room.`
          });
          
          const tokenMeta = await getBestUserPushToken(patientUserId);
          if (tokenMeta) {
            await sendPushNotification(
              patientUserId,
              'You are being called!',
              `Proceed to the consultation room for your queue: Q-${queueEntry.queue_number}`,
              { queueEntryId: queueEntry.id, queueNumber: queueEntry.queue_number + '', type: 'queue_called' }
            );
          } else {
            console.log('No valid push token (Expo or FCM) found for user:', patientUserId);
          }
          
          const doctorResult = await pool.query('SELECT d.user_id FROM doctors d WHERE d.id = $1', [queueEntry.doctor_id]);
        if (doctorResult.rows.length > 0) {
          const doctorUserId = doctorResult.rows[0].user_id;
          console.log('🔔 Emitting to doctor room:', `queue:doctor:${doctorUserId}`);
          console.log('🔔 Full queue data:', await doctorService.getDoctorQueue(doctorUserId));
          io.to(`queue:doctor:${doctorUserId}`).emit('queue:patient_called', {
            queueEntry,
            message: `Now Calling: Q-${queueEntry.queue_number}`
          });
            const fullQueue = await doctorService.getDoctorQueue(doctorUserId);
            io.to(`queue:doctor:${doctorUserId}`).emit('queue:updated', fullQueue);
        }
        
        io.emit('queue:global_update', {
          message: `Now Calling: Q-${queueEntry.queue_number}`,
          queueEntry,
          timestamp: new Date().toISOString()
        });
      }
    } catch (socketError) {
      console.error('Socket emission failed:', socketError);
      }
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
  console.log('\n==== [DEBUG] STAFF RECALLPATIENT TRIGGERED ====', req.params, req.body, req.user?.id);
  try {
    const { user } = req as any;
    const { queueEntryId } = req.params;
    
    console.log('==== [DEBUG] User role check:', user.role);
    if (user.role !== 'STAFF') {
      console.log('==== [DEBUG] Access denied - not staff');
      return res.status(403).json({ message: 'Access denied. Staff role required.' });
    }

    console.log('==== [DEBUG] Querying queue for ID:', queueEntryId);
    // Get current queue entry
    const result = await pool.query(
      'SELECT * FROM queue WHERE id = $1',
      [queueEntryId]
    );

    console.log('==== [DEBUG] Queue query result:', result.rowCount, 'rows');
    if (result.rowCount === 0) {
      console.log('==== [DEBUG] Queue entry not found');
      return res.status(404).json({ message: 'Queue entry not found' });
    }

    const queueEntry = result.rows[0];
    console.log('==== [DEBUG] Queue entry status:', queueEntry.status);
    
    // Verify patient is in CALLING status
    if (queueEntry.status !== 'CALLING') {
      console.log('==== [DEBUG] Patient not in CALLING status, current status:', queueEntry.status);
      return res.status(400).json({ 
        message: 'Patient must be in CALLING status to be recalled' 
      });
    }
    
    console.log('==== [DEBUG] Looking for patient user_id for patient_id:', queueEntry.patient_id);
    let patientUserId = null;
    try {
      const patientResult = await pool.query('SELECT user_id FROM patients WHERE id = $1', [queueEntry.patient_id]);
      console.log('==== [DEBUG] Patient query result:', patientResult.rows.length, 'rows');
      if (patientResult.rows.length > 0 && patientResult.rows[0].user_id) {
        patientUserId = patientResult.rows[0].user_id;
        console.log('==== [DEBUG] Found patient user_id:', patientUserId);
      } else if (queueEntry.user_id) {
        patientUserId = queueEntry.user_id;
        console.warn('[NOTIFICATION Fallback] No patients entry for id', queueEntry.patient_id, ', using queueEntry.user_id:', patientUserId);
      } else {
        console.error('[NOTIFICATION FAILURE] No patient user_id found for patient_id', queueEntry.patient_id, ', cannot notify!');
      }
    } catch (err) {
      console.error('[NOTIFICATION ERROR] While finding patient user_id for patient_id', queueEntry.patient_id, err);
    }
    
    console.log('==== [DEBUG] About to check if patientUserId exists:', patientUserId);
    if (patientUserId) {
      console.log('==== [DEBUG] patientUserId exists, entering notification block');
    try {
      const io = (global as any).io;
        console.log('==== [DEBUG] Socket io object:', io ? 'exists' : 'null');
        if (io) {
          console.log('==== [DEBUG] Emitting socket event to patient');
        io.to(`queue:patient:${patientUserId}`).emit('queue:patient_recalled', {
          queueEntry,
          message: `Recall: Please proceed to the consultation room immediately.`
        });
        
          console.log('==== [DEBUG] Getting push token for user:', patientUserId);
          const tokenMetaRecall = await getBestUserPushToken(patientUserId);
          console.log('==== [DEBUG] Token meta result:', tokenMetaRecall ? tokenMetaRecall : 'Not found');
          if (tokenMetaRecall) {
            console.log('==== [DEBUG] Sending notification (Expo or FCM)');
            const result = await sendPushNotification(
              patientUserId,
              'Recall: Please proceed to the consultation room',
              `You are being urgently recalled to the consultation room (Queue: Q-${queueEntry.queue_number})`,
              { queueEntryId: queueEntry.id, queueNumber: queueEntry.queue_number + '', type: 'queue_recall' }
            );
            console.log('==== [DEBUG] Push notification result:', result);
          } else {
            console.log('==== [DEBUG] No valid push token (Expo or FCM) found');
          }
          
          console.log('==== [DEBUG] Emitting global update');
        io.emit('queue:global_update', {
          message: `Recall: Q-${queueEntry.queue_number}`,
          queueEntry,
          timestamp: new Date().toISOString()
        });
          
          console.log('==== [DEBUG] Getting doctor info');
          const doctorResult = await pool.query('SELECT d.user_id FROM doctors d WHERE d.id = $1', [queueEntry.doctor_id]);
          if (doctorResult.rows.length > 0) {
            const doctorUserId = doctorResult.rows[0].user_id;
            console.log('==== [DEBUG] Updating doctor queue for doctor:', doctorUserId);
            const fullQueue = await doctorService.getDoctorQueue(doctorUserId);
            console.log('==== [DEBUG] Emitting to room:', `queue:doctor:${doctorUserId}`);
            console.log('==== [DEBUG] Full queue data:', fullQueue);
            io.to(`queue:doctor:${doctorUserId}`).emit('queue:updated', fullQueue);
            // Also emit to all connected clients for debugging
            io.emit('queue:updated', fullQueue);
          }
        } else {
          console.log('==== [DEBUG] No socket io object available');
        }
      } catch (socketError) {
        console.error('==== [DEBUG] Socket emission failed:', socketError);
      }
    } else {
      console.log('==== [DEBUG] No patientUserId, skipping notification');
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