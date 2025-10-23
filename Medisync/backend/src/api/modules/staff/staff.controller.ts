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
        TO_CHAR(a.appointment_date, 'YYYY-MM-DD') as appointment_date,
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
        p.relationship_to_user as patient_relationship_to_user,
        pu.email as patient_email,
        primary_patient.first_name as primary_user_first_name,
        primary_patient.last_name as primary_user_last_name,
        d.first_name as doctor_first_name,
        d.middle_name as doctor_middle_name,
        d.last_name as doctor_last_name,
        d.specialization as doctor_specialization
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      LEFT JOIN users pu ON p.user_id = pu.id
      LEFT JOIN patients primary_patient ON pu.id = primary_patient.user_id AND primary_patient.relationship_to_user = 'SELF'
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
    const { status, reason } = req.body;
    
    console.log('🔍 Staff updating appointment status:', {
      appointmentId: id,
      status,
      reason,
      user_id: user.id
    });

    // Build the update query dynamically
    let updateQuery = 'UPDATE appointments SET status = $1, updated_at = NOW()';
    const queryParams = [status, id];
    let paramCount = 1;

    // Add reason to notes if provided
    if (reason && reason.trim()) {
      paramCount++;
      updateQuery += `, notes = COALESCE(notes, '') || $${paramCount}`;
      queryParams.splice(1, 0, `Rejection reason: ${reason.trim()}`);
    }

    updateQuery += ' WHERE id = $' + (paramCount + 1) + ' RETURNING *';

    const result = await pool.query(updateQuery, queryParams);

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    // Get patient and doctor user_ids for socket notifications
    const fullQuery = await pool.query(`
      SELECT a.*, 
        p.user_id as patient_user_id,
        d.user_id as doctor_user_id
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN doctors d ON a.doctor_id = d.id
      WHERE a.id = $1
    `, [id]);

    if (fullQuery.rows.length > 0 && (global as any).io) {
      const full = fullQuery.rows[0];
      const io = (global as any).io;
      
      // Notify patient
      if (full.patient_user_id) {
        io.to(`appointment:patient:${full.patient_user_id}`).emit('appointment:updated', { appointment: full });
      }
      // Notify doctor
      if (full.doctor_user_id) {
        io.to(`appointment:doctor:${full.doctor_user_id}`).emit('appointment:updated', { appointment: full });
      }
      // Global broadcast
      io.emit('appointment:updated', { appointment: full });
    }

    res.json(result.rows[0]);
  } catch (error: any) {
    console.error('Error updating appointment status:', error);
    res.status(500).json({ message: 'Failed to update appointment status', error: error.message });
  }
};

