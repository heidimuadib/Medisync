import { Request, Response } from 'express';
import { pool } from '../../../config/database';
import { socketService } from '../../../services/socket.service';
import { sendPushNotification } from '../notifications/notifications.controller';

export const getAllAppointments = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    if (user.role !== 'STAFF') { return res.status(403).json({ message: 'Access denied. Staff role required.' }); }
    // Optimized query with indexes and LIMIT for better performance
    const result = await pool.query(`
      SELECT 
        a.id,
        a.appointment_date,
        a.appointment_time,
        a.status,
        a.reason_for_visit,
        a.notes,
        a.created_at,
        a.updated_at,
        p.id as patient_id,
        p.first_name as patient_first_name,
        p.middle_name as patient_middle_name,
        p.last_name as patient_last_name,
        pu.email as patient_email,
        p.phone_number as patient_phone,
        pu.profile_picture_url as patient_profile_picture_url,
        d.id as doctor_id,
        d.first_name as doctor_first_name,
        d.middle_name as doctor_middle_name,
        d.last_name as doctor_last_name,
        du.profile_picture_url as doctor_profile_picture_url,
        d.specialization as doctor_specialization
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN users pu ON p.user_id = pu.id
      JOIN doctors d ON a.doctor_id = d.id
      JOIN users du ON d.user_id = du.id
      WHERE a.appointment_date >= CURRENT_DATE - INTERVAL '30 days'
      ORDER BY a.appointment_date DESC, a.appointment_time DESC
      LIMIT 100
    `);
    const appointments = result.rows.map(row => ({
      id: row.id,
      patient: { 
        id: row.patient_id, 
        firstName: row.patient_first_name,
        middleName: row.patient_middle_name,
        lastName: row.patient_last_name, 
        email: row.patient_email, 
        phoneNumber: row.patient_phone,
        profilePictureUrl: row.patient_profile_picture_url,
        profile_picture_url: row.patient_profile_picture_url
      },
      doctor: { 
        id: row.doctor_id, 
        firstName: row.doctor_first_name,
        middleName: row.doctor_middle_name,
        lastName: row.doctor_last_name, 
        specialization: row.doctor_specialization,
        profilePictureUrl: row.doctor_profile_picture_url,
        profile_picture_url: row.doctor_profile_picture_url
      },
      appointmentDate: row.appointment_date,
      appointmentTime: row.appointment_time,
      status: row.status,
      reasonForVisit: row.reason_for_visit,
      notes: row.notes,
      created_at: row.created_at,
      updated_at: row.updated_at,
    }));

    // Calculate stats
    const stats = {
      total: appointments.length,
      scheduled: appointments.filter(apt => apt.status === 'SCHEDULED').length,
      completed: appointments.filter(apt => apt.status === 'COMPLETED').length,
      cancelled: appointments.filter(apt => apt.status === 'CANCELLED').length,
      noShow: appointments.filter(apt => apt.status === 'NO_SHOW').length,
      inProgress: appointments.filter(apt => apt.status === 'IN_PROGRESS').length,
      pending: appointments.filter(apt => apt.status === 'PENDING').length,
      approved: appointments.filter(apt => apt.status === 'APPROVED').length,
      rejected: appointments.filter(apt => apt.status === 'REJECTED').length,
      todayCount: appointments.filter(apt => {
        const today = new Date().toISOString().split('T')[0];
        return apt.appointmentDate === today;
      }).length,
      thisWeekCount: appointments.filter(apt => {
        const appointmentDate = new Date(apt.appointmentDate);
        const now = new Date();
        const weekStart = new Date(now.setDate(now.getDate() - now.getDay()));
        const weekEnd = new Date(now.setDate(now.getDate() - now.getDay() + 6));
        return appointmentDate >= weekStart && appointmentDate <= weekEnd;
      }).length,
    };

    res.status(200).json({
      appointments,
      stats,
      pagination: {
        page: 1,
        limit: 100,
        total: appointments.length,
        totalPages: 1
      }
    });
  } catch (error: any) {
    console.error('Error fetching all appointments:', error);
    res.status(500).json({ message: 'Failed to fetch appointments', error: error.message });
  }
};

export const getAllQueueData = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    if (user.role !== 'STAFF') { return res.status(403).json({ message: 'Access denied. Staff role required.' }); }
    const scheduledResult = await pool.query(`
      SELECT 
        q.id,
        q.queue_number,
        q.status,
        q.queue_date,
        q.check_in_time,
        q.consultation_start_time,
        q.consultation_end_time,
        a.reason_for_visit,
        a.patient_id,
        a.id as appointment_id,
        p.first_name as patient_first_name,
        p.middle_name as patient_middle_name,
        p.last_name as patient_last_name,
        d.id as doctor_id,
        d.first_name as doctor_first_name,
        d.middle_name as doctor_middle_name,
        d.last_name as doctor_last_name,
        'scheduled' as queue_type
      FROM queue q
      JOIN appointments a ON q.appointment_id = a.id
      JOIN patients p ON a.patient_id = p.id
      JOIN doctors d ON q.doctor_id = d.id
      WHERE q.queue_date = CURRENT_DATE
      ORDER BY q.queue_number ASC
    `);
    const walkInResult = await pool.query(`
      SELECT 
        q.id,
        q.queue_number,
        q.status,
        q.queue_date,
        q.check_in_time,
        q.consultation_start_time,
        q.consultation_end_time,
        q.reason_for_visit,
        q.patient_id,
        NULL as appointment_id,
        p.first_name as patient_first_name,
        p.middle_name as patient_middle_name,
        p.last_name as patient_last_name,
        d.id as doctor_id,
        d.first_name as doctor_first_name,
        d.middle_name as doctor_middle_name,
        d.last_name as doctor_last_name,
        'walk_in' as queue_type
      FROM queue q
      JOIN patients p ON q.patient_id = p.id
      JOIN doctors d ON q.doctor_id = d.id
      WHERE q.queue_date = CURRENT_DATE AND q.queue_type = 'walk-in'
      ORDER BY q.queue_number ASC
    `);
    const allQueueData = [
      ...scheduledResult.rows.map(row => ({
        id: row.id,
        patientName: `${row.patient_first_name}${row.patient_middle_name ? ' ' + row.patient_middle_name : ''} ${row.patient_last_name}`,
        patientId: row.patient_id,
        doctorName: `${row.doctor_first_name}${row.doctor_middle_name ? ' ' + row.doctor_middle_name : ''} ${row.doctor_last_name}`,
        doctorId: row.doctor_id,
        status: row.status,
        queueNumber: row.queue_number,
        queueDate: row.queue_date,
        checkInTime: row.check_in_time,
        consultationStartTime: row.consultation_start_time,
        consultationEndTime: row.consultation_end_time,
        reasonForVisit: row.reason_for_visit,
        queueType: row.queue_type,
      })),
      ...walkInResult.rows.map(row => ({
        id: row.id,
        patientName: `${row.patient_first_name}${row.patient_middle_name ? ' ' + row.patient_middle_name : ''} ${row.patient_last_name}`,
        patientId: row.patient_id,
        doctorName: `${row.doctor_first_name}${row.doctor_middle_name ? ' ' + row.doctor_middle_name : ''} ${row.doctor_last_name}`,
        doctorId: row.doctor_id,
        status: row.status,
        queueNumber: row.queue_number,
        queueDate: row.queue_date,
        checkInTime: row.check_in_time,
        consultationStartTime: row.consultation_start_time,
        consultationEndTime: row.consultation_end_time,
        reasonForVisit: row.reason_for_visit,
        queueType: row.queue_type,
      }))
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

export const updateQueueStatus = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    const { id } = req.params;
    const { status } = req.body;
    if (user.role !== 'STAFF') { return res.status(403).json({ message: 'Access denied. Staff role required.' }); }
    let result = await pool.query('UPDATE queue SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *', [status, id]);
    if (result.rowCount === 0) { result = await pool.query('UPDATE walk_in_queue SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *', [status, id]); }
    if (result.rowCount === 0) { return res.status(404).json({ message: 'Queue item not found' }); }
    res.status(200).json({ message: 'Queue status updated successfully', queueItem: result.rows[0] });
  } catch (error: any) {
    console.error('Error updating queue status:', error);
    res.status(500).json({ message: 'Failed to update queue status', error: error.message });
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

    // Check if patient is already in queue
    const existingQueueResult = await pool.query(
      'SELECT id FROM queue WHERE patient_id = $1 AND status IN ($2, $3)',
      [patientId, 'WAITING', 'IN_CONSULTATION']
    );
    
    if (existingQueueResult.rowCount > 0) {
      return res.status(400).json({ message: 'Patient is already in queue' });
    }

    // Get next queue number for the doctor
    const queueNumberResult = await pool.query(
      'SELECT COALESCE(MAX(queue_number), 0) + 1 as next_number FROM queue WHERE doctor_id = $1 AND queue_date = CURRENT_DATE',
      [doctorId]
    );
    
    const queueNumber = queueNumberResult.rows[0].next_number;

    // Add patient to queue
    const queueResult = await pool.query(
      `INSERT INTO queue (patient_id, doctor_id, queue_number, queue_type, reason_for_visit, status, queue_date, check_in_time, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, CURRENT_DATE, NOW(), NOW()) 
       RETURNING *`,
      [patientId, doctorId, queueNumber, 'walk-in', reasonForVisit, 'WAITING']
    );

    const queueEntry = queueResult.rows[0];

    // Get doctor user ID for socket emission
    const doctorUserResult = await pool.query('SELECT user_id FROM doctors WHERE id = $1', [doctorId]);
    const doctorUserId = doctorUserResult.rows[0].user_id;

    // Get updated queue for socket emission
    const updatedQueueResult = await pool.query(
      `SELECT q.*, p.first_name, p.last_name, p.email, p.phone_number, d.first_name as doctor_first_name, d.last_name as doctor_last_name
       FROM queue q
       JOIN patients p ON q.patient_id = p.id
       JOIN doctors doc ON q.doctor_id = doc.id
       JOIN users d ON doc.user_id = d.id
       WHERE q.doctor_id = $1 AND q.queue_date = CURRENT_DATE
       ORDER BY q.queue_number ASC`,
      [doctorId]
    );

    // Emit socket events
    try {
      const { io } = require('../../../server');
      io.to(`queue:doctor:${doctorUserId}`).emit('queue:updated', updatedQueueResult.rows);
      io.emit('queue:update', { doctorId: doctorUserId, queue: updatedQueueResult.rows });
      io.emit('queue:patient:joined', { patientId, doctorUserId, queueEntry });
    } catch (socketError) {
      console.error('Error sending socket emission:', socketError);
    }

    res.status(201).json({ 
      message: 'Patient added to queue successfully', 
      queueEntry: {
        id: queueEntry.id,
        queueNumber: queueEntry.queue_number,
        patientName,
        patientEmail,
        reasonForVisit,
        status: queueEntry.status,
        createdAt: queueEntry.created_at
      }
    });

  } catch (error: any) {
    console.error('Error adding patient to queue:', error);
    res.status(500).json({ message: 'Failed to add patient to queue', error: error.message });
  }
};