// Create appointment by staff (auto-approve + realtime emit)
export const createAppointmentByStaff = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    if (!user || user.role !== 'STAFF') {
      return res.status(403).json({ message: 'Access denied. Staff role required.' });
    }

    const {
      patientEmail,
      firstName,
      middleName,
      lastName,
      phone,
      address,
      gender,
      dateOfBirth,
      doctorUserId,
      doctorId,
      appointmentDate,
      reasonForVisit
    } = req.body || {};

    if (!patientEmail || !appointmentDate || (!doctorUserId && !doctorId)) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    // Resolve patient
    let patientId: string | null = null;
    let patientUserId: string | null = null;

    const userRes = await pool.query(`SELECT id FROM users WHERE email ILIKE $1 LIMIT 1`, [patientEmail]);
    if (userRes.rowCount > 0) {
      patientUserId = userRes.rows[0].id;
      const patRes = await pool.query(`SELECT id FROM patients WHERE user_id = $1 LIMIT 1`, [patientUserId]);
      if (patRes.rowCount > 0) {
        patientId = patRes.rows[0].id;
        // Merge optional demographics without overwriting existing non-null values
        if (patientId) {
          try {
            await pool.query(
              `UPDATE patients SET 
                 first_name = COALESCE(first_name, $1),
                 middle_name = COALESCE(middle_name, $2),
                 last_name = COALESCE(last_name, $3),
                 phone_number = COALESCE(phone_number, $4),
                 address = COALESCE(address, $5),
                 gender = COALESCE(gender, $6),
                 date_of_birth = COALESCE(date_of_birth, $7),
                 updated_at = NOW()
               WHERE id = $8`,
              [firstName || null, middleName || null, lastName || null, phone || null, address || null, gender || null, dateOfBirth || null, patientId]
            );
          } catch {}
        }
      } else {
        // Create patient linked to user
        const insertPat = await pool.query(
          `INSERT INTO patients (user_id, first_name, middle_name, last_name, phone_number, address, gender, date_of_birth, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), NOW()) RETURNING id`,
          [patientUserId, firstName || null, middleName || null, lastName || null, phone || null, address || null, gender || null, dateOfBirth || null]
        );
        patientId = insertPat.rows[0].id;
      }
    } else {
      // Create standalone patient (no user yet). If patients.email exists, store it.
      let insertQuery = `INSERT INTO patients (first_name, middle_name, last_name, phone_number, address, gender, date_of_birth, created_at, updated_at`;
      let valuesQuery = `VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW()`;
      const params: any[] = [firstName || null, middleName || null, lastName || null, phone || null, address || null, gender || null, dateOfBirth || null];
      try {
        const emailColCheck = await pool.query(`SELECT 1 FROM information_schema.columns WHERE table_name='patients' AND column_name='email' LIMIT 1`);
        if (emailColCheck.rowCount > 0) {
          insertQuery = `INSERT INTO patients (first_name, middle_name, last_name, phone_number, address, gender, date_of_birth, email, created_at, updated_at`;
          valuesQuery = `VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), NOW()`;
          params.push(patientEmail);
        }
      } catch {}
      const insertPat = await pool.query(
        `${insertQuery}) ${valuesQuery}) RETURNING id`,
        params
      );
      patientId = insertPat.rows[0].id;
    }

    // Resolve doctor
    let doctorIdDb: string | null = null;
    if (doctorId) {
      doctorIdDb = doctorId;
    } else if (doctorUserId) {
      const docRes = await pool.query(`SELECT id FROM doctors WHERE user_id = $1 LIMIT 1`, [doctorUserId]);
      if (docRes.rowCount === 0) {
        return res.status(404).json({ message: 'Doctor not found' });
      }
      doctorIdDb = docRes.rows[0].id;
    }

    if (!doctorIdDb || !patientId) {
      return res.status(400).json({ message: 'Unable to resolve patient/doctor' });
    }

    // Create appointment as APPROVED
    const apptInsert = await pool.query(
      `INSERT INTO appointments (patient_id, doctor_id, appointment_date, status, reason_for_visit, created_at, updated_at)
       VALUES ($1, $2, $3, 'APPROVED', $4, NOW(), NOW()) RETURNING *`,
      [patientId, doctorIdDb, appointmentDate, reasonForVisit || null]
    );
    const appointment = apptInsert.rows[0];

    // Fetch user ids for sockets
    const fullQuery = await pool.query(`
      SELECT a.*, p.user_id as patient_user_id, d.user_id as doctor_user_id
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN doctors d ON a.doctor_id = d.id
      WHERE a.id = $1
    `, [appointment.id]);

    // Emit realtime
    try {
      const io = (global as any).io;
      if (io && fullQuery.rows.length > 0) {
        const full = fullQuery.rows[0];
        console.log('[STAFF CREATE] Emitting realtime for new appointment:', full.id, 'date:', full.appointment_date, 'status:', full.status);
        if (full.patient_user_id) {
          console.log('[STAFF CREATE] emit → appointment:patient:' + full.patient_user_id, 'appointment:created + updated');
          io.to(`appointment:patient:${full.patient_user_id}`).emit('appointment:created', { appointment: full });
          io.to(`appointment:patient:${full.patient_user_id}`).emit('appointment:updated', { appointment: full });
        }
        if (full.doctor_user_id) {
          console.log('[STAFF CREATE] emit → appointment:doctor:' + full.doctor_user_id, 'appointment:created + updated');
          io.to(`appointment:doctor:${full.doctor_user_id}`).emit('appointment:created', { appointment: full });
          io.to(`appointment:doctor:${full.doctor_user_id}`).emit('appointment:updated', { appointment: full });
        }
        console.log('[STAFF CREATE] emit → staff:all appointment:created + updated');
        io.to('staff:all').emit('appointment:created', { appointment: full });
        io.to('staff:all').emit('appointment:updated', { appointment: full });
        console.log('[STAFF CREATE] emit → io (global) appointment:created');
        io.emit('appointment:created', { appointment: full });
      }
    } catch {}

    return res.status(201).json({ success: true, appointment });
  } catch (error: any) {
    console.error('Error creating appointment by staff:', error);
    return res.status(500).json({ message: 'Failed to create appointment', error: error.message });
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
  try {
    const { user } = (req as any);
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
      let patientUserId: string | null = null;
      try {
        const patientResult = await pool.query('SELECT user_id FROM patients WHERE id = $1', [currentQueueEntry.patient_id]);
        if (patientResult.rows.length > 0 && patientResult.rows[0].user_id) {
          patientUserId = patientResult.rows[0].user_id;
        } else if (currentQueueEntry.user_id) {
          patientUserId = currentQueueEntry.user_id;
          // Fallback when no patients entry found
        } else {
          console.error('No patient user_id found for patient_id', currentQueueEntry.patient_id, ', cannot notify!');
        }
      } catch (err) {
        console.error('Error while finding patient user_id for patient_id', currentQueueEntry.patient_id, err);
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
    
    let patientUserId: string | null = null;
    try {
      const patientResult = await pool.query('SELECT user_id FROM patients WHERE id = $1', [queueEntry.patient_id]);
      if (patientResult.rows.length > 0 && patientResult.rows[0].user_id) {
        patientUserId = patientResult.rows[0].user_id;
      } else if (queueEntry.user_id) {
        patientUserId = queueEntry.user_id;
        // Fallback when no patients entry found
      } else {
        console.error('No patient user_id found for patient_id', queueEntry.patient_id, ', cannot notify!');
      }
    } catch (err) {
      console.error('Error while finding patient user_id for patient_id', queueEntry.patient_id, err);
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
          }
          
          const doctorResult = await pool.query('SELECT d.user_id FROM doctors d WHERE d.id = $1', [queueEntry.doctor_id]);
          if (doctorResult.rows.length > 0) {
            const doctorUserId = doctorResult.rows[0].user_id;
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
  try {
    const { user } = (req as any);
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
    
    let patientUserId: string | null = null;
    try {
      const patientResult = await pool.query('SELECT user_id FROM patients WHERE id = $1', [queueEntry.patient_id]);
      if (patientResult.rows.length > 0 && patientResult.rows[0].user_id) {
        patientUserId = patientResult.rows[0].user_id;
      } else if (queueEntry.user_id) {
        patientUserId = queueEntry.user_id;
        // Fallback when no patients entry found
      } else {
        console.error('No patient user_id found for patient_id', queueEntry.patient_id, ', cannot notify!');
      }
    } catch (err) {
      console.error('Error while finding patient user_id for patient_id', queueEntry.patient_id, err);
    }
    
    if (patientUserId) {
      try {
        const io = (global as any).io;
        if (io) {
          io.to(`queue:patient:${patientUserId}`).emit('queue:patient_recalled', {
            queueEntry,
            message: `Recall: Please proceed to the consultation room immediately.`
          });
          
          const tokenMetaRecall = await getBestUserPushToken(patientUserId);
          if (tokenMetaRecall) {
            await sendPushNotification(
              patientUserId,
              'Recall: Please proceed to the consultation room',
              `You are being urgently recalled to the consultation room (Queue: Q-${queueEntry.queue_number})`,
              { queueEntryId: queueEntry.id, queueNumber: queueEntry.queue_number + '', type: 'queue_recall' }
            );
          }
          
          io.emit('queue:global_update', {
            message: `Recall: Q-${queueEntry.queue_number}`,
            queueEntry,
            timestamp: new Date().toISOString()
          });
          
          const doctorResult = await pool.query('SELECT d.user_id FROM doctors d WHERE d.id = $1', [queueEntry.doctor_id]);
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