// Queue Management Actions
export const callPatient = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    if (user.role !== 'STAFF') { 
      return res.status(403).json({ message: 'Access denied. Staff role required.' }); 
    }

    const { queueEntryId } = req.params;

    // Update queue status from WAITING to CALLED
    const result = await pool.query(
      'UPDATE queue SET status = $1, consultation_start_time = NOW(), updated_at = NOW() WHERE id = $2 RETURNING *',
      ['CALLED', queueEntryId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Queue entry not found' });
    }

    const queueEntry = result.rows[0];

    // Get doctor user ID for socket emission
    const doctorUserResult = await pool.query('SELECT user_id FROM doctors WHERE id = $1', [queueEntry.doctor_id]);
    const doctorUserId = doctorUserResult.rows[0].user_id;

    // Get patient user ID for notification
    const patientUserResult = await pool.query('SELECT user_id FROM patients WHERE id = $1', [queueEntry.patient_id]);
    const patientUserId = patientUserResult.rows[0].user_id;

    // Emit socket events
    try {
      // Notify patient they are being called
      console.log('Calling patient - emitting to room:', `queue:patient:${patientUserId}`);
      console.log('Calling patient - patientUserId:', patientUserId);
      console.log('Calling patient - queueEntry:', queueEntry);
      
      // Test global emission to see if patient is connected at all
      console.log('Testing global emission to all connected clients');
      socketService.emitGlobal('test:global', { 
        message: 'Test global message', 
        timestamp: new Date().toISOString(),
        targetPatient: patientUserId 
      });
      
      socketService.emitToRoom(`queue:patient:${patientUserId}`, 'queue:patient:called', {
        message: 'You are being called! Please proceed to the consultation room.',
        queueNumber: `MS-${queueEntry.queue_number}`,
        status: 'CALLED',
        timestamp: new Date().toISOString()
      });

      // Send push notification
      await sendPushNotification(
        patientUserId,
        '📞 You\'re Being Called!',
        'Please proceed to the consultation room immediately.',
        {
          type: 'queue_called',
          queueNumber: `MS-${queueEntry.queue_number}`,
          timestamp: new Date().toISOString()
        }
      );

      // Update doctor queue
      const updatedQueueResult = await pool.query(
        `SELECT q.*, p.first_name, p.last_name, p.email, d.first_name as doctor_first_name, d.last_name as doctor_last_name
         FROM queue q
         JOIN patients p ON q.patient_id = p.id
         JOIN doctors doc ON q.doctor_id = doc.id
         JOIN users d ON doc.user_id = d.id
         WHERE q.doctor_id = $1 AND q.queue_date = CURRENT_DATE
         ORDER BY q.queue_number ASC`,
        [queueEntry.doctor_id]
      );

      // Emit to doctor room
      socketService.emitToRoom(`doctor:${doctorUserId}`, 'queue:patient:called', {
        queueEntryId: queueEntry.id,
        patientId: queueEntry.patient_id,
        doctorId: queueEntry.doctor_id,
        status: 'CALLED',
        timestamp: new Date().toISOString()
      });

      // Emit global updates
      socketService.emitGlobal('queue:update', {
        queueEntryId: queueEntry.id,
        status: 'CALLED',
        timestamp: new Date().toISOString()
      });

      socketService.emitGlobal('queue:status:changed', { 
        queueEntryId, 
        oldStatus: 'WAITING',
        newStatus: 'CALLED',
        timestamp: new Date().toISOString() 
      });
    } catch (socketError) {
      console.error('Error sending socket emission:', socketError);
    }

    res.status(200).json({ 
      message: 'Patient called successfully', 
      queueEntry: {
        id: queueEntry.id,
        queueNumber: queueEntry.queue_number,
        status: queueEntry.status,
        consultationStartTime: queueEntry.consultation_start_time
      }
    });

  } catch (error: any) {
    console.error('Error calling patient:', error);
    res.status(500).json({ message: 'Failed to call patient', error: error.message });
  }
};

export const recallPatient = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    if (user.role !== 'STAFF') { 
      return res.status(403).json({ message: 'Access denied. Staff role required.' }); 
    }

    const { queueEntryId } = req.params;

    // Get queue entry details
    const result = await pool.query('SELECT * FROM queue WHERE id = $1', [queueEntryId]);
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Queue entry not found' });
    }

    const queueEntry = result.rows[0];

    // Get patient user ID for notification
    const patientUserResult = await pool.query('SELECT user_id FROM patients WHERE id = $1', [queueEntry.patient_id]);
    const patientUserId = patientUserResult.rows[0].user_id;

    // Emit recall notification (status remains CALLED)
    try {
      console.log('Recalling patient - emitting to room:', `queue:patient:${patientUserId}`);
      console.log('Recalling patient - patientUserId:', patientUserId);
      
      // Test global emission to see if patient is connected at all
      console.log('Testing global emission to all connected clients');
      socketService.emitGlobal('test:global', { 
        message: 'Test global message', 
        timestamp: new Date().toISOString(),
        targetPatient: patientUserId 
      });
      
      // Emit to patient room
      socketService.emitToRoom(`queue:patient:${patientUserId}`, 'queue:patient:recalled', {
        message: 'You are being recalled! Please proceed to the consultation room.',
        queueNumber: `MS-${queueEntry.queue_number}`,
        status: 'CALLED',
        timestamp: new Date().toISOString()
      });

      // Send push notification
      await sendPushNotification(
        patientUserId,
        '🔁 You\'re Being Recalled!',
        'Please proceed to the consultation room immediately.',
        {
          type: 'queue_recalled',
          queueNumber: `MS-${queueEntry.queue_number}`,
          timestamp: new Date().toISOString()
        }
      );

      socketService.emitGlobal('queue:recall', { queueEntryId, timestamp: new Date().toISOString() });
    } catch (socketError) {
      console.error('Error sending socket emission:', socketError);
    }

    res.status(200).json({ 
      message: 'Patient recalled successfully', 
      queueEntry: {
        id: queueEntry.id,
        queueNumber: queueEntry.queue_number,
        status: queueEntry.status
      }
    });

  } catch (error: any) {
    console.error('Error recalling patient:', error);
    res.status(500).json({ message: 'Failed to recall patient', error: error.message });
  }
};

export const markAsDone = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    if (user.role !== 'STAFF') { 
      return res.status(403).json({ message: 'Access denied. Staff role required.' }); 
    }

    const { queueEntryId } = req.params;

    // Update queue status from IN_CONSULTATION to FINISHED
    const result = await pool.query(
      'UPDATE queue SET status = $1, consultation_end_time = NOW(), updated_at = NOW() WHERE id = $2 RETURNING *',
      ['FINISHED', queueEntryId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Queue entry not found' });
    }

    const queueEntry = result.rows[0];

    // Get doctor user ID for socket emission
    const doctorUserResult = await pool.query('SELECT user_id FROM doctors WHERE id = $1', [queueEntry.doctor_id]);
    const doctorUserId = doctorUserResult.rows[0].user_id;

    // Get patient user ID for notification
    const patientUserResult = await pool.query('SELECT user_id FROM patients WHERE id = $1', [queueEntry.patient_id]);
    const patientUserId = patientUserResult.rows[0].user_id;

    // Emit socket events
    try {
      // Emit to patient room
      socketService.emitToRoom(`queue:patient:${patientUserId}`, 'queue:patient:consultation_completed', {
        message: 'Your consultation has been completed. Thank you!',
        queueNumber: `MS-${queueEntry.queue_number}`,
        status: 'FINISHED',
        timestamp: new Date().toISOString()
      });

      // Send push notification
      await sendPushNotification(
        patientUserId,
        '✅ Consultation Completed!',
        'Thank you for visiting. Your consultation is now complete.',
        {
          type: 'consultation_completed',
          queueNumber: `MS-${queueEntry.queue_number}`,
          timestamp: new Date().toISOString()
        }
      );

      // Update doctor queue
      const updatedQueueResult = await pool.query(
        `SELECT q.*, p.first_name, p.last_name, p.email, d.first_name as doctor_first_name, d.last_name as doctor_last_name
         FROM queue q
         JOIN patients p ON q.patient_id = p.id
         JOIN doctors doc ON q.doctor_id = doc.id
         JOIN users d ON doc.user_id = d.id
         WHERE q.doctor_id = $1 AND q.queue_date = CURRENT_DATE
         ORDER BY q.queue_number ASC`,
        [queueEntry.doctor_id]
      );

      // Emit to doctor room
      socketService.emitToRoom(`doctor:${doctorUserId}`, 'queue:patient:consultation_completed', {
        queueEntryId: queueEntry.id,
        patientId: queueEntry.patient_id,
        doctorId: queueEntry.doctor_id,
        status: 'FINISHED',
        timestamp: new Date().toISOString()
      });

      // Emit global updates
      socketService.emitGlobal('queue:update', {
        queueEntryId: queueEntry.id,
        status: 'FINISHED',
        timestamp: new Date().toISOString()
      });

      socketService.emitGlobal('queue:status:changed', { 
        queueEntryId, 
        oldStatus: 'IN_CONSULTATION',
        newStatus: 'FINISHED',
        timestamp: new Date().toISOString() 
      });
    } catch (socketError) {
      console.error('Error sending socket emission:', socketError);
    }

    res.status(200).json({ 
      message: 'Patient marked as done successfully', 
      queueEntry: {
        id: queueEntry.id,
        queueNumber: queueEntry.queue_number,
        status: queueEntry.status,
        consultationEndTime: queueEntry.consultation_end_time
      }
    });

  } catch (error: any) {
    console.error('Error marking patient as done:', error);
    res.status(500).json({ message: 'Failed to mark patient as done', error: error.message });
  }
};

export const markAsNoShow = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    if (user.role !== 'STAFF') { 
      return res.status(403).json({ message: 'Access denied. Staff role required.' }); 
    }

    const { queueEntryId } = req.params;

    // Update queue status from CALLED to CANCELLED (patient was called but never arrived)
    const result = await pool.query(
      'UPDATE queue SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      ['CANCELLED', queueEntryId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Queue entry not found' });
    }

    const queueEntry = result.rows[0];

    // Get doctor user ID for socket emission
    const doctorUserResult = await pool.query('SELECT user_id FROM doctors WHERE id = $1', [queueEntry.doctor_id]);
    const doctorUserId = doctorUserResult.rows[0].user_id;

    // Emit socket events
    try {
      const { io } = require('../../../server');
      
      // Update doctor queue
      const updatedQueueResult = await pool.query(
        `SELECT q.*, p.first_name, p.last_name, p.email, d.first_name as doctor_first_name, d.last_name as doctor_last_name
         FROM queue q
         JOIN patients p ON q.patient_id = p.id
         JOIN doctors doc ON q.doctor_id = doc.id
         JOIN users d ON doc.user_id = d.id
         WHERE q.doctor_id = $1 AND q.queue_date = CURRENT_DATE
         ORDER BY q.queue_number ASC`,
        [queueEntry.doctor_id]
      );

      io.to(`queue:doctor:${doctorUserId}`).emit('queue:updated', updatedQueueResult.rows);
      io.emit('queue:update', { doctorId: doctorUserId, queue: updatedQueueResult.rows });
      io.emit('queue:status:changed', { queueEntryId, status: 'CANCELLED' });
    } catch (socketError) {
      console.error('Error sending socket emission:', socketError);
    }

    res.status(200).json({ 
      message: 'Patient marked as no show successfully', 
      queueEntry: {
        id: queueEntry.id,
        queueNumber: queueEntry.queue_number,
        status: queueEntry.status
      }
    });

  } catch (error: any) {
    console.error('Error marking patient as no show:', error);
    res.status(500).json({ message: 'Failed to mark patient as no show', error: error.message });
  }
};

export const markAsArrived = async (req: Request, res: Response) => {
  try {
    const { user } = req as any;
    if (user.role !== 'STAFF') { 
      return res.status(403).json({ message: 'Access denied. Staff role required.' }); 
    }

    const { queueEntryId } = req.params;

    // Update queue status from CALLED to IN_CONSULTATION
    const result = await pool.query(
      'UPDATE queue SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      ['IN_CONSULTATION', queueEntryId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Queue entry not found' });
    }

    const queueEntry = result.rows[0];

    // Get doctor user ID for socket emission
    const doctorUserResult = await pool.query('SELECT user_id FROM doctors WHERE id = $1', [queueEntry.doctor_id]);
    const doctorUserId = doctorUserResult.rows[0].user_id;

    // Get patient user ID for notification
    const patientUserResult = await pool.query('SELECT user_id FROM patients WHERE id = $1', [queueEntry.patient_id]);
    const patientUserId = patientUserResult.rows[0].user_id;

    // Emit socket events
    try {
      // Emit to doctor room
      socketService.emitToRoom(`doctor:${doctorUserId}`, 'queue:patient:arrived', {
        queueEntryId: queueEntry.id,
        patientId: queueEntry.patient_id,
        doctorId: queueEntry.doctor_id,
        status: 'IN_CONSULTATION',
        timestamp: new Date().toISOString()
      });

      // Emit global queue update
      socketService.emitGlobal('queue:update', {
        queueEntryId: queueEntry.id,
        status: 'IN_CONSULTATION',
        timestamp: new Date().toISOString()
      });

      // Emit status change event
      socketService.emitGlobal('queue:status:changed', {
        queueEntryId: queueEntry.id,
        oldStatus: 'CALLED',
        newStatus: 'IN_CONSULTATION',
        timestamp: new Date().toISOString()
      });

    } catch (socketError) {
      console.error('Socket emission failed for mark as arrived:', socketError);
      // Don't fail the request if socket emission fails
    }

    res.status(200).json({ 
      message: 'Patient marked as arrived successfully', 
      queueEntry: {
        id: queueEntry.id,
        status: queueEntry.status,
        patientId: queueEntry.patient_id,
        doctorId: queueEntry.doctor_id
      }
    });

  } catch (error: any) {
    console.error('Error marking patient as arrived:', error);
    res.status(500).json({ message: 'Failed to mark patient as arrived', error: error.message });
  }
};


